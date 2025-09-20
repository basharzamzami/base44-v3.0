"""
Configuration settings for Anomaly Detection Service
"""

import os
from typing import Optional, List
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    """Application settings"""
    
    # Service configuration
    service_name: str = "anomaly-detection"
    service_version: str = "1.0.0"
    debug: bool = False
    
    # Database configuration
    database_url: str = "postgresql://user:password@localhost:5432/healthcare"
    
    # Redis configuration
    redis_url: str = "redis://localhost:6379"
    
    # Kafka configuration
    kafka_bootstrap_servers: str = "localhost:9092"
    kafka_security_protocol: str = "PLAINTEXT"
    kafka_sasl_mechanism: Optional[str] = None
    kafka_sasl_username: Optional[str] = None
    kafka_sasl_password: Optional[str] = None
    
    # Detector configuration
    max_detectors: int = 100
    detector_timeout: int = 300  # 5 minutes
    detection_batch_size: int = 1000
    
    # ARS scoring configuration
    ars_calibration_enabled: bool = True
    ars_calibration_interval: int = 24  # hours
    ars_score_threshold: float = 50.0
    
    # Explainability configuration
    explainability_enabled: bool = True
    shap_explainer_timeout: int = 60  # seconds
    max_explanation_features: int = 10
    
    # Auto-remediation configuration
    auto_remediation_enabled: bool = True
    remediation_timeout: int = 600  # 10 minutes
    max_remediation_actions: int = 10
    
    # ML model configuration
    model_cache_size: int = 100
    model_retrain_interval: int = 168  # hours (1 week)
    model_validation_split: float = 0.2
    
    # Logging configuration
    log_level: str = "INFO"
    log_format: str = "json"
    
    class Config:
        env_file = ".env"
        case_sensitive = False
