"""
Configuration settings for Ingest Service
"""

import os
from typing import List, Optional
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    """Application settings"""
    
    # Service configuration
    service_name: str = "ingest-service"
    service_version: str = "1.0.0"
    debug: bool = False
    
    # Kafka configuration
    kafka_bootstrap_servers: str = "localhost:9092"
    kafka_security_protocol: str = "PLAINTEXT"
    kafka_sasl_mechanism: Optional[str] = None
    kafka_sasl_username: Optional[str] = None
    kafka_sasl_password: Optional[str] = None
    
    # FHIR configuration
    fhir_epic_url: str = "https://fhir.epic.com/interconnect-fhir-oauth/api/FHIR/R4"
    fhir_cerner_url: str = "https://fhir.cerner.com/millennium/r4"
    fhir_client_id: str = ""
    fhir_client_secret: str = ""
    
    # HL7 MLLP configuration
    hl7_mllp_port: int = 2575
    hl7_mllp_host: str = "0.0.0.0"
    
    # SFTP configuration
    sftp_host: str = "sftp.example.com"
    sftp_port: int = 22
    sftp_username: str = ""
    sftp_password: str = ""
    sftp_private_key_path: Optional[str] = None
    
    # MQTT configuration
    mqtt_broker: str = "localhost"
    mqtt_port: int = 1883
    mqtt_username: Optional[str] = None
    mqtt_password: Optional[str] = None
    mqtt_keepalive: int = 60
    
    # Database configuration
    database_url: str = "postgresql://user:password@localhost:5432/healthcare"
    
    # Redis configuration
    redis_url: str = "redis://localhost:6379"
    
    # Logging configuration
    log_level: str = "INFO"
    log_format: str = "json"
    
    # Retry configuration
    max_retries: int = 3
    retry_delay: float = 1.0
    retry_backoff: float = 2.0
    
    # Batch configuration
    batch_size: int = 1000
    batch_timeout: float = 30.0
    
    # Topic naming
    topic_prefix: str = "ingest.raw"
    
    class Config:
        env_file = ".env"
        case_sensitive = False
