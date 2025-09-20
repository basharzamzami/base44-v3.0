"""
SFTP Watcher - Monitors SFTP directories for new files
Handles claims files (835, 837), lab results, and other healthcare data
"""

import asyncio
import logging
import os
import time
from datetime import datetime
from pathlib import Path
from typing import Dict, Any, List, Optional
import paramiko
import structlog

logger = structlog.get_logger()

class SFTPWatcher:
    """SFTP directory watcher for file-based data ingestion"""
    
    def __init__(self, host: str, username: str, password: str, 
                 remote_path: str, kafka_producer, topic: str, port: int = 22):
        self.host = host
        self.port = port
        self.username = username
        self.password = password
        self.remote_path = remote_path
        self.kafka_producer = kafka_producer
        self.topic = topic
        
        self.sftp_client = None
        self.ssh_client = None
        self.is_running = False
        self.message_count = 0
        self.error_count = 0
        self.last_activity = None
        self.processed_files = set()
        
        # File patterns to watch
        self.file_patterns = [
            "*.835",  # EDI 835 - Healthcare Claim Payment/Advice
            "*.837",  # EDI 837 - Healthcare Claim
            "*.270",  # EDI 270 - Healthcare Eligibility Request
            "*.271",  # EDI 271 - Healthcare Eligibility Response
            "*.276",  # EDI 276 - Healthcare Claim Status Request
            "*.277",  # EDI 277 - Healthcare Claim Status Response
            "*.lab",  # Lab results
            "*.csv",  # CSV files
            "*.json"  # JSON files
        ]
        
        # Polling interval
        self.poll_interval = 30  # seconds
        
    async def start(self):
        """Start the SFTP watcher"""
        try:
            # Connect to SFTP server
            await self._connect_sftp()
            
            # Start polling for files
            self.is_running = True
            asyncio.create_task(self._poll_files())
            
            logger.info("SFTP watcher started", host=self.host, path=self.remote_path)
            
        except Exception as e:
            logger.error("Failed to start SFTP watcher", error=str(e))
            raise
    
    async def stop(self):
        """Stop the SFTP watcher"""
        self.is_running = False
        await self._disconnect_sftp()
        logger.info("SFTP watcher stopped")
    
    async def _connect_sftp(self):
        """Connect to SFTP server"""
        try:
            self.ssh_client = paramiko.SSHClient()
            self.ssh_client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
            
            # Connect via SSH
            self.ssh_client.connect(
                hostname=self.host,
                port=self.port,
                username=self.username,
                password=self.password,
                timeout=30
            )
            
            # Create SFTP client
            self.sftp_client = self.ssh_client.open_sftp()
            
            logger.info("SFTP connection established", host=self.host)
            
        except Exception as e:
            logger.error("Failed to connect to SFTP", host=self.host, error=str(e))
            raise
    
    async def _disconnect_sftp(self):
        """Disconnect from SFTP server"""
        try:
            if self.sftp_client:
                self.sftp_client.close()
            if self.ssh_client:
                self.ssh_client.close()
            logger.info("SFTP connection closed")
        except Exception as e:
            logger.error("Error closing SFTP connection", error=str(e))
    
    async def _poll_files(self):
        """Poll SFTP directory for new files"""
        while self.is_running:
            try:
                await self._check_for_new_files()
                self.last_activity = datetime.utcnow().isoformat()
                await asyncio.sleep(self.poll_interval)
                
            except Exception as e:
                self.error_count += 1
                logger.error("Error in SFTP polling", error=str(e))
                await asyncio.sleep(5)  # Wait before retrying
    
    async def _check_for_new_files(self):
        """Check for new files in SFTP directory"""
        try:
            if not self.sftp_client:
                await self._connect_sftp()
            
            # List files in remote directory
            remote_files = self.sftp_client.listdir(self.remote_path)
            
            for filename in remote_files:
                if filename in self.processed_files:
                    continue
                
                # Check if file matches our patterns
                if self._matches_pattern(filename):
                    await self._process_file(filename)
                    self.processed_files.add(filename)
            
            logger.debug(
                "Checked SFTP directory",
                path=self.remote_path,
                total_files=len(remote_files),
                new_files=len([f for f in remote_files if f not in self.processed_files])
            )
            
        except Exception as e:
            logger.error("Error checking SFTP directory", error=str(e))
            # Try to reconnect
            await self._disconnect_sftp()
            await asyncio.sleep(5)
            await self._connect_sftp()
    
    def _matches_pattern(self, filename: str) -> bool:
        """Check if filename matches any of our patterns"""
        for pattern in self.file_patterns:
            if filename.endswith(pattern[1:]):  # Remove the *
                return True
        return False
    
    async def _process_file(self, filename: str):
        """Process a new file from SFTP"""
        try:
            remote_file_path = f"{self.remote_path}/{filename}"
            
            # Get file info
            file_stat = self.sftp_client.stat(remote_file_path)
            file_size = file_stat.st_size
            
            # Read file content
            with self.sftp_client.open(remote_file_path, 'rb') as remote_file:
                file_content = remote_file.read()
            
            # Determine file type and parse accordingly
            file_type = self._determine_file_type(filename)
            parsed_content = await self._parse_file_content(file_content, file_type)
            
            # Create Kafka message
            kafka_message = {
                "filename": filename,
                "file_type": file_type,
                "file_size": file_size,
                "raw_content": file_content.decode('utf-8', errors='replace'),
                "parsed_content": parsed_content,
                "metadata": {
                    "source": "sftp",
                    "sftp_host": self.host,
                    "remote_path": self.remote_path,
                    "file_timestamp": datetime.fromtimestamp(file_stat.st_mtime).isoformat(),
                    "processed_timestamp": datetime.utcnow().isoformat()
                }
            }
            
            # Send to Kafka
            await self.kafka_producer.send_message(self.topic, kafka_message)
            self.message_count += 1
            
            logger.info(
                "Processed SFTP file",
                filename=filename,
                file_type=file_type,
                file_size=file_size
            )
            
        except Exception as e:
            self.error_count += 1
            logger.error("Error processing SFTP file", filename=filename, error=str(e))
    
    def _determine_file_type(self, filename: str) -> str:
        """Determine file type based on filename"""
        filename_lower = filename.lower()
        
        if filename_lower.endswith('.835'):
            return 'edi_835'
        elif filename_lower.endswith('.837'):
            return 'edi_837'
        elif filename_lower.endswith('.270'):
            return 'edi_270'
        elif filename_lower.endswith('.271'):
            return 'edi_271'
        elif filename_lower.endswith('.276'):
            return 'edi_276'
        elif filename_lower.endswith('.277'):
            return 'edi_277'
        elif filename_lower.endswith('.lab'):
            return 'lab_results'
        elif filename_lower.endswith('.csv'):
            return 'csv'
        elif filename_lower.endswith('.json'):
            return 'json'
        else:
            return 'unknown'
    
    async def _parse_file_content(self, content: bytes, file_type: str) -> Dict[str, Any]:
        """Parse file content based on type"""
        try:
            content_str = content.decode('utf-8', errors='replace')
            
            if file_type.startswith('edi_'):
                return self._parse_edi_content(content_str, file_type)
            elif file_type == 'csv':
                return self._parse_csv_content(content_str)
            elif file_type == 'json':
                return self._parse_json_content(content_str)
            elif file_type == 'lab_results':
                return self._parse_lab_content(content_str)
            else:
                return {"raw_content": content_str}
                
        except Exception as e:
            logger.error("Error parsing file content", file_type=file_type, error=str(e))
            return {"error": str(e), "raw_content": content.decode('utf-8', errors='replace')}
    
    def _parse_edi_content(self, content: str, file_type: str) -> Dict[str, Any]:
        """Parse EDI content"""
        try:
            lines = content.split('\n')
            parsed = {
                "file_type": file_type,
                "segments": [],
                "transaction_count": 0
            }
            
            current_transaction = []
            for line in lines:
                line = line.strip()
                if line:
                    if line.startswith('ST'):  # Transaction Set Header
                        if current_transaction:
                            parsed["segments"].append(current_transaction)
                            parsed["transaction_count"] += 1
                        current_transaction = [line]
                    elif line.startswith('SE'):  # Transaction Set Trailer
                        current_transaction.append(line)
                        parsed["segments"].append(current_transaction)
                        parsed["transaction_count"] += 1
                        current_transaction = []
                    else:
                        current_transaction.append(line)
            
            return parsed
            
        except Exception as e:
            logger.error("Error parsing EDI content", error=str(e))
            return {"error": str(e)}
    
    def _parse_csv_content(self, content: str) -> Dict[str, Any]:
        """Parse CSV content"""
        try:
            lines = content.split('\n')
            if not lines:
                return {"error": "Empty CSV file"}
            
            headers = lines[0].split(',')
            rows = []
            
            for line in lines[1:]:
                if line.strip():
                    values = line.split(',')
                    row = dict(zip(headers, values))
                    rows.append(row)
            
            return {
                "file_type": "csv",
                "headers": headers,
                "row_count": len(rows),
                "data": rows
            }
            
        except Exception as e:
            logger.error("Error parsing CSV content", error=str(e))
            return {"error": str(e)}
    
    def _parse_json_content(self, content: str) -> Dict[str, Any]:
        """Parse JSON content"""
        try:
            import json
            data = json.loads(content)
            return {
                "file_type": "json",
                "data": data
            }
        except Exception as e:
            logger.error("Error parsing JSON content", error=str(e))
            return {"error": str(e)}
    
    def _parse_lab_content(self, content: str) -> Dict[str, Any]:
        """Parse lab results content"""
        try:
            # Simple lab results parser - can be enhanced based on format
            lines = content.split('\n')
            results = []
            
            for line in lines:
                if '|' in line:  # Pipe-delimited format
                    parts = line.split('|')
                    if len(parts) >= 4:
                        results.append({
                            "patient_id": parts[0],
                            "test_name": parts[1],
                            "result_value": parts[2],
                            "reference_range": parts[3],
                            "timestamp": parts[4] if len(parts) > 4 else None
                        })
            
            return {
                "file_type": "lab_results",
                "result_count": len(results),
                "results": results
            }
            
        except Exception as e:
            logger.error("Error parsing lab content", error=str(e))
            return {"error": str(e)}
    
    async def get_status(self) -> Dict[str, Any]:
        """Get watcher status"""
        return {
            "status": "running" if self.is_running else "stopped",
            "last_activity": self.last_activity,
            "error_count": self.error_count,
            "message_count": self.message_count,
            "host": self.host,
            "remote_path": self.remote_path,
            "processed_files": len(self.processed_files)
        }
