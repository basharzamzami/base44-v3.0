"""
Ingest Service - Enterprise Data Ingestion at Scale
Handles FHIR/HL7/DB/SFTP/MQTT → Kafka pipeline
"""

import asyncio
import logging
import os
from contextlib import asynccontextmanager
from typing import Dict, Any, List
import structlog
from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import uvicorn

from connectors.fhir_adapter import FHIRAdapter
from connectors.hl7_mllp_listener import HL7MLLPListener
from connectors.sftp_watcher import SFTPWatcher
from connectors.db_cdc import DatabaseCDC
from connectors.mqtt_gateway import MQTTGateway
from kafka_producer import KafkaProducerManager
from config import Settings

# Configure structured logging
structlog.configure(
    processors=[
        structlog.stdlib.filter_by_level,
        structlog.stdlib.add_logger_name,
        structlog.stdlib.add_log_level,
        structlog.stdlib.PositionalArgumentsFormatter(),
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.processors.StackInfoRenderer(),
        structlog.processors.format_exc_info,
        structlog.processors.UnicodeDecoder(),
        structlog.processors.JSONRenderer()
    ],
    context_class=dict,
    logger_factory=structlog.stdlib.LoggerFactory(),
    wrapper_class=structlog.stdlib.BoundLogger,
    cache_logger_on_first_use=True,
)

logger = structlog.get_logger()

# Global settings
settings = Settings()

