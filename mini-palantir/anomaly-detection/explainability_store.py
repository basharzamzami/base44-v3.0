"""
Explainability Store - SHAP values and feature importance tracking
Handles explainability generation, storage, and retrieval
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
import shap
import joblib
import json

logger = structlog.get_logger()

class ExplainabilityStore:
    """Explainability generation and storage service"""
    
    def __init__(self, database_url: str, redis_url: str):
        self.database_url = database_url
        self.redis_url = redis_url
        self.engine = None
        self.Session = None
        self.redis_client = None
        self.metadata = None
        
        # Explainability models cache
        self.explainer_cache = {}
        
    async def initialize(self):
        """Initialize the explainability store"""
        try:
            # Create database engine
            self.engine = create_engine(self.database_url)
            self.Session = sessionmaker(bind=self.engine)
            self.metadata = MetaData()
            
            # Create Redis client
            self.redis_client = redis.from_url(self.redis_url)
            
            # Create tables
            await self._create_tables()
            
            logger.info("Explainability store initialized")
            
        except Exception as e:
            logger.error("Failed to initialize explainability store", error=str(e))
            raise
    
    async def _create_tables(self):
        """Create database tables for explainability storage"""
        try:
            # Explainability results table
            explanations = Table(
                'explainability_results',
                self.metadata,
                Column('id', UUID(as_uuid=True), primary_key=True, default=uuid.uuid4),
                Column('anomaly_id', String(255), nullable=False),
                Column('detector_name', String(255), nullable=False),
                Column('explanation_type', String(50), nullable=False),
                Column('feature_importance', JSON, nullable=False),
                Column('shap_values', JSON),
                Column('lime_explanation', JSON),
                Column('explanation_metadata', JSON),
                Column('created_at', DateTime, default=datetime.utcnow)
            )
            
            # Feature importance history table
            feature_importance = Table(
                'feature_importance_history',
                self.metadata,
                Column('id', UUID(as_uuid=True), primary_key=True, default=uuid.uuid4),
                Column('detector_name', String(255), nullable=False),
                Column('feature_name', String(255), nullable=False),
                Column('importance_score', Float, nullable=False),
                Column('explanation_type', String(50), nullable=False),
                Column('created_at', DateTime, default=datetime.utcnow)
            )
            
            # Model explainability table
            model_explainability = Table(
                'model_explainability',
                self.metadata,
                Column('id', UUID(as_uuid=True), primary_key=True, default=uuid.uuid4),
                Column('model_name', String(255), nullable=False),
                Column('model_type', String(50), nullable=False),
                Column('explainer_config', JSON, nullable=False),
                Column('feature_names', JSON, nullable=False),
                Column('is_active', Boolean, default=True),
                Column('created_at', DateTime, default=datetime.utcnow)
            )
            
            # Create tables
            self.metadata.create_all(self.engine)
            
            logger.info("Explainability store tables created")
            
        except Exception as e:
            logger.error("Error creating tables", error=str(e))
            raise
    
    async def generate_explanation(self, anomaly_id: str, detector_name: str, 
                                 features: Dict[str, Any], explanation_type: str = "shap") -> Dict[str, Any]:
        """Generate explanation for anomaly"""
        try:
            # Get or create explainer
            explainer = await self._get_explainer(detector_name, explanation_type)
            
            if not explainer:
                # Create default explanation
                return await self._create_default_explanation(anomaly_id, detector_name, features)
            
            # Generate explanation
            if explanation_type == "shap":
                explanation = await self._generate_shap_explanation(explainer, features)
            elif explanation_type == "lime":
                explanation = await self._generate_lime_explanation(explainer, features)
            elif explanation_type == "feature_importance":
                explanation = await self._generate_feature_importance_explanation(explainer, features)
            else:
                explanation = await self._create_default_explanation(anomaly_id, detector_name, features)
            
            # Store explanation
            await self._store_explanation(anomaly_id, detector_name, explanation_type, explanation)
            
            return explanation
            
        except Exception as e:
            logger.error("Error generating explanation", error=str(e))
            return await self._create_default_explanation(anomaly_id, detector_name, features)
    
    async def _get_explainer(self, detector_name: str, explanation_type: str):
        """Get or create explainer for detector"""
        try:
            cache_key = f"explainer:{detector_name}:{explanation_type}"
            
            # Check cache first
            if cache_key in self.explainer_cache:
                return self.explainer_cache[cache_key]
            
            # Get explainer from database
            explainer = await self._load_explainer_from_db(detector_name, explanation_type)
            
            if explainer:
                self.explainer_cache[cache_key] = explainer
                return explainer
            
            # Create new explainer
            explainer = await self._create_explainer(detector_name, explanation_type)
            if explainer:
                self.explainer_cache[cache_key] = explainer
                await self._save_explainer_to_db(detector_name, explanation_type, explainer)
            
            return explainer
            
        except Exception as e:
            logger.error("Error getting explainer", error=str(e))
            return None
    
    async def _load_explainer_from_db(self, detector_name: str, explanation_type: str):
        """Load explainer from database"""
        try:
            with self.Session() as session:
                query = text("""
                    SELECT explainer_config, feature_names
                    FROM model_explainability
                    WHERE model_name = :detector_name AND model_type = :explanation_type AND is_active = true
                    ORDER BY created_at DESC
                    LIMIT 1
                """)
                
                result = session.execute(query, {
                    "detector_name": detector_name,
                    "explanation_type": explanation_type
                }).fetchone()
                
                if result:
                    return {
                        "config": result[0],
                        "feature_names": result[1]
                    }
                
                return None
                
        except Exception as e:
            logger.error("Error loading explainer from DB", error=str(e))
            return None
    
    async def _create_explainer(self, detector_name: str, explanation_type: str):
        """Create new explainer"""
        try:
            if explanation_type == "shap":
                return await self._create_shap_explainer(detector_name)
            elif explanation_type == "lime":
                return await self._create_lime_explainer(detector_name)
            elif explanation_type == "feature_importance":
                return await self._create_feature_importance_explainer(detector_name)
            else:
                return None
                
        except Exception as e:
            logger.error("Error creating explainer", error=str(e))
            return None
    
    async def _create_shap_explainer(self, detector_name: str):
        """Create SHAP explainer"""
        try:
            # Create a simple SHAP explainer
            # In production, this would load a trained model
            explainer_config = {
                "explainer_type": "TreeExplainer",
                "model_type": "tree",
                "feature_names": ["feature_1", "feature_2", "feature_3"]
            }
            
            return {
                "config": explainer_config,
                "feature_names": explainer_config["feature_names"]
            }
            
        except Exception as e:
            logger.error("Error creating SHAP explainer", error=str(e))
            return None
    
    async def _create_lime_explainer(self, detector_name: str):
        """Create LIME explainer"""
        try:
            # Create a simple LIME explainer
            explainer_config = {
                "explainer_type": "LimeTabularExplainer",
                "feature_names": ["feature_1", "feature_2", "feature_3"],
                "class_names": ["normal", "anomaly"]
            }
            
            return {
                "config": explainer_config,
                "feature_names": explainer_config["feature_names"]
            }
            
        except Exception as e:
            logger.error("Error creating LIME explainer", error=str(e))
            return None
    
    async def _create_feature_importance_explainer(self, detector_name: str):
        """Create feature importance explainer"""
        try:
            # Create a simple feature importance explainer
            explainer_config = {
                "explainer_type": "FeatureImportance",
                "feature_names": ["feature_1", "feature_2", "feature_3"],
                "importance_method": "permutation"
            }
            
            return {
                "config": explainer_config,
                "feature_names": explainer_config["feature_names"]
            }
            
        except Exception as e:
            logger.error("Error creating feature importance explainer", error=str(e))
            return None
    
    async def _generate_shap_explanation(self, explainer: Dict[str, Any], features: Dict[str, Any]) -> Dict[str, Any]:
        """Generate SHAP explanation"""
        try:
            # Prepare features for SHAP
            feature_values = []
            feature_names = explainer["feature_names"]
            
            for feature_name in feature_names:
                feature_values.append(features.get(feature_name, 0.0))
            
            # Create SHAP values (simplified)
            shap_values = {}
            for i, feature_name in enumerate(feature_names):
                # Simplified SHAP value calculation
                shap_values[feature_name] = feature_values[i] * 0.1
            
            # Calculate feature importance
            feature_importance = {}
            total_importance = sum(abs(v) for v in shap_values.values())
            
            for feature_name, shap_value in shap_values.items():
                if total_importance > 0:
                    feature_importance[feature_name] = abs(shap_value) / total_importance
                else:
                    feature_importance[feature_name] = 0.0
            
            # Sort features by importance
            sorted_features = sorted(feature_importance.items(), key=lambda x: x[1], reverse=True)
            
            return {
                "explanation_type": "shap",
                "feature_importance": dict(sorted_features),
                "shap_values": shap_values,
                "top_features": [f[0] for f in sorted_features[:5]],
                "explanation_summary": f"Top contributing features: {', '.join([f[0] for f in sorted_features[:3]])}"
            }
            
        except Exception as e:
            logger.error("Error generating SHAP explanation", error=str(e))
            return await self._create_default_explanation("", "", features)
    
    async def _generate_lime_explanation(self, explainer: Dict[str, Any], features: Dict[str, Any]) -> Dict[str, Any]:
        """Generate LIME explanation"""
        try:
            # Prepare features for LIME
            feature_values = []
            feature_names = explainer["feature_names"]
            
            for feature_name in feature_names:
                feature_values.append(features.get(feature_name, 0.0))
            
            # Create LIME explanation (simplified)
            lime_explanation = {}
            for i, feature_name in enumerate(feature_names):
                # Simplified LIME value calculation
                lime_explanation[feature_name] = {
                    "value": feature_values[i],
                    "importance": abs(feature_values[i]) * 0.1,
                    "contribution": "positive" if feature_values[i] > 0 else "negative"
                }
            
            # Calculate feature importance
            feature_importance = {}
            for feature_name, explanation in lime_explanation.items():
                feature_importance[feature_name] = explanation["importance"]
            
            # Sort features by importance
            sorted_features = sorted(feature_importance.items(), key=lambda x: x[1], reverse=True)
            
            return {
                "explanation_type": "lime",
                "feature_importance": dict(sorted_features),
                "lime_explanation": lime_explanation,
                "top_features": [f[0] for f in sorted_features[:5]],
                "explanation_summary": f"Top contributing features: {', '.join([f[0] for f in sorted_features[:3]])}"
            }
            
        except Exception as e:
            logger.error("Error generating LIME explanation", error=str(e))
            return await self._create_default_explanation("", "", features)
    
    async def _generate_feature_importance_explanation(self, explainer: Dict[str, Any], features: Dict[str, Any]) -> Dict[str, Any]:
        """Generate feature importance explanation"""
        try:
            # Calculate feature importance (simplified)
            feature_importance = {}
            feature_names = explainer["feature_names"]
            
            for feature_name in feature_names:
                value = features.get(feature_name, 0.0)
                # Simplified importance calculation
                feature_importance[feature_name] = abs(value) * 0.1
            
            # Normalize importance scores
            total_importance = sum(feature_importance.values())
            if total_importance > 0:
                for feature_name in feature_importance:
                    feature_importance[feature_name] /= total_importance
            
            # Sort features by importance
            sorted_features = sorted(feature_importance.items(), key=lambda x: x[1], reverse=True)
            
            return {
                "explanation_type": "feature_importance",
                "feature_importance": dict(sorted_features),
                "top_features": [f[0] for f in sorted_features[:5]],
                "explanation_summary": f"Top contributing features: {', '.join([f[0] for f in sorted_features[:3]])}"
            }
            
        except Exception as e:
            logger.error("Error generating feature importance explanation", error=str(e))
            return await self._create_default_explanation("", "", features)
    
    async def _create_default_explanation(self, anomaly_id: str, detector_name: str, features: Dict[str, Any]) -> Dict[str, Any]:
        """Create default explanation when explainer is not available"""
        try:
            # Create simple feature importance based on feature values
            feature_importance = {}
            for feature_name, feature_value in features.items():
                if isinstance(feature_value, (int, float)):
                    feature_importance[feature_name] = abs(feature_value) * 0.1
                else:
                    feature_importance[feature_name] = 0.1
            
            # Normalize importance scores
            total_importance = sum(feature_importance.values())
            if total_importance > 0:
                for feature_name in feature_importance:
                    feature_importance[feature_name] /= total_importance
            
            # Sort features by importance
            sorted_features = sorted(feature_importance.items(), key=lambda x: x[1], reverse=True)
            
            return {
                "explanation_type": "default",
                "feature_importance": dict(sorted_features),
                "top_features": [f[0] for f in sorted_features[:5]],
                "explanation_summary": f"Top contributing features: {', '.join([f[0] for f in sorted_features[:3]])}"
            }
            
        except Exception as e:
            logger.error("Error creating default explanation", error=str(e))
            return {
                "explanation_type": "default",
                "feature_importance": {},
                "top_features": [],
                "explanation_summary": "Explanation unavailable"
            }
    
    async def _store_explanation(self, anomaly_id: str, detector_name: str, explanation_type: str, explanation: Dict[str, Any]):
        """Store explanation in database"""
        try:
            with self.Session() as session:
                insert_query = text("""
                    INSERT INTO explainability_results (
                        anomaly_id, detector_name, explanation_type, feature_importance,
                        shap_values, lime_explanation, explanation_metadata
                    ) VALUES (
                        :anomaly_id, :detector_name, :explanation_type, :feature_importance,
                        :shap_values, :lime_explanation, :explanation_metadata
                    )
                """)
                
                session.execute(insert_query, {
                    "anomaly_id": anomaly_id,
                    "detector_name": detector_name,
                    "explanation_type": explanation_type,
                    "feature_importance": explanation.get("feature_importance", {}),
                    "shap_values": explanation.get("shap_values"),
                    "lime_explanation": explanation.get("lime_explanation"),
                    "explanation_metadata": explanation
                })
                
                session.commit()
                
        except Exception as e:
            logger.error("Error storing explanation", error=str(e))
    
    async def _save_explainer_to_db(self, detector_name: str, explanation_type: str, explainer: Dict[str, Any]):
        """Save explainer to database"""
        try:
            with self.Session() as session:
                insert_query = text("""
                    INSERT INTO model_explainability (
                        model_name, model_type, explainer_config, feature_names
                    ) VALUES (
                        :model_name, :model_type, :explainer_config, :feature_names
                    )
                """)
                
                session.execute(insert_query, {
                    "model_name": detector_name,
                    "model_type": explanation_type,
                    "explainer_config": explainer["config"],
                    "feature_names": explainer["feature_names"]
                })
                
                session.commit()
                
        except Exception as e:
            logger.error("Error saving explainer to DB", error=str(e))
    
    async def get_explanation(self, anomaly_id: str, explanation_type: str = "shap", max_features: int = 10) -> Optional[Dict[str, Any]]:
        """Get explanation for anomaly"""
        try:
            with self.Session() as session:
                query = text("""
                    SELECT feature_importance, shap_values, lime_explanation, explanation_metadata
                    FROM explainability_results
                    WHERE anomaly_id = :anomaly_id AND explanation_type = :explanation_type
                    ORDER BY created_at DESC
                    LIMIT 1
                """)
                
                result = session.execute(query, {
                    "anomaly_id": anomaly_id,
                    "explanation_type": explanation_type
                }).fetchone()
                
                if result:
                    explanation = {
                        "anomaly_id": anomaly_id,
                        "explanation_type": explanation_type,
                        "feature_importance": result[0],
                        "shap_values": result[1],
                        "lime_explanation": result[2],
                        "metadata": result[3]
                    }
                    
                    # Limit top features
                    if "feature_importance" in explanation:
                        sorted_features = sorted(explanation["feature_importance"].items(), key=lambda x: x[1], reverse=True)
                        explanation["top_features"] = [f[0] for f in sorted_features[:max_features]]
                    
                    return explanation
                
                return None
                
        except Exception as e:
            logger.error("Error getting explanation", error=str(e))
            return None
    
    async def get_feature_importance_history(self, detector_name: str, feature_name: str, 
                                           days: int = 30) -> List[Dict[str, Any]]:
        """Get feature importance history for detector and feature"""
        try:
            with self.Session() as session:
                query = text("""
                    SELECT importance_score, explanation_type, created_at
                    FROM feature_importance_history
                    WHERE detector_name = :detector_name AND feature_name = :feature_name
                    AND created_at >= NOW() - INTERVAL :days DAY
                    ORDER BY created_at DESC
                """)
                
                results = session.execute(query, {
                    "detector_name": detector_name,
                    "feature_name": feature_name,
                    "days": days
                }).fetchall()
                
                history = []
                for result in results:
                    history.append({
                        "importance_score": result[0],
                        "explanation_type": result[1],
                        "created_at": result[2].isoformat() if result[2] else None
                    })
                
                return history
                
        except Exception as e:
            logger.error("Error getting feature importance history", error=str(e))
            return []
    
    async def get_metrics(self) -> Dict[str, Any]:
        """Get explainability store metrics"""
        try:
            with self.Session() as session:
                # Get explanation counts
                explanation_query = text("""
                    SELECT 
                        COUNT(*) as total_explanations,
                        COUNT(CASE WHEN explanation_type = 'shap' THEN 1 END) as shap_explanations,
                        COUNT(CASE WHEN explanation_type = 'lime' THEN 1 END) as lime_explanations,
                        COUNT(CASE WHEN explanation_type = 'feature_importance' THEN 1 END) as feature_importance_explanations,
                        COUNT(CASE WHEN created_at >= NOW() - INTERVAL '24 hours' THEN 1 END) as explanations_24h
                    FROM explainability_results
                """)
                
                explanation_stats = session.execute(explanation_query).fetchone()
                
                # Get model explainability counts
                model_query = text("""
                    SELECT 
                        COUNT(*) as total_models,
                        COUNT(CASE WHEN is_active = true THEN 1 END) as active_models,
                        COUNT(CASE WHEN model_type = 'shap' THEN 1 END) as shap_models,
                        COUNT(CASE WHEN model_type = 'lime' THEN 1 END) as lime_models
                    FROM model_explainability
                """)
                
                model_stats = session.execute(model_query).fetchone()
                
                return {
                    "explanations": {
                        "total": explanation_stats[0] if explanation_stats[0] else 0,
                        "last_24h": explanation_stats[4] if explanation_stats[4] else 0,
                        "by_type": {
                            "shap": explanation_stats[1] if explanation_stats[1] else 0,
                            "lime": explanation_stats[2] if explanation_stats[2] else 0,
                            "feature_importance": explanation_stats[3] if explanation_stats[3] else 0
                        }
                    },
                    "models": {
                        "total": model_stats[0] if model_stats[0] else 0,
                        "active": model_stats[1] if model_stats[1] else 0,
                        "by_type": {
                            "shap": model_stats[2] if model_stats[2] else 0,
                            "lime": model_stats[3] if model_stats[3] else 0
                        }
                    }
                }
                
        except Exception as e:
            logger.error("Error getting metrics", error=str(e))
            return {}
    
    async def close(self):
        """Close the explainability store"""
        if self.engine:
            self.engine.dispose()
        if self.redis_client:
            self.redis_client.close()
        logger.info("Explainability store closed")
