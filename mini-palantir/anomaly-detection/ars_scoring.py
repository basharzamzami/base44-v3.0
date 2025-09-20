"""
ARS Scoring Service - Anomaly Risk Score calculation and calibration
Handles ARS calculation, severity determination, and expected impact analysis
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
import json

logger = structlog.get_logger()

class ARSScoringService:
    """Anomaly Risk Score calculation and calibration service"""
    
    def __init__(self, database_url: str, redis_url: str):
        self.database_url = database_url
        self.redis_url = redis_url
        self.engine = None
        self.Session = None
        self.redis_client = None
        self.metadata = None
        
        # ARS scoring configuration
        self.anomaly_class_weights = {
            "clinical_safety": 1.0,
            "patient_flow": 0.8,
            "rcm_billing": 0.6,
            "supply_chain": 0.7,
            "identity_quality": 0.5,
            "integration": 0.4,
            "security": 0.9
        }
        
        # Severity thresholds
        self.severity_thresholds = {
            "critical": 90.0,
            "high": 70.0,
            "medium": 50.0,
            "low": 30.0
        }
        
        # Expected impact factors
        self.impact_factors = {
            "clinical_safety": {
                "patient_harm": 0.4,
                "regulatory_risk": 0.3,
                "operational_impact": 0.2,
                "financial_impact": 0.1
            },
            "patient_flow": {
                "capacity_impact": 0.3,
                "patient_experience": 0.3,
                "operational_efficiency": 0.2,
                "financial_impact": 0.2
            },
            "rcm_billing": {
                "revenue_impact": 0.4,
                "compliance_risk": 0.3,
                "operational_impact": 0.2,
                "patient_impact": 0.1
            },
            "supply_chain": {
                "operational_impact": 0.4,
                "patient_safety": 0.3,
                "financial_impact": 0.2,
                "compliance_risk": 0.1
            }
        }
        
    async def initialize(self):
        """Initialize the ARS scoring service"""
        try:
            # Create database engine
            self.engine = create_engine(self.database_url)
            self.Session = sessionmaker(bind=self.engine)
            self.metadata = MetaData()
            
            # Create Redis client
            self.redis_client = redis.from_url(self.redis_url)
            
            # Create tables
            await self._create_tables()
            
            logger.info("ARS scoring service initialized")
            
        except Exception as e:
            logger.error("Failed to initialize ARS scoring service", error=str(e))
            raise
    
    async def _create_tables(self):
        """Create database tables for ARS scoring"""
        try:
            # ARS scores table
            ars_scores = Table(
                'ars_scores',
                self.metadata,
                Column('id', UUID(as_uuid=True), primary_key=True, default=uuid.uuid4),
                Column('anomaly_id', String(255), nullable=False, unique=True),
                Column('detector_name', String(255), nullable=False),
                Column('anomaly_class', String(50), nullable=False),
                Column('raw_score', Float, nullable=False),
                Column('calibrated_score', Float, nullable=False),
                Column('severity', String(20), nullable=False),
                Column('expected_impact', JSON, nullable=False),
                Column('scoring_context', JSON),
                Column('created_at', DateTime, default=datetime.utcnow)
            )
            
            # ARS calibration table
            ars_calibration = Table(
                'ars_calibration',
                self.metadata,
                Column('id', UUID(as_uuid=True), primary_key=True, default=uuid.uuid4),
                Column('detector_name', String(255), nullable=False),
                Column('anomaly_class', String(50), nullable=False),
                Column('calibration_data', JSON, nullable=False),
                Column('calibration_date', DateTime, default=datetime.utcnow)
            )
            
            # Expected impact analysis table
            impact_analysis = Table(
                'impact_analysis',
                self.metadata,
                Column('id', UUID(as_uuid=True), primary_key=True, default=uuid.uuid4),
                Column('anomaly_id', String(255), nullable=False),
                Column('impact_type', String(50), nullable=False),
                Column('impact_score', Float, nullable=False),
                Column('impact_description', Text),
                Column('mitigation_suggestions', JSON),
                Column('created_at', DateTime, default=datetime.utcnow)
            )
            
            # Create tables
            self.metadata.create_all(self.engine)
            
            logger.info("ARS scoring tables created")
            
        except Exception as e:
            logger.error("Error creating tables", error=str(e))
            raise
    
    async def calculate_ars_score(self, detector_name: str, anomaly_class: str, 
                                features: Dict[str, Any], context: Dict[str, Any]) -> float:
        """Calculate Anomaly Risk Score"""
        try:
            # Get base score from detector
            base_score = await self._calculate_base_score(detector_name, features, context)
            
            # Apply anomaly class weight
            class_weight = self.anomaly_class_weights.get(anomaly_class, 0.5)
            weighted_score = base_score * class_weight
            
            # Apply context adjustments
            context_adjustment = await self._calculate_context_adjustment(context)
            adjusted_score = weighted_score * context_adjustment
            
            # Apply calibration
            calibrated_score = await self._apply_calibration(detector_name, anomaly_class, adjusted_score)
            
            # Ensure score is within bounds
            final_score = max(0.0, min(100.0, calibrated_score))
            
            # Store ARS score
            await self._store_ars_score(
                anomaly_id=context.get("anomaly_id", f"ars_{uuid.uuid4().hex[:8]}"),
                detector_name=detector_name,
                anomaly_class=anomaly_class,
                raw_score=base_score,
                calibrated_score=final_score,
                context=context
            )
            
            return final_score
            
        except Exception as e:
            logger.error("Error calculating ARS score", error=str(e))
            return 0.0
    
    async def _calculate_base_score(self, detector_name: str, features: Dict[str, Any], 
                                  context: Dict[str, Any]) -> float:
        """Calculate base score from detector"""
        try:
            # Get detector confidence
            confidence = context.get("confidence", 0.5)
            
            # Calculate feature-based score
            feature_score = await self._calculate_feature_score(features)
            
            # Calculate context-based score
            context_score = await self._calculate_context_score(context)
            
            # Combine scores
            base_score = (confidence * 0.4 + feature_score * 0.4 + context_score * 0.2) * 100
            
            return base_score
            
        except Exception as e:
            logger.error("Error calculating base score", error=str(e))
            return 0.0
    
    async def _calculate_feature_score(self, features: Dict[str, Any]) -> float:
        """Calculate feature-based score"""
        try:
            if not features:
                return 0.0
            
            # Calculate feature importance scores
            feature_scores = []
            
            for feature_name, feature_value in features.items():
                if isinstance(feature_value, (int, float)):
                    # Normalize numeric features
                    normalized_value = min(abs(feature_value) / 100.0, 1.0)
                    feature_scores.append(normalized_value)
                elif isinstance(feature_value, str):
                    # String features (categorical)
                    if feature_value.lower() in ["critical", "high", "urgent"]:
                        feature_scores.append(0.8)
                    elif feature_value.lower() in ["medium", "moderate"]:
                        feature_scores.append(0.5)
                    else:
                        feature_scores.append(0.2)
                else:
                    feature_scores.append(0.0)
            
            # Return average feature score
            return np.mean(feature_scores) if feature_scores else 0.0
            
        except Exception as e:
            logger.error("Error calculating feature score", error=str(e))
            return 0.0
    
    async def _calculate_context_score(self, context: Dict[str, Any]) -> float:
        """Calculate context-based score"""
        try:
            context_score = 0.0
            
            # Time-based factors
            if "timestamp" in context:
                # Recent anomalies are more critical
                timestamp = context["timestamp"]
                if isinstance(timestamp, str):
                    # Parse timestamp and calculate recency
                    context_score += 0.3
            
            # Source system factors
            source = context.get("source", "unknown")
            if source in ["critical_system", "patient_care"]:
                context_score += 0.4
            elif source in ["operational", "billing"]:
                context_score += 0.2
            
            # Entity type factors
            entity_type = context.get("entity_type", "unknown")
            if entity_type in ["patient", "encounter"]:
                context_score += 0.3
            elif entity_type in ["claim", "observation"]:
                context_score += 0.2
            
            return min(context_score, 1.0)
            
        except Exception as e:
            logger.error("Error calculating context score", error=str(e))
            return 0.0
    
    async def _calculate_context_adjustment(self, context: Dict[str, Any]) -> float:
        """Calculate context adjustment factor"""
        try:
            adjustment = 1.0
            
            # Time of day adjustment
            current_hour = datetime.utcnow().hour
            if 6 <= current_hour <= 18:  # Business hours
                adjustment *= 1.1
            else:  # Off hours
                adjustment *= 1.2
            
            # Day of week adjustment
            current_weekday = datetime.utcnow().weekday()
            if current_weekday < 5:  # Weekday
                adjustment *= 1.0
            else:  # Weekend
                adjustment *= 1.1
            
            # Seasonal adjustment (simplified)
            current_month = datetime.utcnow().month
            if current_month in [12, 1, 2]:  # Winter
                adjustment *= 1.05
            elif current_month in [6, 7, 8]:  # Summer
                adjustment *= 1.02
            
            return adjustment
            
        except Exception as e:
            logger.error("Error calculating context adjustment", error=str(e))
            return 1.0
    
    async def _apply_calibration(self, detector_name: str, anomaly_class: str, score: float) -> float:
        """Apply calibration to ARS score"""
        try:
            # Get calibration data
            calibration_data = await self._get_calibration_data(detector_name, anomaly_class)
            
            if calibration_data:
                # Apply calibration curve
                calibrated_score = self._apply_calibration_curve(score, calibration_data)
                return calibrated_score
            
            # No calibration data, return original score
            return score
            
        except Exception as e:
            logger.error("Error applying calibration", error=str(e))
            return score
    
    async def _get_calibration_data(self, detector_name: str, anomaly_class: str) -> Optional[Dict[str, Any]]:
        """Get calibration data for detector and anomaly class"""
        try:
            with self.Session() as session:
                query = text("""
                    SELECT calibration_data
                    FROM ars_calibration
                    WHERE detector_name = :detector_name AND anomaly_class = :anomaly_class
                    ORDER BY calibration_date DESC
                    LIMIT 1
                """)
                
                result = session.execute(query, {
                    "detector_name": detector_name,
                    "anomaly_class": anomaly_class
                }).fetchone()
                
                if result:
                    return result[0]
                
                return None
                
        except Exception as e:
            logger.error("Error getting calibration data", error=str(e))
            return None
    
    def _apply_calibration_curve(self, score: float, calibration_data: Dict[str, Any]) -> float:
        """Apply calibration curve to score"""
        try:
            # Simple linear calibration
            slope = calibration_data.get("slope", 1.0)
            intercept = calibration_data.get("intercept", 0.0)
            
            calibrated_score = score * slope + intercept
            
            # Ensure score is within bounds
            return max(0.0, min(100.0, calibrated_score))
            
        except Exception as e:
            logger.error("Error applying calibration curve", error=str(e))
            return score
    
    def determine_severity(self, ars_score: float) -> str:
        """Determine severity level from ARS score"""
        try:
            if ars_score >= self.severity_thresholds["critical"]:
                return "critical"
            elif ars_score >= self.severity_thresholds["high"]:
                return "high"
            elif ars_score >= self.severity_thresholds["medium"]:
                return "medium"
            else:
                return "low"
                
        except Exception as e:
            logger.error("Error determining severity", error=str(e))
            return "low"
    
    async def calculate_expected_impact(self, anomaly_class: str, ars_score: float, 
                                     context: Dict[str, Any]) -> Dict[str, Any]:
        """Calculate expected impact of anomaly"""
        try:
            # Get impact factors for anomaly class
            impact_factors = self.impact_factors.get(anomaly_class, {})
            
            # Calculate impact scores
            impact_scores = {}
            total_impact = 0.0
            
            for impact_type, weight in impact_factors.items():
                # Calculate impact score based on ARS score and context
                impact_score = self._calculate_impact_score(impact_type, ars_score, context)
                impact_scores[impact_type] = impact_score
                total_impact += impact_score * weight
            
            # Calculate overall impact level
            impact_level = self._determine_impact_level(total_impact)
            
            # Generate impact description
            impact_description = self._generate_impact_description(anomaly_class, impact_level, impact_scores)
            
            # Generate mitigation suggestions
            mitigation_suggestions = self._generate_mitigation_suggestions(anomaly_class, impact_level)
            
            expected_impact = {
                "impact_level": impact_level,
                "total_impact_score": total_impact,
                "impact_scores": impact_scores,
                "impact_description": impact_description,
                "mitigation_suggestions": mitigation_suggestions,
                "estimated_resolution_time": self._estimate_resolution_time(anomaly_class, impact_level),
                "estimated_cost_impact": self._estimate_cost_impact(anomaly_class, impact_level)
            }
            
            # Store impact analysis
            await self._store_impact_analysis(
                anomaly_id=context.get("anomaly_id", f"impact_{uuid.uuid4().hex[:8]}"),
                impact_type=anomaly_class,
                impact_score=total_impact,
                impact_description=impact_description,
                mitigation_suggestions=mitigation_suggestions
            )
            
            return expected_impact
            
        except Exception as e:
            logger.error("Error calculating expected impact", error=str(e))
            return {}
    
    def _calculate_impact_score(self, impact_type: str, ars_score: float, context: Dict[str, Any]) -> float:
        """Calculate impact score for specific impact type"""
        try:
            # Base impact score from ARS score
            base_score = ars_score / 100.0
            
            # Context adjustments
            if impact_type == "patient_harm":
                # Higher impact for patient-related anomalies
                if context.get("entity_type") in ["patient", "encounter"]:
                    base_score *= 1.2
            elif impact_type == "financial_impact":
                # Higher impact for billing-related anomalies
                if context.get("entity_type") in ["claim", "billing"]:
                    base_score *= 1.1
            elif impact_type == "operational_impact":
                # Higher impact for operational anomalies
                if context.get("source") in ["operational", "workflow"]:
                    base_score *= 1.1
            
            return min(base_score, 1.0)
            
        except Exception as e:
            logger.error("Error calculating impact score", error=str(e))
            return 0.0
    
    def _determine_impact_level(self, total_impact: float) -> str:
        """Determine impact level from total impact score"""
        try:
            if total_impact >= 0.8:
                return "severe"
            elif total_impact >= 0.6:
                return "high"
            elif total_impact >= 0.4:
                return "medium"
            elif total_impact >= 0.2:
                return "low"
            else:
                return "minimal"
                
        except Exception as e:
            logger.error("Error determining impact level", error=str(e))
            return "minimal"
    
    def _generate_impact_description(self, anomaly_class: str, impact_level: str, 
                                   impact_scores: Dict[str, float]) -> str:
        """Generate human-readable impact description"""
        try:
            descriptions = {
                "clinical_safety": {
                    "severe": "Critical patient safety risk requiring immediate intervention",
                    "high": "High patient safety risk requiring urgent attention",
                    "medium": "Moderate patient safety concern requiring monitoring",
                    "low": "Low patient safety risk requiring routine follow-up",
                    "minimal": "Minimal patient safety impact"
                },
                "patient_flow": {
                    "severe": "Severe patient flow disruption affecting capacity and experience",
                    "high": "High patient flow impact requiring operational adjustments",
                    "medium": "Moderate patient flow impact requiring monitoring",
                    "low": "Low patient flow impact with minimal disruption",
                    "minimal": "Minimal patient flow impact"
                },
                "rcm_billing": {
                    "severe": "Critical revenue cycle impact requiring immediate intervention",
                    "high": "High revenue cycle impact requiring urgent attention",
                    "medium": "Moderate revenue cycle impact requiring monitoring",
                    "low": "Low revenue cycle impact requiring routine follow-up",
                    "minimal": "Minimal revenue cycle impact"
                },
                "supply_chain": {
                    "severe": "Critical supply chain disruption affecting operations",
                    "high": "High supply chain impact requiring immediate action",
                    "medium": "Moderate supply chain impact requiring monitoring",
                    "low": "Low supply chain impact requiring routine follow-up",
                    "minimal": "Minimal supply chain impact"
                }
            }
            
            class_descriptions = descriptions.get(anomaly_class, {})
            return class_descriptions.get(impact_level, "Unknown impact level")
            
        except Exception as e:
            logger.error("Error generating impact description", error=str(e))
            return "Impact analysis unavailable"
    
    def _generate_mitigation_suggestions(self, anomaly_class: str, impact_level: str) -> List[str]:
        """Generate mitigation suggestions based on anomaly class and impact level"""
        try:
            suggestions = {
                "clinical_safety": {
                    "severe": [
                        "Immediately notify clinical team",
                        "Escalate to medical director",
                        "Implement emergency protocols",
                        "Document incident for review"
                    ],
                    "high": [
                        "Notify clinical team within 15 minutes",
                        "Review patient care protocols",
                        "Implement additional monitoring",
                        "Schedule follow-up review"
                    ],
                    "medium": [
                        "Notify clinical team within 1 hour",
                        "Review relevant protocols",
                        "Implement routine monitoring",
                        "Document for quality review"
                    ]
                },
                "patient_flow": {
                    "severe": [
                        "Activate emergency capacity protocols",
                        "Notify operations management",
                        "Implement diversion procedures",
                        "Escalate to hospital administration"
                    ],
                    "high": [
                        "Notify operations team within 30 minutes",
                        "Review capacity management protocols",
                        "Implement flow optimization measures",
                        "Monitor key performance indicators"
                    ],
                    "medium": [
                        "Notify operations team within 2 hours",
                        "Review flow management procedures",
                        "Implement routine monitoring",
                        "Document for process improvement"
                    ]
                },
                "rcm_billing": {
                    "severe": [
                        "Immediately notify billing management",
                        "Escalate to revenue cycle director",
                        "Implement emergency billing protocols",
                        "Review all related claims"
                    ],
                    "high": [
                        "Notify billing team within 1 hour",
                        "Review billing procedures",
                        "Implement additional validation",
                        "Schedule follow-up review"
                    ],
                    "medium": [
                        "Notify billing team within 4 hours",
                        "Review relevant procedures",
                        "Implement routine monitoring",
                        "Document for process improvement"
                    ]
                }
            }
            
            class_suggestions = suggestions.get(anomaly_class, {})
            return class_suggestions.get(impact_level, ["Monitor and document"])
            
        except Exception as e:
            logger.error("Error generating mitigation suggestions", error=str(e))
            return ["Monitor and document"]
    
    def _estimate_resolution_time(self, anomaly_class: str, impact_level: str) -> str:
        """Estimate resolution time for anomaly"""
        try:
            time_estimates = {
                "severe": "1-4 hours",
                "high": "4-24 hours",
                "medium": "1-3 days",
                "low": "3-7 days",
                "minimal": "1-2 weeks"
            }
            
            return time_estimates.get(impact_level, "Unknown")
            
        except Exception as e:
            logger.error("Error estimating resolution time", error=str(e))
            return "Unknown"
    
    def _estimate_cost_impact(self, anomaly_class: str, impact_level: str) -> str:
        """Estimate cost impact for anomaly"""
        try:
            cost_estimates = {
                "severe": "$10,000+",
                "high": "$1,000 - $10,000",
                "medium": "$100 - $1,000",
                "low": "$10 - $100",
                "minimal": "< $10"
            }
            
            return cost_estimates.get(impact_level, "Unknown")
            
        except Exception as e:
            logger.error("Error estimating cost impact", error=str(e))
            return "Unknown"
    
    async def _store_ars_score(self, anomaly_id: str, detector_name: str, anomaly_class: str,
                             raw_score: float, calibrated_score: float, context: Dict[str, Any]):
        """Store ARS score in database"""
        try:
            severity = self.determine_severity(calibrated_score)
            expected_impact = await self.calculate_expected_impact(anomaly_class, calibrated_score, context)
            
            with self.Session() as session:
                insert_query = text("""
                    INSERT INTO ars_scores (
                        anomaly_id, detector_name, anomaly_class, raw_score, calibrated_score,
                        severity, expected_impact, scoring_context
                    ) VALUES (
                        :anomaly_id, :detector_name, :anomaly_class, :raw_score, :calibrated_score,
                        :severity, :expected_impact, :scoring_context
                    )
                """)
                
                session.execute(insert_query, {
                    "anomaly_id": anomaly_id,
                    "detector_name": detector_name,
                    "anomaly_class": anomaly_class,
                    "raw_score": raw_score,
                    "calibrated_score": calibrated_score,
                    "severity": severity,
                    "expected_impact": expected_impact,
                    "scoring_context": context
                })
                
                session.commit()
                
        except Exception as e:
            logger.error("Error storing ARS score", error=str(e))
    
    async def _store_impact_analysis(self, anomaly_id: str, impact_type: str, impact_score: float,
                                   impact_description: str, mitigation_suggestions: List[str]):
        """Store impact analysis in database"""
        try:
            with self.Session() as session:
                insert_query = text("""
                    INSERT INTO impact_analysis (
                        anomaly_id, impact_type, impact_score, impact_description, mitigation_suggestions
                    ) VALUES (
                        :anomaly_id, :impact_type, :impact_score, :impact_description, :mitigation_suggestions
                    )
                """)
                
                session.execute(insert_query, {
                    "anomaly_id": anomaly_id,
                    "impact_type": impact_type,
                    "impact_score": impact_score,
                    "impact_description": impact_description,
                    "mitigation_suggestions": mitigation_suggestions
                })
                
                session.commit()
                
        except Exception as e:
            logger.error("Error storing impact analysis", error=str(e))
    
    async def get_metrics(self) -> Dict[str, Any]:
        """Get ARS scoring metrics"""
        try:
            with self.Session() as session:
                # Get ARS score statistics
                ars_query = text("""
                    SELECT 
                        COUNT(*) as total_scores,
                        AVG(calibrated_score) as avg_score,
                        MIN(calibrated_score) as min_score,
                        MAX(calibrated_score) as max_score,
                        COUNT(CASE WHEN severity = 'critical' THEN 1 END) as critical_count,
                        COUNT(CASE WHEN severity = 'high' THEN 1 END) as high_count,
                        COUNT(CASE WHEN severity = 'medium' THEN 1 END) as medium_count,
                        COUNT(CASE WHEN severity = 'low' THEN 1 END) as low_count
                    FROM ars_scores
                """)
                
                ars_stats = session.execute(ars_query).fetchone()
                
                # Get impact analysis statistics
                impact_query = text("""
                    SELECT 
                        COUNT(*) as total_analyses,
                        AVG(impact_score) as avg_impact_score,
                        COUNT(CASE WHEN impact_score >= 0.8 THEN 1 END) as severe_impact_count,
                        COUNT(CASE WHEN impact_score >= 0.6 THEN 1 END) as high_impact_count
                    FROM impact_analysis
                """)
                
                impact_stats = session.execute(impact_query).fetchone()
                
                return {
                    "ars_scores": {
                        "total": ars_stats[0] if ars_stats[0] else 0,
                        "avg_score": float(ars_stats[1]) if ars_stats[1] else 0.0,
                        "min_score": float(ars_stats[2]) if ars_stats[2] else 0.0,
                        "max_score": float(ars_stats[3]) if ars_stats[3] else 0.0,
                        "by_severity": {
                            "critical": ars_stats[4] if ars_stats[4] else 0,
                            "high": ars_stats[5] if ars_stats[5] else 0,
                            "medium": ars_stats[6] if ars_stats[6] else 0,
                            "low": ars_stats[7] if ars_stats[7] else 0
                        }
                    },
                    "impact_analysis": {
                        "total": impact_stats[0] if impact_stats[0] else 0,
                        "avg_impact_score": float(impact_stats[1]) if impact_stats[1] else 0.0,
                        "severe_impact": impact_stats[2] if impact_stats[2] else 0,
                        "high_impact": impact_stats[3] if impact_stats[3] else 0
                    }
                }
                
        except Exception as e:
            logger.error("Error getting metrics", error=str(e))
            return {}
    
    async def close(self):
        """Close the ARS scoring service"""
        if self.engine:
            self.engine.dispose()
        if self.redis_client:
            self.redis_client.close()
        logger.info("ARS scoring service closed")
