"""
MQTT Gateway - Connects to MQTT brokers for IoT device data
Handles vitals, location, and other real-time device telemetry
"""

import asyncio
import json
import logging
import time
from datetime import datetime
from typing import Dict, Any, List, Optional
import asyncio_mqtt
import structlog

logger = structlog.get_logger()

class MQTTGateway:
    """MQTT gateway for IoT device data ingestion"""
    
    def __init__(self, broker: str, port: int, username: Optional[str], 
                 password: Optional[str], topics: List[str], kafka_producer, 
                 output_topic: str, keepalive: int = 60):
        self.broker = broker
        self.port = port
        self.username = username
        self.password = password
        self.topics = topics
        self.kafka_producer = kafka_producer
        self.output_topic = output_topic
        self.keepalive = keepalive
        
        self.client = None
        self.is_running = False
        self.message_count = 0
        self.error_count = 0
        self.last_activity = None
        
    async def start(self):
        """Start the MQTT gateway"""
        try:
            # Create MQTT client
            self.client = asyncio_mqtt.Client(
                hostname=self.broker,
                port=self.port,
                username=self.username,
                password=self.password,
                keepalive=self.keepalive
            )
            
            # Connect to broker
            await self.client.connect()
            
            # Subscribe to topics
            for topic in self.topics:
                await self.client.subscribe(topic)
                logger.info("Subscribed to MQTT topic", topic=topic)
            
            # Start message processing
            self.is_running = True
            asyncio.create_task(self._process_messages())
            
            logger.info("MQTT gateway started", broker=self.broker, port=self.port)
            
        except Exception as e:
            logger.error("Failed to start MQTT gateway", error=str(e))
            raise
    
    async def stop(self):
        """Stop the MQTT gateway"""
        self.is_running = False
        if self.client:
            await self.client.disconnect()
        logger.info("MQTT gateway stopped")
    
    async def _process_messages(self):
        """Process incoming MQTT messages"""
        try:
            async with self.client.messages() as messages:
                async for message in messages:
                    if not self.is_running:
                        break
                    
                    await self._handle_message(message)
                    
        except Exception as e:
            self.error_count += 1
            logger.error("Error processing MQTT messages", error=str(e))
    
    async def _handle_message(self, message):
        """Handle individual MQTT message"""
        try:
            # Decode message
            topic = message.topic.value
            payload = message.payload.decode('utf-8')
            
            # Parse JSON payload
            try:
                data = json.loads(payload)
            except json.JSONDecodeError:
                data = {"raw_payload": payload}
            
            # Determine message type based on topic
            message_type = self._determine_message_type(topic)
            
            # Create Kafka message
            kafka_message = {
                "mqtt_topic": topic,
                "message_type": message_type,
                "data": data,
                "metadata": {
                    "source": "mqtt",
                    "broker": self.broker,
                    "topic": topic,
                    "qos": message.qos,
                    "retain": message.retain,
                    "received_timestamp": datetime.utcnow().isoformat()
                }
            }
            
            # Send to Kafka
            await self.kafka_producer.send_message(self.output_topic, kafka_message)
            self.message_count += 1
            self.last_activity = datetime.utcnow().isoformat()
            
            logger.debug(
                "Processed MQTT message",
                topic=topic,
                message_type=message_type
            )
            
        except Exception as e:
            self.error_count += 1
            logger.error("Error handling MQTT message", error=str(e))
    
    def _determine_message_type(self, topic: str) -> str:
        """Determine message type based on MQTT topic"""
        topic_lower = topic.lower()
        
        if 'vitals' in topic_lower:
            return 'vitals'
        elif 'location' in topic_lower:
            return 'location'
        elif 'device' in topic_lower:
            return 'device_status'
        elif 'alarm' in topic_lower:
            return 'alarm'
        elif 'battery' in topic_lower:
            return 'battery_status'
        else:
            return 'unknown'
    
    async def publish_message(self, topic: str, message: Dict[str, Any]):
        """Publish message to MQTT topic"""
        try:
            if not self.client:
                raise RuntimeError("MQTT client not connected")
            
            payload = json.dumps(message)
            await self.client.publish(topic, payload)
            
            logger.info("Published MQTT message", topic=topic)
            
        except Exception as e:
            logger.error("Error publishing MQTT message", topic=topic, error=str(e))
            raise
    
    async def get_status(self) -> Dict[str, Any]:
        """Get gateway status"""
        return {
            "status": "running" if self.is_running else "stopped",
            "last_activity": self.last_activity,
            "error_count": self.error_count,
            "message_count": self.message_count,
            "broker": self.broker,
            "port": self.port,
            "topics": self.topics
        }
