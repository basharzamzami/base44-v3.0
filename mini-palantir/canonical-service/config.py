"""
Configuration settings for Canonical Service
"""

import os
from typing import Optional
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    """Application settings"""
    
    # Service configuration
    service_name: str = "canonical-service"
    service_version: str = "1.0.0"
    debug: bool = False
    
    # Database configuration
    database_url: str = "postgresql://user:password@localhost:5432/healthcare"
    
    # Neo4j configuration
    neo4j_uri: str = "bolt://localhost:7687"
    neo4j_username: str = "neo4j"
    neo4j_password: str = "password"
    
    # Kafka configuration
    kafka_bootstrap_servers: str = "localhost:9092"
    kafka_security_protocol: str = "PLAINTEXT"
    kafka_sasl_mechanism: Optional[str] = None
    kafka_sasl_username: Optional[str] = None
    kafka_sasl_password: Optional[str] = None
    
    # Entity resolution configuration
    auto_merge_threshold: float = 0.98
    manual_review_threshold: float = 0.85
    max_candidates: int = 10
    
    # Logging configuration
    log_level: str = "INFO"
    log_format: str = "json"
    
    class Config:
        env_file = ".env"
        case_sensitive = False
