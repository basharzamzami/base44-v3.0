"""
Configuration settings for Feature Store Service
"""

import os
from typing import Optional
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    """Application settings"""
    
    # Service configuration
    service_name: str = "feature-store"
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
    
    # Feature computation configuration
    max_computation_time: int = 300  # seconds
    max_concurrent_computations: int = 20
    computation_timeout: int = 30  # seconds
    
    # Cache configuration
    cache_ttl: int = 3600  # seconds
    max_cache_size: int = 1000000  # keys
    
    # Streaming configuration
    feature_stream_topics: List[str] = ["feature.*.*"]
    stream_batch_size: int = 1000
    
    # Logging configuration
    log_level: str = "INFO"
    log_format: str = "json"
    
    class Config:
        env_file = ".env"
        case_sensitive = False
