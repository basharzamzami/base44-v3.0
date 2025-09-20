"""
Database CDC (Change Data Capture) - Monitors database changes
Handles PostgreSQL, MySQL, and other database change streams
"""

import asyncio
import json
import logging
import time
from datetime import datetime
from typing import Dict, Any, List, Optional
import psycopg2
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT
import structlog

logger = structlog.get_logger()

class DatabaseCDC:
    """Database Change Data Capture for real-time data ingestion"""
    
    def __init__(self, connection_string: str, tables: List[str], 
                 kafka_producer, topic: str):
        self.connection_string = connection_string
        self.tables = tables
        self.kafka_producer = kafka_producer
        self.topic = topic
        
        self.connection = None
        self.cursor = None
        self.is_running = False
        self.message_count = 0
        self.error_count = 0
        self.last_activity = None
        
        # CDC configuration
        self.slot_name = "mini_palantir_cdc_slot"
        self.publication_name = "mini_palantir_publication"
        
    async def start(self):
        """Start the database CDC"""
        try:
            # Connect to database
            await self._connect_database()
            
            # Setup logical replication
            await self._setup_logical_replication()
            
            # Start CDC stream
            self.is_running = True
            asyncio.create_task(self._stream_changes())
            
            logger.info("Database CDC started", tables=self.tables)
            
        except Exception as e:
            logger.error("Failed to start database CDC", error=str(e))
            raise
    
    async def stop(self):
        """Stop the database CDC"""
        self.is_running = False
        await self._disconnect_database()
        logger.info("Database CDC stopped")
    
    async def _connect_database(self):
        """Connect to PostgreSQL database"""
        try:
            self.connection = psycopg2.connect(
                self.connection_string,
                application_name="mini_palantir_cdc"
            )
            self.connection.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
            self.cursor = self.connection.cursor()
            
            logger.info("Database connection established")
            
        except Exception as e:
            logger.error("Failed to connect to database", error=str(e))
            raise
    
    async def _disconnect_database(self):
        """Disconnect from database"""
        try:
            if self.cursor:
                self.cursor.close()
            if self.connection:
                self.connection.close()
            logger.info("Database connection closed")
        except Exception as e:
            logger.error("Error closing database connection", error=str(e))
    
    async def _setup_logical_replication(self):
        """Setup logical replication for CDC"""
        try:
            # Create publication
            publication_query = f"""
            CREATE PUBLICATION {self.publication_name} 
            FOR TABLE {', '.join(self.tables)}
            """
            
            try:
                self.cursor.execute(publication_query)
                logger.info("Created publication", publication=self.publication_name)
            except psycopg2.errors.DuplicateObject:
                logger.info("Publication already exists", publication=self.publication_name)
            
            # Create replication slot
            slot_query = f"""
            SELECT pg_create_logical_replication_slot(
                '{self.slot_name}', 
                'pgoutput'
            )
            """
            
            try:
                self.cursor.execute(slot_query)
                logger.info("Created replication slot", slot=self.slot_name)
            except psycopg2.errors.DuplicateObject:
                logger.info("Replication slot already exists", slot=self.slot_name)
            
        except Exception as e:
            logger.error("Error setting up logical replication", error=str(e))
            raise
    
    async def _stream_changes(self):
        """Stream database changes"""
        try:
            # Start logical replication
            start_replication_query = f"""
            START_REPLICATION SLOT {self.slot_name} LOGICAL 0/0
            """
            
            self.cursor.execute(start_replication_query)
            
            while self.is_running:
                # Read replication message
                message = self.cursor.read_message()
                
                if message:
                    await self._process_replication_message(message)
                
                await asyncio.sleep(0.1)  # Small delay to prevent busy waiting
                
        except Exception as e:
            self.error_count += 1
            logger.error("Error in CDC stream", error=str(e))
    
    async def _process_replication_message(self, message):
        """Process replication message"""
        try:
            # Parse replication message
            parsed_message = self._parse_replication_message(message)
            
            if parsed_message:
                # Create Kafka message
                kafka_message = {
                    "change_type": parsed_message["change_type"],
                    "table": parsed_message["table"],
                    "old_data": parsed_message.get("old_data"),
                    "new_data": parsed_message.get("new_data"),
                    "metadata": {
                        "source": "database_cdc",
                        "database": self.connection_string.split('/')[-1],
                        "table": parsed_message["table"],
                        "change_timestamp": datetime.utcnow().isoformat(),
                        "lsn": parsed_message.get("lsn")
                    }
                }
                
                # Send to Kafka
                await self.kafka_producer.send_message(self.topic, kafka_message)
                self.message_count += 1
                self.last_activity = datetime.utcnow().isoformat()
                
                logger.debug(
                    "Processed CDC message",
                    table=parsed_message["table"],
                    change_type=parsed_message["change_type"]
                )
            
        except Exception as e:
            self.error_count += 1
            logger.error("Error processing replication message", error=str(e))
    
    def _parse_replication_message(self, message) -> Optional[Dict[str, Any]]:
        """Parse replication message into structured data"""
        try:
            # This is a simplified parser - in production, you'd use
            # a proper logical replication decoder
            message_str = str(message)
            
            # Extract basic information
            if "INSERT" in message_str:
                change_type = "INSERT"
            elif "UPDATE" in message_str:
                change_type = "UPDATE"
            elif "DELETE" in message_str:
                change_type = "DELETE"
            else:
                return None
            
            # Extract table name (simplified)
            table_name = None
            for table in self.tables:
                if table in message_str:
                    table_name = table
                    break
            
            if not table_name:
                return None
            
            return {
                "change_type": change_type,
                "table": table_name,
                "lsn": "0/0",  # Would be extracted from actual message
                "old_data": None,  # Would be extracted from actual message
                "new_data": None   # Would be extracted from actual message
            }
            
        except Exception as e:
            logger.error("Error parsing replication message", error=str(e))
            return None
    
    async def get_table_schema(self, table_name: str) -> Dict[str, Any]:
        """Get table schema information"""
        try:
            schema_query = """
            SELECT column_name, data_type, is_nullable, column_default
            FROM information_schema.columns
            WHERE table_name = %s
            ORDER BY ordinal_position
            """
            
            self.cursor.execute(schema_query, (table_name,))
            columns = self.cursor.fetchall()
            
            schema = {
                "table_name": table_name,
                "columns": []
            }
            
            for col in columns:
                schema["columns"].append({
                    "name": col[0],
                    "type": col[1],
                    "nullable": col[2] == "YES",
                    "default": col[3]
                })
            
            return schema
            
        except Exception as e:
            logger.error("Error getting table schema", table=table_name, error=str(e))
            return {}
    
    async def get_status(self) -> Dict[str, Any]:
        """Get CDC status"""
        return {
            "status": "running" if self.is_running else "stopped",
            "last_activity": self.last_activity,
            "error_count": self.error_count,
            "message_count": self.message_count,
            "tables": self.tables,
            "slot_name": self.slot_name,
            "publication_name": self.publication_name
        }
