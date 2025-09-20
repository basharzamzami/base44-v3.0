"""
Kafka Consumer Manager for Anomaly Detection Service
Handles message consumption from feature, canonical, and anomaly command topics
"""

import asyncio
import json
import logging
from typing import Dict, Any, List, Callable
from kafka import KafkaConsumer
from kafka.errors import KafkaError
import structlog

logger = structlog.get_logger()

class KafkaConsumerManager:
    """Manages Kafka consumer for anomaly detection message processing"""
    
    def __init__(self, bootstrap_servers: str, topics: List[str], message_processor: Callable):
        self.bootstrap_servers = bootstrap_servers
        self.topics = topics
        self.message_processor = message_processor
        
        self.consumer = None
        self.is_running = False
        self.message_count = 0
        self.error_count = 0
        
    async def start(self):
        """Start the Kafka consumer"""
        try:
            # Configure consumer
            consumer_config = {
                'bootstrap_servers': self.bootstrap_servers,
                'group_id': 'anomaly-detection-service',
                'auto_offset_reset': 'latest',
                'enable_auto_commit': True,
                'value_deserializer': lambda m: json.loads(m.decode('utf-8')),
                'key_deserializer': lambda k: k.decode('utf-8') if k else None,
                'session_timeout_ms': 30000,
                'heartbeat_interval_ms': 10000,
                'max_poll_records': 100,
                'max_poll_interval_ms': 300000
            }
            
            self.consumer = KafkaConsumer(*self.topics, **consumer_config)
            self.is_running = True
            
            # Start message processing
            asyncio.create_task(self._process_messages())
            
            logger.info("Kafka consumer started", topics=self.topics)
            
        except Exception as e:
            logger.error("Failed to start Kafka consumer", error=str(e))
            raise
    
    async def stop(self):
        """Stop the Kafka consumer"""
        self.is_running = False
        if self.consumer:
            self.consumer.close()
        logger.info("Kafka consumer stopped")
    
    async def _process_messages(self):
        """Process incoming messages"""
        try:
            for message in self.consumer:
                if not self.is_running:
                    break
                
                try:
                    # Process message
                    await self.message_processor(message.value)
                    self.message_count += 1
                    
                except Exception as e:
                    self.error_count += 1
                    logger.error("Error processing message", error=str(e))
                
        except Exception as e:
            logger.error("Error in message processing loop", error=str(e))
    
    def get_stats(self) -> Dict[str, Any]:
        """Get consumer statistics"""
        return {
            "is_running": self.is_running,
            "message_count": self.message_count,
            "error_count": self.error_count,
            "topics": self.topics
        }
