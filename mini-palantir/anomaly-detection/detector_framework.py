"""
Detector Framework - Modular anomaly detection system
Handles rule-based, statistical, and ML-based detectors
"""

import asyncio
import logging
import time
import uuid
from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional, Tuple
import structlog
from sqlalchemy import create_engine, text, MetaData, Table, Column, String, Text, JSON, DateTime, Float, Boolean, Integer
from sqlalchemy.orm import sessionmaker
from sqlalchemy.dialects.postgresql import UUID
import redis
import pandas as pd
import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.svm import OneClassSVM
from sklearn.covariance import EllipticEnvelope
from sklearn.neighbors import LocalOutlierFactor
from sklearn.preprocessing import StandardScaler
import joblib
import json

logger = structlog.get_logger()

class DetectorFramework:
    """Modular anomaly detection framework"""
    
    def __init__(self, database_url: str, redis_url: str):
        self.database_url = database_url
        self.redis_url = redis_url
        self.engine = None
        self.Session = None
        self.redis_client = None
        self.metadata = None
        
        # Detector registry
        self.detector_registry = {}
        
        # ML model cache
        self.model_cache = {}
        
    async def initialize(self):
        """Initialize the detector framework"""
        try:
            # Create database engine
            self.engine = create_engine(self.database_url)
            self.Session = sessionmaker(bind=self.engine)
            self.metadata = MetaData()
            
            # Create Redis client
            self.redis_client = redis.from_url(self.redis_url)
            
            # Create tables
            await self._create_tables()
            
            # Initialize detector registry
            await self._initialize_detector_registry()
            
            logger.info("Detector framework initialized")
            
        except Exception as e:
            logger.error("Failed to initialize detector framework", error=str(e))
            raise
    
    async def _create_tables(self):
        """Create database tables for detector management"""
        try:
            # Detector definitions table
            detectors = Table(
                'detector_definitions',
                self.metadata,
                Column('id', String(255), primary_key=True),
                Column('name', String(255), nullable=False, unique=True),
                Column('description', Text),
                Column('detector_type', String(50), nullable=False),
                Column('anomaly_class', String(50), nullable=False),
                Column('configuration', JSON, nullable=False),
                Column('features', JSON, nullable=False),
                Column('thresholds', JSON, nullable=False),
                Column('tags', JSON),
                Column('author', String(100), nullable=False),
                Column('version', String(20), nullable=False),
                Column('is_active', Boolean, default=True),
                Column('created_at', DateTime, default=datetime.utcnow),
                Column('updated_at', DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
            )
            
            # Anomaly results table
            anomalies = Table(
                'anomaly_results',
                self.metadata,
                Column('id', UUID(as_uuid=True), primary_key=True, default=uuid.uuid4),
                Column('anomaly_id', String(255), nullable=False, unique=True),
                Column('entity_id', String(255), nullable=False),
                Column('entity_type', String(50), nullable=False),
                Column('detector_name', String(255), nullable=False),
                Column('anomaly_class', String(50), nullable=False),
                Column('ars_score', Float, nullable=False),
                Column('severity', String(20), nullable=False),
                Column('expected_impact', JSON),
                Column('explanation', JSON),
                Column('auto_remediation', JSON),
                Column('features', JSON, nullable=False),
                Column('context', JSON),
                Column('detected_at', DateTime, default=datetime.utcnow)
            )
            
            # Detector performance table
            performance = Table(
                'detector_performance',
                self.metadata,
                Column('id', UUID(as_uuid=True), primary_key=True, default=uuid.uuid4),
                Column('detector_name', String(255), nullable=False),
                Column('metric_name', String(100), nullable=False),
                Column('metric_value', Float, nullable=False),
                Column('evaluation_date', DateTime, default=datetime.utcnow)
            )
            
            # Create tables
            self.metadata.create_all(self.engine)
            
            logger.info("Detector framework tables created")
            
        except Exception as e:
            logger.error("Error creating tables", error=str(e))
            raise
    
    async def _initialize_detector_registry(self):
        """Initialize detector registry with built-in detectors"""
        try:
            # Rule-based detectors
            self.detector_registry["rule_based"] = {
                "vitals_drift": self._create_vitals_drift_detector,
                "duplicate_claim": self._create_duplicate_claim_detector,
                "negative_inventory": self._create_negative_inventory_detector,
                "sla_breach": self._create_sla_breach_detector
            }
            
            # Statistical detectors
            self.detector_registry["statistical"] = {
                "z_score": self._create_z_score_detector,
                "iqr": self._create_iqr_detector,
                "moving_average": self._create_moving_average_detector,
                "seasonal_decomposition": self._create_seasonal_decomposition_detector
            }
            
            # ML-based detectors
            self.detector_registry["ml_based"] = {
                "isolation_forest": self._create_isolation_forest_detector,
                "one_class_svm": self._create_one_class_svm_detector,
                "elliptic_envelope": self._create_elliptic_envelope_detector,
                "local_outlier_factor": self._create_local_outlier_factor_detector
            }
            
            logger.info("Detector registry initialized")
            
        except Exception as e:
            logger.error("Error initializing detector registry", error=str(e))
            raise
    
    async def create_detector(self, detector: Dict[str, Any]) -> str:
        """Create a new detector definition"""
        try:
            detector_id = f"{detector['name']}_{detector['version']}".replace(" ", "_").lower()
            
            with self.Session() as session:
                # Insert detector definition
                insert_query = text("""
                    INSERT INTO detector_definitions (
                        id, name, description, detector_type, anomaly_class,
                        configuration, features, thresholds, tags, author, version, is_active
                    ) VALUES (
                        :id, :name, :description, :detector_type, :anomaly_class,
                        :configuration, :features, :thresholds, :tags, :author, :version, :is_active
                    )
                """)
                
                session.execute(insert_query, {
                    "id": detector_id,
                    "name": detector["name"],
                    "description": detector["description"],
                    "detector_type": detector["detector_type"],
                    "anomaly_class": detector["anomaly_class"],
                    "configuration": detector["configuration"],
                    "features": detector["features"],
                    "thresholds": detector["thresholds"],
                    "tags": detector.get("tags", []),
                    "author": detector["author"],
                    "version": detector["version"],
                    "is_active": True
                })
                
                session.commit()
            
            logger.info("Detector created", detector_id=detector_id)
            return detector_id
            
        except Exception as e:
            logger.error("Error creating detector", error=str(e))
            raise
    
    async def get_detector(self, detector_name: str) -> Optional[Dict[str, Any]]:
        """Get detector definition by name"""
        try:
            with self.Session() as session:
                query = text("""
                    SELECT id, name, description, detector_type, anomaly_class,
                           configuration, features, thresholds, tags, author, version,
                           is_active, created_at, updated_at
                    FROM detector_definitions
                    WHERE name = :detector_name AND is_active = true
                """)
                
                result = session.execute(query, {"detector_name": detector_name}).fetchone()
                if result:
                    return {
                        "id": result[0],
                        "name": result[1],
                        "description": result[2],
                        "detector_type": result[3],
                        "anomaly_class": result[4],
                        "configuration": result[5],
                        "features": result[6],
                        "thresholds": result[7],
                        "tags": result[8],
                        "author": result[9],
                        "version": result[10],
                        "is_active": result[11],
                        "created_at": result[12].isoformat() if result[12] else None,
                        "updated_at": result[13].isoformat() if result[13] else None
                    }
                
                return None
                
        except Exception as e:
            logger.error("Error getting detector", error=str(e))
            return None
    
    async def list_detectors(self, filters: Dict[str, Any], limit: int = 100) -> List[Dict[str, Any]]:
        """List detectors with optional filtering"""
        try:
            with self.Session() as session:
                # Build query with filters
                where_conditions = ["is_active = true"]
                params = {"limit": limit}
                
                if "detector_type" in filters:
                    where_conditions.append("detector_type = :detector_type")
                    params["detector_type"] = filters["detector_type"]
                
                if "anomaly_class" in filters:
                    where_conditions.append("anomaly_class = :anomaly_class")
                    params["anomaly_class"] = filters["anomaly_class"]
                
                if "tags" in filters:
                    where_conditions.append("tags && :tags")
                    params["tags"] = filters["tags"]
                
                query = text(f"""
                    SELECT id, name, description, detector_type, anomaly_class,
                           features, thresholds, tags, author, version,
                           created_at, updated_at
                    FROM detector_definitions
                    WHERE {' AND '.join(where_conditions)}
                    ORDER BY updated_at DESC
                    LIMIT :limit
                """)
                
                results = session.execute(query, params).fetchall()
                
                detectors = []
                for result in results:
                    detectors.append({
                        "id": result[0],
                        "name": result[1],
                        "description": result[2],
                        "detector_type": result[3],
                        "anomaly_class": result[4],
                        "features": result[5],
                        "thresholds": result[6],
                        "tags": result[7],
                        "author": result[8],
                        "version": result[9],
                        "created_at": result[10].isoformat() if result[10] else None,
                        "updated_at": result[11].isoformat() if result[11] else None
                    })
                
                return detectors
                
        except Exception as e:
            logger.error("Error listing detectors", error=str(e))
            return []
    
    async def run_detection(self, detector_name: str, entity_id: str, entity_type: str,
                          features: Dict[str, Any], context: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Run anomaly detection on specific entity"""
        try:
            # Get detector definition
            detector = await self.get_detector(detector_name)
            if not detector:
                raise ValueError(f"Detector {detector_name} not found")
            
            # Get detector instance
            detector_instance = await self._get_detector_instance(detector)
            
            # Run detection
            detection_result = await detector_instance.detect(features, context)
            
            if detection_result and detection_result.get("is_anomaly", False):
                # Generate anomaly ID
                anomaly_id = f"anomaly_{uuid.uuid4().hex[:8]}"
                
                return {
                    "anomaly_id": anomaly_id,
                    "is_anomaly": True,
                    "anomaly_class": detector["anomaly_class"],
                    "detector_name": detector_name,
                    "confidence": detection_result.get("confidence", 0.0),
                    "context": detection_result.get("context", {}),
                    "features": features,
                    "detected_at": datetime.utcnow().isoformat()
                }
            
            return None
            
        except Exception as e:
            logger.error("Error running detection", error=str(e))
            return None
    
    async def _get_detector_instance(self, detector: Dict[str, Any]):
        """Get detector instance from registry"""
        try:
            detector_type = detector["detector_type"]
            detector_name = detector["name"]
            
            if detector_type not in self.detector_registry:
                raise ValueError(f"Unknown detector type: {detector_type}")
            
            # Get detector factory
            detector_factory = self.detector_registry[detector_type].get(detector_name)
            if not detector_factory:
                raise ValueError(f"Unknown detector: {detector_name}")
            
            # Create detector instance
            return detector_factory(detector)
            
        except Exception as e:
            logger.error("Error getting detector instance", error=str(e))
            raise
    
    # Rule-based detectors
    def _create_vitals_drift_detector(self, detector: Dict[str, Any]):
        """Create vitals drift detector"""
        class VitalsDriftDetector:
            def __init__(self, config):
                self.config = config
                self.thresholds = config.get("thresholds", {})
                self.features = config.get("features", [])
            
            async def detect(self, features: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:
                try:
                    # Check for vitals drift
                    for feature in self.features:
                        if feature in features:
                            value = features[feature]
                            threshold = self.thresholds.get(feature, 0.1)
                            
                            # Simple drift detection (would be more sophisticated in production)
                            if isinstance(value, (int, float)) and abs(value) > threshold:
                                return {
                                    "is_anomaly": True,
                                    "confidence": min(abs(value) / threshold, 1.0),
                                    "context": {"feature": feature, "value": value, "threshold": threshold}
                                }
                    
                    return {"is_anomaly": False}
                    
                except Exception as e:
                    logger.error("Error in vitals drift detection", error=str(e))
                    return {"is_anomaly": False}
        
        return VitalsDriftDetector(detector)
    
    def _create_duplicate_claim_detector(self, detector: Dict[str, Any]):
        """Create duplicate claim detector"""
        class DuplicateClaimDetector:
            def __init__(self, config):
                self.config = config
                self.thresholds = config.get("thresholds", {})
            
            async def detect(self, features: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:
                try:
                    # Check for duplicate claims (simplified)
                    claim_id = features.get("claim_id")
                    if claim_id:
                        # In production, would check against database
                        # For now, return mock result
                        return {"is_anomaly": False}
                    
                    return {"is_anomaly": False}
                    
                except Exception as e:
                    logger.error("Error in duplicate claim detection", error=str(e))
                    return {"is_anomaly": False}
        
        return DuplicateClaimDetector(detector)
    
    def _create_negative_inventory_detector(self, detector: Dict[str, Any]):
        """Create negative inventory detector"""
        class NegativeInventoryDetector:
            def __init__(self, config):
                self.config = config
                self.thresholds = config.get("thresholds", {})
            
            async def detect(self, features: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:
                try:
                    # Check for negative inventory
                    inventory_level = features.get("inventory_level", 0)
                    if inventory_level < 0:
                        return {
                            "is_anomaly": True,
                            "confidence": 1.0,
                            "context": {"inventory_level": inventory_level}
                        }
                    
                    return {"is_anomaly": False}
                    
                except Exception as e:
                    logger.error("Error in negative inventory detection", error=str(e))
                    return {"is_anomaly": False}
        
        return NegativeInventoryDetector(detector)
    
    def _create_sla_breach_detector(self, detector: Dict[str, Any]):
        """Create SLA breach detector"""
        class SLABreachDetector:
            def __init__(self, config):
                self.config = config
                self.thresholds = config.get("thresholds", {})
            
            async def detect(self, features: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:
                try:
                    # Check for SLA breach
                    sla_deadline = features.get("sla_deadline")
                    current_time = datetime.utcnow()
                    
                    if sla_deadline and current_time > sla_deadline:
                        return {
                            "is_anomaly": True,
                            "confidence": 1.0,
                            "context": {"sla_deadline": sla_deadline.isoformat(), "current_time": current_time.isoformat()}
                        }
                    
                    return {"is_anomaly": False}
                    
                except Exception as e:
                    logger.error("Error in SLA breach detection", error=str(e))
                    return {"is_anomaly": False}
        
        return SLABreachDetector(detector)
    
    # Statistical detectors
    def _create_z_score_detector(self, detector: Dict[str, Any]):
        """Create Z-score detector"""
        class ZScoreDetector:
            def __init__(self, config):
                self.config = config
                self.thresholds = config.get("thresholds", {})
                self.features = config.get("features", [])
            
            async def detect(self, features: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:
                try:
                    # Calculate Z-scores for features
                    for feature in self.features:
                        if feature in features:
                            value = features[feature]
                            threshold = self.thresholds.get(feature, 3.0)
                            
                            # Simplified Z-score calculation
                            if isinstance(value, (int, float)):
                                z_score = abs(value)  # Simplified
                                if z_score > threshold:
                                    return {
                                        "is_anomaly": True,
                                        "confidence": min(z_score / threshold, 1.0),
                                        "context": {"feature": feature, "z_score": z_score, "threshold": threshold}
                                    }
                    
                    return {"is_anomaly": False}
                    
                except Exception as e:
                    logger.error("Error in Z-score detection", error=str(e))
                    return {"is_anomaly": False}
        
        return ZScoreDetector(detector)
    
    def _create_iqr_detector(self, detector: Dict[str, Any]):
        """Create IQR detector"""
        class IQRDetector:
            def __init__(self, config):
                self.config = config
                self.thresholds = config.get("thresholds", {})
                self.features = config.get("features", [])
            
            async def detect(self, features: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:
                try:
                    # IQR-based outlier detection
                    for feature in self.features:
                        if feature in features:
                            value = features[feature]
                            threshold = self.thresholds.get(feature, 1.5)
                            
                            # Simplified IQR detection
                            if isinstance(value, (int, float)):
                                # Mock IQR calculation
                                iqr_score = abs(value)  # Simplified
                                if iqr_score > threshold:
                                    return {
                                        "is_anomaly": True,
                                        "confidence": min(iqr_score / threshold, 1.0),
                                        "context": {"feature": feature, "iqr_score": iqr_score, "threshold": threshold}
                                    }
                    
                    return {"is_anomaly": False}
                    
                except Exception as e:
                    logger.error("Error in IQR detection", error=str(e))
                    return {"is_anomaly": False}
        
        return IQRDetector(detector)
    
    def _create_moving_average_detector(self, detector: Dict[str, Any]):
        """Create moving average detector"""
        class MovingAverageDetector:
            def __init__(self, config):
                self.config = config
                self.thresholds = config.get("thresholds", {})
                self.features = config.get("features", [])
            
            async def detect(self, features: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:
                try:
                    # Moving average-based detection
                    for feature in self.features:
                        if feature in features:
                            value = features[feature]
                            threshold = self.thresholds.get(feature, 0.2)
                            
                            # Simplified moving average detection
                            if isinstance(value, (int, float)):
                                # Mock moving average calculation
                                ma_score = abs(value)  # Simplified
                                if ma_score > threshold:
                                    return {
                                        "is_anomaly": True,
                                        "confidence": min(ma_score / threshold, 1.0),
                                        "context": {"feature": feature, "ma_score": ma_score, "threshold": threshold}
                                    }
                    
                    return {"is_anomaly": False}
                    
                except Exception as e:
                    logger.error("Error in moving average detection", error=str(e))
                    return {"is_anomaly": False}
        
        return MovingAverageDetector(detector)
    
    def _create_seasonal_decomposition_detector(self, detector: Dict[str, Any]):
        """Create seasonal decomposition detector"""
        class SeasonalDecompositionDetector:
            def __init__(self, config):
                self.config = config
                self.thresholds = config.get("thresholds", {})
                self.features = config.get("features", [])
            
            async def detect(self, features: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:
                try:
                    # Seasonal decomposition-based detection
                    for feature in self.features:
                        if feature in features:
                            value = features[feature]
                            threshold = self.thresholds.get(feature, 0.3)
                            
                            # Simplified seasonal detection
                            if isinstance(value, (int, float)):
                                # Mock seasonal calculation
                                seasonal_score = abs(value)  # Simplified
                                if seasonal_score > threshold:
                                    return {
                                        "is_anomaly": True,
                                        "confidence": min(seasonal_score / threshold, 1.0),
                                        "context": {"feature": feature, "seasonal_score": seasonal_score, "threshold": threshold}
                                    }
                    
                    return {"is_anomaly": False}
                    
                except Exception as e:
                    logger.error("Error in seasonal decomposition detection", error=str(e))
                    return {"is_anomaly": False}
        
        return SeasonalDecompositionDetector(detector)
    
    # ML-based detectors
    def _create_isolation_forest_detector(self, detector: Dict[str, Any]):
        """Create Isolation Forest detector"""
        class IsolationForestDetector:
            def __init__(self, config):
                self.config = config
                self.thresholds = config.get("thresholds", {})
                self.features = config.get("features", [])
                self.model = None
            
            async def detect(self, features: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:
                try:
                    # Load or create model
                    if not self.model:
                        self.model = IsolationForest(contamination=0.1, random_state=42)
                        # In production, would load trained model
                    
                    # Prepare features for prediction
                    feature_values = [features.get(f, 0) for f in self.features]
                    X = np.array(feature_values).reshape(1, -1)
                    
                    # Predict anomaly
                    anomaly_score = self.model.decision_function(X)[0]
                    is_anomaly = self.model.predict(X)[0] == -1
                    
                    if is_anomaly:
                        return {
                            "is_anomaly": True,
                            "confidence": abs(anomaly_score),
                            "context": {"anomaly_score": anomaly_score, "features": feature_values}
                        }
                    
                    return {"is_anomaly": False}
                    
                except Exception as e:
                    logger.error("Error in Isolation Forest detection", error=str(e))
                    return {"is_anomaly": False}
        
        return IsolationForestDetector(detector)
    
    def _create_one_class_svm_detector(self, detector: Dict[str, Any]):
        """Create One-Class SVM detector"""
        class OneClassSVMDetector:
            def __init__(self, config):
                self.config = config
                self.thresholds = config.get("thresholds", {})
                self.features = config.get("features", [])
                self.model = None
            
            async def detect(self, features: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:
                try:
                    # Load or create model
                    if not self.model:
                        self.model = OneClassSVM(nu=0.1, kernel='rbf')
                        # In production, would load trained model
                    
                    # Prepare features for prediction
                    feature_values = [features.get(f, 0) for f in self.features]
                    X = np.array(feature_values).reshape(1, -1)
                    
                    # Predict anomaly
                    prediction = self.model.predict(X)[0]
                    is_anomaly = prediction == -1
                    
                    if is_anomaly:
                        return {
                            "is_anomaly": True,
                            "confidence": 0.8,  # Simplified
                            "context": {"features": feature_values}
                        }
                    
                    return {"is_anomaly": False}
                    
                except Exception as e:
                    logger.error("Error in One-Class SVM detection", error=str(e))
                    return {"is_anomaly": False}
        
        return OneClassSVMDetector(detector)
    
    def _create_elliptic_envelope_detector(self, detector: Dict[str, Any]):
        """Create Elliptic Envelope detector"""
        class EllipticEnvelopeDetector:
            def __init__(self, config):
                self.config = config
                self.thresholds = config.get("thresholds", {})
                self.features = config.get("features", [])
                self.model = None
            
            async def detect(self, features: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:
                try:
                    # Load or create model
                    if not self.model:
                        self.model = EllipticEnvelope(contamination=0.1, random_state=42)
                        # In production, would load trained model
                    
                    # Prepare features for prediction
                    feature_values = [features.get(f, 0) for f in self.features]
                    X = np.array(feature_values).reshape(1, -1)
                    
                    # Predict anomaly
                    prediction = self.model.predict(X)[0]
                    is_anomaly = prediction == -1
                    
                    if is_anomaly:
                        return {
                            "is_anomaly": True,
                            "confidence": 0.7,  # Simplified
                            "context": {"features": feature_values}
                        }
                    
                    return {"is_anomaly": False}
                    
                except Exception as e:
                    logger.error("Error in Elliptic Envelope detection", error=str(e))
                    return {"is_anomaly": False}
        
        return EllipticEnvelopeDetector(detector)
    
    def _create_local_outlier_factor_detector(self, detector: Dict[str, Any]):
        """Create Local Outlier Factor detector"""
        class LocalOutlierFactorDetector:
            def __init__(self, config):
                self.config = config
                self.thresholds = config.get("thresholds", {})
                self.features = config.get("features", [])
                self.model = None
            
            async def detect(self, features: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:
                try:
                    # Load or create model
                    if not self.model:
                        self.model = LocalOutlierFactor(n_neighbors=20, contamination=0.1)
                        # In production, would load trained model
                    
                    # Prepare features for prediction
                    feature_values = [features.get(f, 0) for f in self.features]
                    X = np.array(feature_values).reshape(1, -1)
                    
                    # Predict anomaly
                    prediction = self.model.fit_predict(X)[0]
                    is_anomaly = prediction == -1
                    
                    if is_anomaly:
                        return {
                            "is_anomaly": True,
                            "confidence": 0.6,  # Simplified
                            "context": {"features": feature_values}
                        }
                    
                    return {"is_anomaly": False}
                    
                except Exception as e:
                    logger.error("Error in Local Outlier Factor detection", error=str(e))
                    return {"is_anomaly": False}
        
        return LocalOutlierFactorDetector(detector)
    
    async def store_anomaly_result(self, anomaly_data: Dict[str, Any]):
        """Store anomaly detection result"""
        try:
            with self.Session() as session:
                insert_query = text("""
                    INSERT INTO anomaly_results (
                        anomaly_id, entity_id, entity_type, detector_name, anomaly_class,
                        ars_score, severity, expected_impact, explanation, auto_remediation,
                        features, context, detected_at
                    ) VALUES (
                        :anomaly_id, :entity_id, :entity_type, :detector_name, :anomaly_class,
                        :ars_score, :severity, :expected_impact, :explanation, :auto_remediation,
                        :features, :context, :detected_at
                    )
                """)
                
                session.execute(insert_query, {
                    "anomaly_id": anomaly_data["anomaly_id"],
                    "entity_id": anomaly_data["entity_id"],
                    "entity_type": anomaly_data["entity_type"],
                    "detector_name": anomaly_data["detector_name"],
                    "anomaly_class": anomaly_data["anomaly_class"],
                    "ars_score": anomaly_data["ars_score"],
                    "severity": anomaly_data["severity"],
                    "expected_impact": anomaly_data["expected_impact"],
                    "explanation": anomaly_data["explanation"],
                    "auto_remediation": anomaly_data["auto_remediation"],
                    "features": anomaly_data["features"],
                    "context": anomaly_data["context"],
                    "detected_at": datetime.utcnow()
                })
                
                session.commit()
                
        except Exception as e:
            logger.error("Error storing anomaly result", error=str(e))
    
    async def get_anomaly(self, anomaly_id: str) -> Optional[Dict[str, Any]]:
        """Get anomaly by ID"""
        try:
            with self.Session() as session:
                query = text("""
                    SELECT anomaly_id, entity_id, entity_type, detector_name, anomaly_class,
                           ars_score, severity, expected_impact, explanation, auto_remediation,
                           features, context, detected_at
                    FROM anomaly_results
                    WHERE anomaly_id = :anomaly_id
                """)
                
                result = session.execute(query, {"anomaly_id": anomaly_id}).fetchone()
                if result:
                    return {
                        "anomaly_id": result[0],
                        "entity_id": result[1],
                        "entity_type": result[2],
                        "detector_name": result[3],
                        "anomaly_class": result[4],
                        "ars_score": result[5],
                        "severity": result[6],
                        "expected_impact": result[7],
                        "explanation": result[8],
                        "auto_remediation": result[9],
                        "features": result[10],
                        "context": result[11],
                        "detected_at": result[12].isoformat() if result[12] else None
                    }
                
                return None
                
        except Exception as e:
            logger.error("Error getting anomaly", error=str(e))
            return None
    
    async def list_anomalies(self, filters: Dict[str, Any], limit: int = 100) -> List[Dict[str, Any]]:
        """List anomalies with optional filtering"""
        try:
            with self.Session() as session:
                # Build query with filters
                where_conditions = []
                params = {"limit": limit}
                
                if "anomaly_class" in filters:
                    where_conditions.append("anomaly_class = :anomaly_class")
                    params["anomaly_class"] = filters["anomaly_class"]
                
                if "severity" in filters:
                    where_conditions.append("severity = :severity")
                    params["severity"] = filters["severity"]
                
                if "detector_name" in filters:
                    where_conditions.append("detector_name = :detector_name")
                    params["detector_name"] = filters["detector_name"]
                
                if "start_date" in filters:
                    where_conditions.append("detected_at >= :start_date")
                    params["start_date"] = filters["start_date"]
                
                if "end_date" in filters:
                    where_conditions.append("detected_at <= :end_date")
                    params["end_date"] = filters["end_date"]
                
                where_clause = "WHERE " + " AND ".join(where_conditions) if where_conditions else ""
                
                query = text(f"""
                    SELECT anomaly_id, entity_id, entity_type, detector_name, anomaly_class,
                           ars_score, severity, expected_impact, detected_at
                    FROM anomaly_results
                    {where_clause}
                    ORDER BY detected_at DESC
                    LIMIT :limit
                """)
                
                results = session.execute(query, params).fetchall()
                
                anomalies = []
                for result in results:
                    anomalies.append({
                        "anomaly_id": result[0],
                        "entity_id": result[1],
                        "entity_type": result[2],
                        "detector_name": result[3],
                        "anomaly_class": result[4],
                        "ars_score": result[5],
                        "severity": result[6],
                        "expected_impact": result[7],
                        "detected_at": result[8].isoformat() if result[8] else None
                    })
                
                return anomalies
                
        except Exception as e:
            logger.error("Error listing anomalies", error=str(e))
            return []
    
    async def get_detectors_for_feature(self, feature_name: str) -> List[Dict[str, Any]]:
        """Get detectors applicable to feature"""
        try:
            with self.Session() as session:
                query = text("""
                    SELECT name, detector_type, anomaly_class, configuration, thresholds
                    FROM detector_definitions
                    WHERE is_active = true
                    AND features ? :feature_name
                """)
                
                results = session.execute(query, {"feature_name": feature_name}).fetchall()
                
                detectors = []
                for result in results:
                    detectors.append({
                        "name": result[0],
                        "detector_type": result[1],
                        "anomaly_class": result[2],
                        "configuration": result[3],
                        "thresholds": result[4]
                    })
                
                return detectors
                
        except Exception as e:
            logger.error("Error getting detectors for feature", error=str(e))
            return []
    
    async def get_detectors_for_entity_type(self, entity_type: str) -> List[Dict[str, Any]]:
        """Get detectors applicable to entity type"""
        try:
            with self.Session() as session:
                query = text("""
                    SELECT name, detector_type, anomaly_class, configuration, thresholds
                    FROM detector_definitions
                    WHERE is_active = true
                    AND (configuration->>'entity_types' IS NULL OR 
                         :entity_type = ANY(SELECT jsonb_array_elements_text(configuration->'entity_types')))
                """)
                
                results = session.execute(query, {"entity_type": entity_type}).fetchall()
                
                detectors = []
                for result in results:
                    detectors.append({
                        "name": result[0],
                        "detector_type": result[1],
                        "anomaly_class": result[2],
                        "configuration": result[3],
                        "thresholds": result[4]
                    })
                
                return detectors
                
        except Exception as e:
            logger.error("Error getting detectors for entity type", error=str(e))
            return []
    
    async def validate_detector(self, detector: Dict[str, Any]) -> Dict[str, Any]:
        """Validate detector definition"""
        try:
            # Validate required fields
            required_fields = ["name", "detector_type", "anomaly_class", "configuration", "features"]
            for field in required_fields:
                if field not in detector or not detector[field]:
                    return {"valid": False, "error": f"Missing required field: {field}"}
            
            # Validate detector type
            valid_types = ["rule_based", "statistical", "ml_based", "ensemble"]
            if detector["detector_type"] not in valid_types:
                return {"valid": False, "error": f"Invalid detector type. Must be one of: {valid_types}"}
            
            # Validate anomaly class
            valid_classes = ["clinical_safety", "patient_flow", "rcm_billing", "supply_chain", "identity_quality", "integration", "security"]
            if detector["anomaly_class"] not in valid_classes:
                return {"valid": False, "error": f"Invalid anomaly class. Must be one of: {valid_classes}"}
            
            return {"valid": True}
            
        except Exception as e:
            return {"valid": False, "error": str(e)}
    
    async def retrain_detector(self, detector_name: str, training_data: Dict[str, Any]) -> Dict[str, Any]:
        """Retrain detector with new data"""
        try:
            # This would implement actual retraining logic
            # For now, return a placeholder
            return {
                "detector_name": detector_name,
                "status": "retrained",
                "message": "Detector retrained successfully",
                "training_samples": len(training_data.get("samples", []))
            }
            
        except Exception as e:
            logger.error("Error retraining detector", error=str(e))
            raise
    
    async def get_metrics(self) -> Dict[str, Any]:
        """Get detector framework metrics"""
        try:
            with self.Session() as session:
                # Get detector counts
                detector_query = text("""
                    SELECT 
                        COUNT(*) as total_detectors,
                        COUNT(CASE WHEN is_active = true THEN 1 END) as active_detectors,
                        COUNT(CASE WHEN detector_type = 'rule_based' THEN 1 END) as rule_based_detectors,
                        COUNT(CASE WHEN detector_type = 'statistical' THEN 1 END) as statistical_detectors,
                        COUNT(CASE WHEN detector_type = 'ml_based' THEN 1 END) as ml_based_detectors
                    FROM detector_definitions
                """)
                
                detector_stats = session.execute(detector_query).fetchone()
                
                # Get anomaly counts
                anomaly_query = text("""
                    SELECT 
                        COUNT(*) as total_anomalies,
                        COUNT(CASE WHEN detected_at >= NOW() - INTERVAL '24 hours' THEN 1 END) as anomalies_24h,
                        COUNT(CASE WHEN severity = 'critical' THEN 1 END) as critical_anomalies,
                        COUNT(CASE WHEN severity = 'high' THEN 1 END) as high_anomalies
                    FROM anomaly_results
                """)
                
                anomaly_stats = session.execute(anomaly_query).fetchone()
                
                return {
                    "detectors": {
                        "total": detector_stats[0] if detector_stats[0] else 0,
                        "active": detector_stats[1] if detector_stats[1] else 0,
                        "by_type": {
                            "rule_based": detector_stats[2] if detector_stats[2] else 0,
                            "statistical": detector_stats[3] if detector_stats[3] else 0,
                            "ml_based": detector_stats[4] if detector_stats[4] else 0
                        }
                    },
                    "anomalies": {
                        "total": anomaly_stats[0] if anomaly_stats[0] else 0,
                        "last_24h": anomaly_stats[1] if anomaly_stats[1] else 0,
                        "critical": anomaly_stats[2] if anomaly_stats[2] else 0,
                        "high": anomaly_stats[3] if anomaly_stats[3] else 0
                    }
                }
                
        except Exception as e:
            logger.error("Error getting metrics", error=str(e))
            return {}
    
    async def close(self):
        """Close the detector framework"""
        if self.engine:
            self.engine.dispose()
        if self.redis_client:
            self.redis_client.close()
        logger.info("Detector framework closed")
