"""
Streaming Processor - Feature stream processing
Handles real-time feature computation and streaming
"""

import asyncio
import json
import logging
from datetime import datetime
from typing import Dict, Any, List, Optional
import structlog
from kafka import KafkaProducer
from kafka.errors import KafkaError

logger = structlog.get_logger()

class StreamingProcessor:
    """Streaming feature processor for real-time computation"""
    
    def __init__(self, bootstrap_servers: str):
        self.bootstrap_servers = bootstrap_servers
        self.producer = None
        self.is_running = False
        self.message_count = 0
        self.error_count = 0
        
    async def initialize(self):
        """Initialize the streaming processor"""
        try:
            # Configure producer
            producer_config = {
                'bootstrap_servers': self.bootstrap_servers,
                'value_serializer': lambda v: json.dumps(v).encode('utf-8'),
                'key_serializer': lambda k: k.encode('utf-8') if k else None,
                'acks': 'all',
                'retries': 3,
                'retry_backoff_ms': 1000,
                'request_timeout_ms': 30000,
                'max_block_ms': 10000,
                'compression_type': 'gzip',
                'batch_size': 16384,
                'linger_ms': 10,
                'buffer_memory': 33554432
            }
            
            self.producer = KafkaProducer(**producer_config)
            self.is_running = True
            
            logger.info("Streaming processor initialized")
            
        except Exception as e:
            logger.error("Failed to initialize streaming processor", error=str(e))
            raise
    
    async def publish_feature(self, feature_name: str, entity_id: str, entity_type: str,
                            feature_value: Any, timestamp: datetime):
        """Publish feature to stream"""
        try:
            # Create feature message
            feature_message = {
                "feature_name": feature_name,
                "entity_id": entity_id,
                "entity_type": entity_type,
                "feature_value": feature_value,
                "timestamp": timestamp.isoformat(),
                "metadata": {
                    "source": "feature-store",
                    "computed_at": datetime.utcnow().isoformat()
                }
            }
            
            # Determine topic based on feature type
            topic = f"feature.{feature_name}.{entity_type}"
            
            # Publish to Kafka
            future = self.producer.send(topic, feature_message, key=entity_id)
            record_metadata = future.get(timeout=10)
            
            self.message_count += 1
            
            logger.debug(
                "Published feature to stream",
                feature_name=feature_name,
                entity_id=entity_id,
                topic=topic
            )
            
        except Exception as e:
            self.error_count += 1
            logger.error("Error publishing feature to stream", error=str(e))
            raise
    
    async def get_active_streams(self) -> List[Dict[str, Any]]:
        """Get active feature streams"""
        try:
            # This would query Kafka for active topics
            # For now, return a placeholder
            return [
                {
                    "topic": "feature.patient_age.patient",
                    "feature_name": "patient_age",
                    "entity_type": "patient",
                    "message_count": self.message_count,
                    "status": "active"
                }
            ]
            
        except Exception as e:
            logger.error("Error getting active streams", error=str(e))
            return []
    
    async def get_stats(self) -> Dict[str, Any]:
        """Get streaming processor statistics"""
        return {
            "is_running": self.is_running,
            "message_count": self.message_count,
            "error_count": self.error_count,
            "bootstrap_servers": self.bootstrap_servers
        }
    
    async def close(self):
        """Close the streaming processor"""
        if self.producer:
            self.producer.flush(timeout=10)
            self.producer.close()
        self.is_running = False
        logger.info("Streaming processor closed")
