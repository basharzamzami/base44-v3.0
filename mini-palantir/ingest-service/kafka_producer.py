"""
Kafka Producer Manager for Ingest Service
Handles message publishing to Kafka topics
"""

import asyncio
import json
import logging
import time
import uuid
from typing import Dict, Any, Optional
from kafka import KafkaProducer
from kafka.errors import KafkaError
import structlog

logger = structlog.get_logger()

class KafkaProducerManager:
    """Manages Kafka producer for message publishing"""
    
    def __init__(self, bootstrap_servers: str, security_protocol: str = "PLAINTEXT"):
        self.bootstrap_servers = bootstrap_servers
        self.security_protocol = security_protocol
        self.producer: Optional[KafkaProducer] = None
        self.is_running = False
        self.message_count = 0
        self.error_count = 0
        
    async def start(self):
        """Start the Kafka producer"""
        try:
            # Configure producer
            producer_config = {
                'bootstrap_servers': self.bootstrap_servers,
                'security_protocol': self.security_protocol,
                'value_serializer': lambda v: json.dumps(v).encode('utf-8'),
                'key_serializer': lambda k: k.encode('utf-8') if k else None,
                'acks': 'all',  # Wait for all replicas to acknowledge
                'retries': 3,
                'retry_backoff_ms': 1000,
                'request_timeout_ms': 30000,
                'max_block_ms': 10000,
                'compression_type': 'gzip',
                'batch_size': 16384,
                'linger_ms': 10,
                'buffer_memory': 33554432
            }
            
            # Add SASL configuration if needed
            if self.security_protocol == "SASL_PLAINTEXT":
                producer_config.update({
                    'sasl_mechanism': 'PLAIN',
                    'sasl_plain_username': os.getenv('KAFKA_USERNAME', ''),
                    'sasl_plain_password': os.getenv('KAFKA_PASSWORD', '')
                })
            
            self.producer = KafkaProducer(**producer_config)
            self.is_running = True
            
            logger.info("Kafka producer started", bootstrap_servers=self.bootstrap_servers)
            
        except Exception as e:
            logger.error("Failed to start Kafka producer", error=str(e))
            raise
    
    async def stop(self):
        """Stop the Kafka producer"""
        if self.producer:
            try:
                self.producer.flush(timeout=10)
                self.producer.close()
                self.is_running = False
                logger.info("Kafka producer stopped")
            except Exception as e:
                logger.error("Error stopping Kafka producer", error=str(e))
    
    async def send_message(self, topic: str, message: Dict[str, Any], 
                          key: Optional[str] = None) -> str:
        """Send message to Kafka topic"""
        if not self.is_running or not self.producer:
            raise RuntimeError("Kafka producer is not running")
        
        try:
            # Generate message ID
            message_id = str(uuid.uuid4())
            
            # Add metadata to message
            enriched_message = {
                **message,
                "message_id": message_id,
                "timestamp": time.time(),
                "producer": "ingest-service"
            }
            
            # Send message
            future = self.producer.send(
                topic=topic,
                value=enriched_message,
                key=key
            )
            
            # Wait for confirmation
            record_metadata = future.get(timeout=10)
            
            self.message_count += 1
            
            logger.info(
                "Message sent successfully",
                topic=topic,
                message_id=message_id,
                partition=record_metadata.partition,
                offset=record_metadata.offset
            )
            
            return message_id
            
        except KafkaError as e:
            self.error_count += 1
            logger.error(
                "Kafka send error",
                topic=topic,
                error=str(e),
                message_id=message_id
            )
            raise
        except Exception as e:
            self.error_count += 1
            logger.error(
                "Unexpected error sending message",
                topic=topic,
                error=str(e)
            )
            raise
    
    async def send_batch(self, topic: str, messages: list[Dict[str, Any]], 
                        key_field: Optional[str] = None) -> list[str]:
        """Send batch of messages to Kafka topic"""
        if not self.is_running or not self.producer:
            raise RuntimeError("Kafka producer is not running")
        
        message_ids = []
        futures = []
        
        try:
            for message in messages:
                message_id = str(uuid.uuid4())
                key = None
                
                if key_field and key_field in message:
                    key = str(message[key_field])
                
                enriched_message = {
                    **message,
                    "message_id": message_id,
                    "timestamp": time.time(),
                    "producer": "ingest-service"
                }
                
                future = self.producer.send(
                    topic=topic,
                    value=enriched_message,
                    key=key
                )
                
                futures.append(future)
                message_ids.append(message_id)
            
            # Wait for all messages to be sent
            for future in futures:
                record_metadata = future.get(timeout=10)
                logger.debug(
                    "Batch message sent",
                    topic=topic,
                    partition=record_metadata.partition,
                    offset=record_metadata.offset
                )
            
            self.message_count += len(messages)
            
            logger.info(
                "Batch sent successfully",
                topic=topic,
                message_count=len(messages)
            )
            
            return message_ids
            
        except Exception as e:
            self.error_count += len(messages)
            logger.error(
                "Batch send error",
                topic=topic,
                error=str(e),
                message_count=len(messages)
            )
            raise
    
    def get_stats(self) -> Dict[str, Any]:
        """Get producer statistics"""
        return {
            "is_running": self.is_running,
            "message_count": self.message_count,
            "error_count": self.error_count,
            "bootstrap_servers": self.bootstrap_servers
        }
