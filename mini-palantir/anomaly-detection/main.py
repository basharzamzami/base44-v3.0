"""
Anomaly Detection Service - Enterprise-Grade Anomaly Detection & Explainability
Handles modular detector framework, ARS scoring, and explainability store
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

from detector_framework import DetectorFramework
from ars_scoring import ARSScoringService
from explainability_store import ExplainabilityStore
from auto_remediation import AutoRemediationService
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
detector_framework = None
ars_scoring = None
explainability_store = None
auto_remediation = None
kafka_consumer = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager"""
    global detector_framework, ars_scoring, explainability_store, auto_remediation, kafka_consumer
    
    # Startup
    logger.info("Starting Anomaly Detection Service")
    
    # Initialize services
    detector_framework = DetectorFramework(settings.database_url, settings.redis_url)
    ars_scoring = ARSScoringService(settings.database_url, settings.redis_url)
    explainability_store = ExplainabilityStore(settings.database_url, settings.redis_url)
    auto_remediation = AutoRemediationService(settings.database_url, settings.redis_url)
    
    # Initialize Kafka consumer
    kafka_consumer = KafkaConsumerManager(
        settings.kafka_bootstrap_servers,
        ["feature.*.*", "canonical.*.*", "anomaly.commands.*"],
        process_anomaly_message
    )
    
    await detector_framework.initialize()
    await ars_scoring.initialize()
    await explainability_store.initialize()
    await auto_remediation.initialize()
    await kafka_consumer.start()
    
    logger.info("Anomaly Detection Service started successfully")
    
    yield
    
    # Shutdown
    logger.info("Shutting down Anomaly Detection Service")
    await kafka_consumer.stop()
    await auto_remediation.close()
    await explainability_store.close()
    await ars_scoring.close()
    await detector_framework.close()
    logger.info("Anomaly Detection Service shutdown complete")