# Global connector instances
connectors: Dict[str, Any] = {}
kafka_producer = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager"""
    global kafka_producer
    
    # Startup
    logger.info("Starting Ingest Service")
    
    # Initialize Kafka producer
    kafka_producer = KafkaProducerManager(settings.kafka_bootstrap_servers)
    await kafka_producer.start()
    
    # Initialize connectors
    await initialize_connectors()
    
    logger.info("Ingest Service started successfully")
    
    yield
    
    # Shutdown
    logger.info("Shutting down Ingest Service")
    await kafka_producer.stop()
    await cleanup_connectors()
    logger.info("Ingest Service shutdown complete")

app = FastAPI(
    title="Ingest Service",
    description="Enterprise data ingestion service for healthcare data",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic models
class ConnectorConfig(BaseModel):
    name: str
    type: str
    config: Dict[str, Any]
    enabled: bool = True

class IngestRequest(BaseModel):
    source: str
    data: Dict[str, Any]
    metadata: Dict[str, Any] = Field(default_factory=dict)

class IngestResponse(BaseModel):
    message_id: str
    status: str
    topic: str
    timestamp: str

class ConnectorStatus(BaseModel):
    name: str
    type: str
    status: str
    last_activity: str
    error_count: int
    message_count: int

async def initialize_connectors():
    """Initialize all configured connectors"""
    global connectors
    
    connector_configs = [
        {
            "name": "fhir_epic",
            "type": "fhir",
            "config": {
                "base_url": settings.fhir_epic_url,
                "client_id": settings.fhir_client_id,
                "client_secret": settings.fhir_client_secret,
                "topic": "ingest.raw.fhir.epic"
            }
        },
        {
            "name": "hl7_mllp",
            "type": "hl7",
            "config": {
                "port": settings.hl7_mllp_port,
                "topic": "ingest.raw.hl7.mllp"
            }
        },
        {
            "name": "sftp_claims",
            "type": "sftp",
            "config": {
                "host": settings.sftp_host,
                "username": settings.sftp_username,
                "password": settings.sftp_password,
                "remote_path": "/claims",
                "topic": "ingest.raw.sftp.claims"
            }
        },
        {
            "name": "mqtt_devices",
            "type": "mqtt",
            "config": {
                "broker": settings.mqtt_broker,
                "port": settings.mqtt_port,
                "username": settings.mqtt_username,
                "password": settings.mqtt_password,
                "topics": ["devices/vitals", "devices/location"],
                "output_topic": "ingest.raw.mqtt.devices"
            }
        },
        {
            "name": "db_cdc",
            "type": "database",
            "config": {
                "connection_string": settings.database_url,
                "tables": ["patients", "encounters", "orders"],
                "topic": "ingest.raw.db.cdc"
            }
        }
    ]
    
    for config in connector_configs:
        try:
            connector = await create_connector(config)
            if connector:
                connectors[config["name"]] = connector
                logger.info(f"Initialized connector: {config['name']}")
        except Exception as e:
            logger.error(f"Failed to initialize connector {config['name']}: {e}")

async def create_connector(config: Dict[str, Any]):
    """Create connector instance based on type"""
    connector_type = config["type"]
    connector_config = config["config"]
    
    if connector_type == "fhir":
        connector = FHIRAdapter(
            base_url=connector_config["base_url"],
            client_id=connector_config["client_id"],
            client_secret=connector_config["client_secret"],
            kafka_producer=kafka_producer,
            topic=connector_config["topic"]
        )
    elif connector_type == "hl7":
        connector = HL7MLLPListener(
            port=connector_config["port"],
            kafka_producer=kafka_producer,
            topic=connector_config["topic"]
        )
    elif connector_type == "sftp":
        connector = SFTPWatcher(
            host=connector_config["host"],
            username=connector_config["username"],
            password=connector_config["password"],
            remote_path=connector_config["remote_path"],
            kafka_producer=kafka_producer,
            topic=connector_config["topic"]
        )
    elif connector_type == "mqtt":
        connector = MQTTGateway(
            broker=connector_config["broker"],
            port=connector_config["port"],
            username=connector_config["username"],
            password=connector_config["password"],
            topics=connector_config["topics"],
            kafka_producer=kafka_producer,
            output_topic=connector_config["output_topic"]
        )
    elif connector_type == "database":
        connector = DatabaseCDC(
            connection_string=connector_config["connection_string"],
            tables=connector_config["tables"],
            kafka_producer=kafka_producer,
            topic=connector_config["topic"]
        )
    else:
        raise ValueError(f"Unknown connector type: {connector_type}")
    
    await connector.start()
    return connector

async def cleanup_connectors():
    """Cleanup all connectors"""
    for name, connector in connectors.items():
        try:
            await connector.stop()
            logger.info(f"Stopped connector: {name}")
        except Exception as e:
            logger.error(f"Error stopping connector {name}: {e}")

# API Endpoints
@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "ingest-service",
        "version": "1.0.0",
        "connectors": len(connectors)
    }

@app.get("/connectors", response_model=List[ConnectorStatus])
async def get_connectors():
    """Get status of all connectors"""
    status_list = []
    for name, connector in connectors.items():
        status = await connector.get_status()
        status_list.append(ConnectorStatus(
            name=name,
            type=connector.__class__.__name__,
            status=status["status"],
            last_activity=status["last_activity"],
            error_count=status["error_count"],
            message_count=status["message_count"]
        ))
    return status_list

@app.post("/connectors/{connector_name}/start")
async def start_connector(connector_name: str):
    """Start a specific connector"""
    if connector_name not in connectors:
        raise HTTPException(status_code=404, detail="Connector not found")
    
    try:
        await connectors[connector_name].start()
        return {"message": f"Connector {connector_name} started successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/connectors/{connector_name}/stop")
async def stop_connector(connector_name: str):
    """Stop a specific connector"""
    if connector_name not in connectors:
        raise HTTPException(status_code=404, detail="Connector not found")
    
    try:
        await connectors[connector_name].stop()
        return {"message": f"Connector {connector_name} stopped successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/ingest", response_model=IngestResponse)
async def ingest_data(request: IngestRequest, background_tasks: BackgroundTasks):
    """Manual data ingestion endpoint"""
    try:
        # Determine topic based on source
        topic = f"ingest.raw.{request.source}.manual"
        
        # Create message
        message = {
            "data": request.data,
            "metadata": {
                **request.metadata,
                "source": request.source,
                "ingestion_timestamp": asyncio.get_event_loop().time(),
                "ingestion_method": "manual_api"
            }
        }
        
        # Send to Kafka
        message_id = await kafka_producer.send_message(topic, message)
        
        return IngestResponse(
            message_id=message_id,
            status="success",
            topic=topic,
            timestamp=str(asyncio.get_event_loop().time())
        )
        
    except Exception as e:
        logger.error(f"Manual ingestion failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/metrics")
async def get_metrics():
    """Get ingestion metrics"""
    metrics = {
        "total_connectors": len(connectors),
        "active_connectors": sum(1 for c in connectors.values() if c.is_running),
        "total_messages": sum(c.message_count for c in connectors.values()),
        "total_errors": sum(c.error_count for c in connectors.values())
    }
    return metrics

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8001,
        reload=True,
        log_level="info"
    )
