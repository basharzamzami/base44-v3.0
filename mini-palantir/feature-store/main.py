"""
Feature Store Service - Streaming Feature Computation & Online Cache
Handles feature definitions, computation, and serving
"""

import asyncio
import logging
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional
import structlog
from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import uvicorn

from feature_engine import FeatureEngine
from feature_cache import FeatureCache
from streaming_processor import StreamingProcessor
from kafka_consumer import KafkaConsumerManager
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

# Global services
feature_engine = None
feature_cache = None
streaming_processor = None
kafka_consumer = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager"""
    global feature_engine, feature_cache, streaming_processor, kafka_consumer
    
    # Startup
    logger.info("Starting Feature Store Service")
    
    # Initialize services
    feature_engine = FeatureEngine(settings.database_url, settings.redis_url)
    feature_cache = FeatureCache(settings.redis_url)
    streaming_processor = StreamingProcessor(settings.kafka_bootstrap_servers)
    
    # Initialize Kafka consumer
    kafka_consumer = KafkaConsumerManager(
        settings.kafka_bootstrap_servers,
        ["canonical.patient.v1", "canonical.encounter.v1", "canonical.observation.v1"],
        process_canonical_message
    )
    
    await feature_engine.initialize()
    await feature_cache.initialize()
    await streaming_processor.initialize()
    await kafka_consumer.start()
    
    logger.info("Feature Store Service started successfully")
    
    yield
    
    # Shutdown
    logger.info("Shutting down Feature Store Service")
    await kafka_consumer.stop()
    await streaming_processor.close()
    await feature_cache.close()
    await feature_engine.close()
    logger.info("Feature Store Service shutdown complete")

app = FastAPI(
    title="Feature Store Service",
    description="Streaming feature computation and online cache service",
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
class FeatureDefinition(BaseModel):
    name: str
    description: str
    feature_type: str  # numerical, categorical, text, embedding
    entity_type: str
    computation_sql: str
    window_size: int = 0  # 0 for point-in-time, >0 for windowed
    aggregation_type: Optional[str] = None  # sum, avg, max, min, count
    tags: List[str] = Field(default_factory=list)
    author: str
    version: str = "1.0.0"

class FeatureRequest(BaseModel):
    entity_id: str
    entity_type: str
    feature_names: List[str]
    timestamp: Optional[datetime] = None

class FeatureResponse(BaseModel):
    entity_id: str
    entity_type: str
    features: Dict[str, Any]
    timestamp: str
    cache_hit: bool = False

class FeatureComputation(BaseModel):
    feature_name: str
    entity_id: str
    entity_type: str
    input_data: Dict[str, Any]
    computation_context: Dict[str, Any] = Field(default_factory=dict)

async def process_canonical_message(message: Dict[str, Any]):
    """Process canonical entity messages for feature computation"""
    try:
        entity_type = message.get("entity_type", "unknown")
        canonical_id = message.get("canonical_id")
        
        if not canonical_id:
            return
        
        # Get applicable features for this entity type
        features = await feature_engine.get_features_for_entity_type(entity_type)
        
        for feature in features:
            try:
                # Compute feature
                feature_value = await feature_engine.compute_feature(
                    feature_name=feature["name"],
                    entity_id=canonical_id,
                    entity_type=entity_type,
                    input_data=message,
                    computation_context={"source": "canonical_message"}
                )
                
                # Store in cache
                await feature_cache.store_feature(
                    entity_id=canonical_id,
                    entity_type=entity_type,
                    feature_name=feature["name"],
                    feature_value=feature_value,
                    timestamp=datetime.utcnow()
                )
                
                # Publish to feature stream
                await streaming_processor.publish_feature(
                    feature_name=feature["name"],
                    entity_id=canonical_id,
                    entity_type=entity_type,
                    feature_value=feature_value,
                    timestamp=datetime.utcnow()
                )
                
                logger.info(
                    "Computed and cached feature",
                    feature_name=feature["name"],
                    entity_id=canonical_id,
                    entity_type=entity_type
                )
                
            except Exception as e:
                logger.error(
                    "Error computing feature",
                    feature_name=feature["name"],
                    entity_id=canonical_id,
                    error=str(e)
                )
                
    except Exception as e:
        logger.error("Error processing canonical message", error=str(e))

# API Endpoints
@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "feature-store",
        "version": "1.0.0"
    }

@app.post("/features", response_model=Dict[str, str])
async def create_feature(feature: FeatureDefinition, background_tasks: BackgroundTasks):
    """Create a new feature definition"""
    try:
        # Validate feature definition
        validation_result = await feature_engine.validate_feature(feature)
        if not validation_result["valid"]:
            raise HTTPException(status_code=400, detail=validation_result["error"])
        
        # Create feature
        feature_id = await feature_engine.create_feature(feature)
        
        # Schedule background computation for existing entities
        background_tasks.add_task(compute_existing_entities, feature_id)
        
        return {
            "feature_id": feature_id,
            "message": "Feature created successfully"
        }
        
    except Exception as e:
        logger.error("Error creating feature", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/features", response_model=List[Dict[str, Any]])
async def list_features(
    entity_type: Optional[str] = None,
    feature_type: Optional[str] = None,
    tags: Optional[str] = None,
    limit: int = 100
):
    """List features with optional filtering"""
    try:
        filters = {}
        if entity_type:
            filters["entity_type"] = entity_type
        if feature_type:
            filters["feature_type"] = feature_type
        if tags:
            filters["tags"] = tags.split(",")
        
        features = await feature_engine.list_features(filters, limit)
        return features
        
    except Exception as e:
        logger.error("Error listing features", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/features/{feature_name}", response_model=Dict[str, Any])
async def get_feature(feature_name: str):
    """Get feature definition by name"""
    try:
        feature = await feature_engine.get_feature(feature_name)
        if not feature:
            raise HTTPException(status_code=404, detail="Feature not found")
        
        return feature
        
    except Exception as e:
        logger.error("Error getting feature", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/features/{feature_name}/compute", response_model=Dict[str, Any])
async def compute_feature(feature_name: str, computation: FeatureComputation):
    """Compute feature for specific entity"""
    try:
        result = await feature_engine.compute_feature(
            feature_name=feature_name,
            entity_id=computation.entity_id,
            entity_type=computation.entity_type,
            input_data=computation.input_data,
            computation_context=computation.computation_context
        )
        
        return {
            "feature_name": feature_name,
            "entity_id": computation.entity_id,
            "entity_type": computation.entity_type,
            "feature_value": result,
            "computed_at": datetime.utcnow().isoformat()
        }
        
    except Exception as e:
        logger.error("Error computing feature", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/features/get", response_model=FeatureResponse)
async def get_features(request: FeatureRequest):
    """Get features for an entity"""
    try:
        features = {}
        cache_hits = 0
        total_features = len(request.feature_names)
        
        for feature_name in request.feature_names:
            # Try to get from cache first
            cached_value = await feature_cache.get_feature(
                entity_id=request.entity_id,
                entity_type=request.entity_type,
                feature_name=feature_name,
                timestamp=request.timestamp
            )
            
            if cached_value is not None:
                features[feature_name] = cached_value
                cache_hits += 1
            else:
                # Compute feature if not in cache
                try:
                    feature_value = await feature_engine.compute_feature(
                        feature_name=feature_name,
                        entity_id=request.entity_id,
                        entity_type=request.entity_type,
                        input_data={},  # Would need to fetch entity data
                        computation_context={"source": "api_request"}
                    )
                    features[feature_name] = feature_value
                    
                    # Cache the computed value
                    await feature_cache.store_feature(
                        entity_id=request.entity_id,
                        entity_type=request.entity_type,
                        feature_name=feature_name,
                        feature_value=feature_value,
                        timestamp=request.timestamp or datetime.utcnow()
                    )
                    
                except Exception as e:
                    logger.error(f"Error computing feature {feature_name}", error=str(e))
                    features[feature_name] = None
        
        return FeatureResponse(
            entity_id=request.entity_id,
            entity_type=request.entity_type,
            features=features,
            timestamp=(request.timestamp or datetime.utcnow()).isoformat(),
            cache_hit=cache_hits == total_features
        )
        
    except Exception as e:
        logger.error("Error getting features", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/features/{feature_name}/values")
async def get_feature_values(
    feature_name: str,
    entity_type: str,
    entity_ids: Optional[str] = None,
    start_time: Optional[datetime] = None,
    end_time: Optional[datetime] = None,
    limit: int = 1000
):
    """Get feature values for multiple entities"""
    try:
        entity_id_list = entity_ids.split(",") if entity_ids else None
        
        values = await feature_cache.get_feature_values(
            feature_name=feature_name,
            entity_type=entity_type,
            entity_ids=entity_id_list,
            start_time=start_time,
            end_time=end_time,
            limit=limit
        )
        
        return {
            "feature_name": feature_name,
            "entity_type": entity_type,
            "values": values,
            "count": len(values)
        }
        
    except Exception as e:
        logger.error("Error getting feature values", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/features/{feature_name}/statistics")
async def get_feature_statistics(feature_name: str, entity_type: str):
    """Get feature statistics"""
    try:
        stats = await feature_engine.get_feature_statistics(feature_name, entity_type)
        return stats
        
    except Exception as e:
        logger.error("Error getting feature statistics", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/features/{feature_name}/backfill")
async def backfill_feature(feature_name: str, entity_type: str, background_tasks: BackgroundTasks):
    """Backfill feature for all entities of given type"""
    try:
        # Schedule background backfill
        background_tasks.add_task(backfill_feature_task, feature_name, entity_type)
        
        return {
            "message": f"Backfill started for feature {feature_name}",
            "entity_type": entity_type
        }
        
    except Exception as e:
        logger.error("Error starting feature backfill", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/cache/stats")
async def get_cache_stats():
    """Get feature cache statistics"""
    try:
        stats = await feature_cache.get_stats()
        return stats
        
    except Exception as e:
        logger.error("Error getting cache stats", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/cache/clear")
async def clear_cache(entity_type: Optional[str] = None, feature_name: Optional[str] = None):
    """Clear feature cache"""
    try:
        await feature_cache.clear_cache(entity_type, feature_name)
        return {"message": "Cache cleared successfully"}
        
    except Exception as e:
        logger.error("Error clearing cache", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/streams/features")
async def get_feature_streams():
    """Get active feature streams"""
    try:
        streams = await streaming_processor.get_active_streams()
        return streams
        
    except Exception as e:
        logger.error("Error getting feature streams", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/metrics")
async def get_metrics():
    """Get feature store metrics"""
    try:
        metrics = await feature_engine.get_metrics()
        cache_stats = await feature_cache.get_stats()
        stream_stats = await streaming_processor.get_stats()
        
        return {
            "features": metrics,
            "cache": cache_stats,
            "streams": stream_stats
        }
        
    except Exception as e:
        logger.error("Error getting metrics", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

# Background tasks
async def compute_existing_entities(feature_id: str):
    """Compute feature for existing entities"""
    try:
        # This would find all entities of the feature's entity type
        # and compute the feature for each one
        logger.info("Starting background computation for existing entities", feature_id=feature_id)
        
        # Placeholder implementation
        await asyncio.sleep(1)
        
        logger.info("Completed background computation", feature_id=feature_id)
        
    except Exception as e:
        logger.error("Error in background computation", feature_id=feature_id, error=str(e))

async def backfill_feature_task(feature_name: str, entity_type: str):
    """Backfill feature for all entities"""
    try:
        logger.info("Starting feature backfill", feature_name=feature_name, entity_type=entity_type)
        
        # This would find all entities of the given type
        # and compute the feature for each one
        
        # Placeholder implementation
        await asyncio.sleep(1)
        
        logger.info("Completed feature backfill", feature_name=feature_name, entity_type=entity_type)
        
    except Exception as e:
        logger.error("Error in feature backfill", feature_name=feature_name, error=str(e))

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8004,
        reload=True,
        log_level="info"
    )