app = FastAPI(
    title="Anomaly Detection Service",
    description="Enterprise-grade anomaly detection and explainability service",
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
class DetectorDefinition(BaseModel):
    name: str
    description: str
    detector_type: str  # rule_based, statistical, ml_based, ensemble
    anomaly_class: str  # clinical_safety, patient_flow, rcm_billing, supply_chain, etc.
    configuration: Dict[str, Any]
    features: List[str]
    thresholds: Dict[str, float]
    tags: List[str] = Field(default_factory=list)
    author: str
    version: str = "1.0.0"

class DetectionRequest(BaseModel):
    entity_id: str
    entity_type: str
    features: Dict[str, Any]
    context: Dict[str, Any] = Field(default_factory=dict)
    detector_names: Optional[List[str]] = None

class DetectionResult(BaseModel):
    anomaly_id: str
    entity_id: str
    entity_type: str
    detector_name: str
    anomaly_class: str
    ars_score: float
    severity: str
    expected_impact: Dict[str, Any]
    explanation: Dict[str, Any]
    detected_at: str
    auto_remediation: Optional[Dict[str, Any]] = None

class ExplainabilityRequest(BaseModel):
    anomaly_id: str
    explanation_type: str = "shap"  # shap, lime, feature_importance
    max_features: int = 10

class RemediationRequest(BaseModel):
    anomaly_id: str
    remediation_type: str
    parameters: Dict[str, Any] = Field(default_factory=dict)

async def process_anomaly_message(message: Dict[str, Any]):
    """Process anomaly-related messages from Kafka"""
    try:
        message_type = message.get("metadata", {}).get("source", "unknown")
        
        if message_type == "feature_store":
            await process_feature_update(message)
        elif message_type == "canonical_service":
            await process_canonical_update(message)
        elif message_type == "anomaly_command":
            await process_anomaly_command(message)
        else:
            logger.warning("Unknown anomaly message type", message_type=message_type)
            
    except Exception as e:
        logger.error("Error processing anomaly message", error=str(e))

async def process_feature_update(message: Dict[str, Any]):
    """Process feature update for anomaly detection"""
    try:
        feature_name = message.get("feature_name")
        entity_id = message.get("entity_id")
        entity_type = message.get("entity_type")
        feature_value = message.get("feature_value")
        
        # Get applicable detectors for this feature
        detectors = await detector_framework.get_detectors_for_feature(feature_name)
        
        for detector in detectors:
            try:
                # Run detection
                detection_result = await detector_framework.run_detection(
                    detector_name=detector["name"],
                    entity_id=entity_id,
                    entity_type=entity_type,
                    features={feature_name: feature_value},
                    context={"source": "feature_update"}
                )
                
                if detection_result and detection_result.get("is_anomaly", False):
                    # Calculate ARS score
                    ars_score = await ars_scoring.calculate_ars_score(
                        detector_name=detector["name"],
                        anomaly_class=detector["anomaly_class"],
                        features={feature_name: feature_value},
                        context=detection_result.get("context", {})
                    )
                    
                    # Generate explanation
                    explanation = await explainability_store.generate_explanation(
                        anomaly_id=detection_result["anomaly_id"],
                        detector_name=detector["name"],
                        features={feature_name: feature_value},
                        explanation_type="shap"
                    )
                    
                    # Determine severity and expected impact
                    severity = ars_scoring.determine_severity(ars_score)
                    expected_impact = ars_scoring.calculate_expected_impact(
                        anomaly_class=detector["anomaly_class"],
                        ars_score=ars_score,
                        context=detection_result.get("context", {})
                    )
                    
                    # Check for auto-remediation
                    auto_remediation_result = await auto_remediation.check_auto_remediation(
                        anomaly_class=detector["anomaly_class"],
                        severity=severity,
                        ars_score=ars_score,
                        context=detection_result.get("context", {})
                    )
                    
                    # Store anomaly result
                    await detector_framework.store_anomaly_result({
                        "anomaly_id": detection_result["anomaly_id"],
                        "entity_id": entity_id,
                        "entity_type": entity_type,
                        "detector_name": detector["name"],
                        "anomaly_class": detector["anomaly_class"],
                        "ars_score": ars_score,
                        "severity": severity,
                        "expected_impact": expected_impact,
                        "explanation": explanation,
                        "auto_remediation": auto_remediation_result,
                        "features": {feature_name: feature_value},
                        "context": detection_result.get("context", {})
                    })
                    
                    logger.info(
                        "Anomaly detected",
                        anomaly_id=detection_result["anomaly_id"],
                        detector_name=detector["name"],
                        ars_score=ars_score,
                        severity=severity
                    )
                
            except Exception as e:
                logger.error(
                    "Error running detector",
                    detector_name=detector["name"],
                    entity_id=entity_id,
                    error=str(e)
                )
                
    except Exception as e:
        logger.error("Error processing feature update", error=str(e))

async def process_canonical_update(message: Dict[str, Any]):
    """Process canonical entity update for anomaly detection"""
    try:
        entity_id = message.get("canonical_id")
        entity_type = message.get("entity_type")
        entity_data = message.get("data", {})
        
        # Extract features from canonical entity
        features = extract_features_from_entity(entity_data, entity_type)
        
        if features:
            # Run detection on all applicable detectors
            detectors = await detector_framework.get_detectors_for_entity_type(entity_type)
            
            for detector in detectors:
                try:
                    # Run detection
                    detection_result = await detector_framework.run_detection(
                        detector_name=detector["name"],
                        entity_id=entity_id,
                        entity_type=entity_type,
                        features=features,
                        context={"source": "canonical_update"}
                    )
                    
                    if detection_result and detection_result.get("is_anomaly", False):
                        # Process anomaly (similar to feature update)
                        await process_anomaly_detection(detection_result, detector, entity_id, entity_type, features)
                        
                except Exception as e:
                    logger.error(
                        "Error running detector on canonical update",
                        detector_name=detector["name"],
                        entity_id=entity_id,
                        error=str(e)
                    )
        
    except Exception as e:
        logger.error("Error processing canonical update", error=str(e))

async def process_anomaly_command(message: Dict[str, Any]):
    """Process anomaly command"""
    try:
        command = message.get("command")
        command_data = message.get("data", {})
        
        if command == "run_detection":
            await detector_framework.run_detection(
                detector_name=command_data.get("detector_name"),
                entity_id=command_data.get("entity_id"),
                entity_type=command_data.get("entity_type"),
                features=command_data.get("features", {}),
                context=command_data.get("context", {})
            )
        elif command == "retrain_detector":
            await detector_framework.retrain_detector(
                detector_name=command_data.get("detector_name"),
                training_data=command_data.get("training_data", {})
            )
        elif command == "update_thresholds":
            await detector_framework.update_detector_thresholds(
                detector_name=command_data.get("detector_name"),
                thresholds=command_data.get("thresholds", {})
            )
        
        logger.info("Processed anomaly command", command=command)
        
    except Exception as e:
        logger.error("Error processing anomaly command", error=str(e))

def extract_features_from_entity(entity_data: Dict[str, Any], entity_type: str) -> Dict[str, Any]:
    """Extract features from canonical entity data"""
    try:
        features = {}
        
        if entity_type == "patient":
            features.update({
                "age": entity_data.get("age"),
                "gender": entity_data.get("gender"),
                "admission_count": entity_data.get("admission_count", 0),
                "last_visit_days_ago": entity_data.get("last_visit_days_ago", 0)
            })
        elif entity_type == "encounter":
            features.update({
                "length_of_stay": entity_data.get("length_of_stay", 0),
                "admission_type": entity_data.get("admission_type"),
                "discharge_disposition": entity_data.get("discharge_disposition"),
                "total_charges": entity_data.get("total_charges", 0)
            })
        elif entity_type == "observation":
            features.update({
                "value": entity_data.get("value"),
                "unit": entity_data.get("unit"),
                "observation_type": entity_data.get("observation_type"),
                "timestamp": entity_data.get("timestamp")
            })
        
        return {k: v for k, v in features.items() if v is not None}
        
    except Exception as e:
        logger.error("Error extracting features from entity", error=str(e))
        return {}

async def process_anomaly_detection(detection_result: Dict[str, Any], detector: Dict[str, Any], 
                                 entity_id: str, entity_type: str, features: Dict[str, Any]):
    """Process detected anomaly"""
    try:
        # Calculate ARS score
        ars_score = await ars_scoring.calculate_ars_score(
            detector_name=detector["name"],
            anomaly_class=detector["anomaly_class"],
            features=features,
            context=detection_result.get("context", {})
        )
        
        # Generate explanation
        explanation = await explainability_store.generate_explanation(
            anomaly_id=detection_result["anomaly_id"],
            detector_name=detector["name"],
            features=features,
            explanation_type="shap"
        )
        
        # Determine severity and expected impact
        severity = ars_scoring.determine_severity(ars_score)
        expected_impact = ars_scoring.calculate_expected_impact(
            anomaly_class=detector["anomaly_class"],
            ars_score=ars_score,
            context=detection_result.get("context", {})
        )
        
        # Check for auto-remediation
        auto_remediation_result = await auto_remediation.check_auto_remediation(
            anomaly_class=detector["anomaly_class"],
            severity=severity,
            ars_score=ars_score,
            context=detection_result.get("context", {})
        )
        
        # Store anomaly result
        await detector_framework.store_anomaly_result({
            "anomaly_id": detection_result["anomaly_id"],
            "entity_id": entity_id,
            "entity_type": entity_type,
            "detector_name": detector["name"],
            "anomaly_class": detector["anomaly_class"],
            "ars_score": ars_score,
            "severity": severity,
            "expected_impact": expected_impact,
            "explanation": explanation,
            "auto_remediation": auto_remediation_result,
            "features": features,
            "context": detection_result.get("context", {})
        })
        
    except Exception as e:
        logger.error("Error processing anomaly detection", error=str(e))

# API Endpoints
@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "anomaly-detection",
        "version": "1.0.0"
    }

@app.post("/detectors", response_model=Dict[str, str])
async def create_detector(detector: DetectorDefinition, background_tasks: BackgroundTasks):
    """Create a new anomaly detector"""
    try:
        # Validate detector definition
        validation_result = await detector_framework.validate_detector(detector)
        if not validation_result["valid"]:
            raise HTTPException(status_code=400, detail=validation_result["error"])
        
        # Create detector
        detector_id = await detector_framework.create_detector(detector)
        
        # Schedule background training
        background_tasks.add_task(detector_framework.train_detector_async, detector_id)
        
        return {
            "detector_id": detector_id,
            "message": "Detector created successfully"
        }
        
    except Exception as e:
        logger.error("Error creating detector", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/detectors", response_model=List[Dict[str, Any]])
async def list_detectors(
    detector_type: Optional[str] = None,
    anomaly_class: Optional[str] = None,
    tags: Optional[str] = None,
    limit: int = 100
):
    """List detectors with optional filtering"""
    try:
        filters = {}
        if detector_type:
            filters["detector_type"] = detector_type
        if anomaly_class:
            filters["anomaly_class"] = anomaly_class
        if tags:
            filters["tags"] = tags.split(",")
        
        detectors = await detector_framework.list_detectors(filters, limit)
        return detectors
        
    except Exception as e:
        logger.error("Error listing detectors", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/detectors/{detector_name}", response_model=Dict[str, Any])
async def get_detector(detector_name: str):
    """Get detector definition by name"""
    try:
        detector = await detector_framework.get_detector(detector_name)
        if not detector:
            raise HTTPException(status_code=404, detail="Detector not found")
        
        return detector
        
    except Exception as e:
        logger.error("Error getting detector", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/detectors/{detector_name}/detect", response_model=DetectionResult)
async def run_detection(detector_name: str, request: DetectionRequest):
    """Run anomaly detection on specific entity"""
    try:
        # Run detection
        detection_result = await detector_framework.run_detection(
            detector_name=detector_name,
            entity_id=request.entity_id,
            entity_type=request.entity_type,
            features=request.features,
            context=request.context
        )
        
        if not detection_result or not detection_result.get("is_anomaly", False):
            raise HTTPException(status_code=404, detail="No anomaly detected")
        
        # Calculate ARS score
        ars_score = await ars_scoring.calculate_ars_score(
            detector_name=detector_name,
            anomaly_class=detection_result.get("anomaly_class", "unknown"),
            features=request.features,
            context=request.context
        )
        
        # Generate explanation
        explanation = await explainability_store.generate_explanation(
            anomaly_id=detection_result["anomaly_id"],
            detector_name=detector_name,
            features=request.features,
            explanation_type="shap"
        )
        
        # Determine severity and expected impact
        severity = ars_scoring.determine_severity(ars_score)
        expected_impact = ars_scoring.calculate_expected_impact(
            anomaly_class=detection_result.get("anomaly_class", "unknown"),
            ars_score=ars_score,
            context=request.context
        )
        
        return DetectionResult(
            anomaly_id=detection_result["anomaly_id"],
            entity_id=request.entity_id,
            entity_type=request.entity_type,
            detector_name=detector_name,
            anomaly_class=detection_result.get("anomaly_class", "unknown"),
            ars_score=ars_score,
            severity=severity,
            expected_impact=expected_impact,
            explanation=explanation,
            detected_at=datetime.utcnow().isoformat()
        )
        
    except Exception as e:
        logger.error("Error running detection", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/detectors/{detector_name}/retrain")
async def retrain_detector(detector_name: str, training_data: Dict[str, Any]):
    """Retrain detector with new data"""
    try:
        result = await detector_framework.retrain_detector(detector_name, training_data)
        return result
        
    except Exception as e:
        logger.error("Error retraining detector", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/anomalies", response_model=List[Dict[str, Any]])
async def list_anomalies(
    anomaly_class: Optional[str] = None,
    severity: Optional[str] = None,
    detector_name: Optional[str] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    limit: int = 100
):
    """List detected anomalies with optional filtering"""
    try:
        filters = {}
        if anomaly_class:
            filters["anomaly_class"] = anomaly_class
        if severity:
            filters["severity"] = severity
        if detector_name:
            filters["detector_name"] = detector_name
        if start_date:
            filters["start_date"] = start_date
        if end_date:
            filters["end_date"] = end_date
        
        anomalies = await detector_framework.list_anomalies(filters, limit)
        return anomalies
        
    except Exception as e:
        logger.error("Error listing anomalies", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/anomalies/{anomaly_id}", response_model=Dict[str, Any])
async def get_anomaly(anomaly_id: str):
    """Get anomaly details by ID"""
    try:
        anomaly = await detector_framework.get_anomaly(anomaly_id)
        if not anomaly:
            raise HTTPException(status_code=404, detail="Anomaly not found")
        
        return anomaly
        
    except Exception as e:
        logger.error("Error getting anomaly", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/anomalies/{anomaly_id}/explain", response_model=Dict[str, Any])
async def explain_anomaly(anomaly_id: str, request: ExplainabilityRequest):
    """Generate explanation for anomaly"""
    try:
        explanation = await explainability_store.get_explanation(
            anomaly_id=anomaly_id,
            explanation_type=request.explanation_type,
            max_features=request.max_features
        )
        
        if not explanation:
            raise HTTPException(status_code=404, detail="Explanation not found")
        
        return explanation
        
    except Exception as e:
        logger.error("Error explaining anomaly", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/anomalies/{anomaly_id}/remediate", response_model=Dict[str, Any])
async def remediate_anomaly(anomaly_id: str, request: RemediationRequest):
    """Perform remediation for anomaly"""
    try:
        result = await auto_remediation.perform_remediation(
            anomaly_id=anomaly_id,
            remediation_type=request.remediation_type,
            parameters=request.parameters
        )
        
        return result
        
    except Exception as e:
        logger.error("Error remediating anomaly", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/metrics")
async def get_metrics():
    """Get anomaly detection metrics"""
    try:
        detector_metrics = await detector_framework.get_metrics()
        ars_metrics = await ars_scoring.get_metrics()
        explainability_metrics = await explainability_store.get_metrics()
        remediation_metrics = await auto_remediation.get_metrics()
        
        return {
            "detectors": detector_metrics,
            "ars_scoring": ars_metrics,
            "explainability": explainability_metrics,
            "remediation": remediation_metrics
        }
        
    except Exception as e:
        logger.error("Error getting metrics", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8006,
        reload=True,
        log_level="info"
    )
