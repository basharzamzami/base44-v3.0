"""
Canonical Service - Entity Resolution & Graph Database
Handles canonical store + graph DB + provenance
"""

import asyncio
import logging
import uuid
from contextlib import asynccontextmanager
from datetime import datetime
from typing import Dict, Any, List, Optional
import structlog
from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import uvicorn

from entity_resolver import EntityResolver
from graph_sync import GraphSync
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
entity_resolver = None
graph_sync = None
kafka_consumer = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager"""
    global entity_resolver, graph_sync, kafka_consumer
    
    # Startup
    logger.info("Starting Canonical Service")
    
    # Initialize services
    entity_resolver = EntityResolver(settings.database_url)
    graph_sync = GraphSync(settings.neo4j_uri, settings.neo4j_username, settings.neo4j_password)
    
    # Initialize Kafka consumer
    kafka_consumer = KafkaConsumerManager(
        settings.kafka_bootstrap_servers,
        ["ingest.raw.fhir.epic", "ingest.raw.hl7.mllp", "ingest.raw.sftp.claims"],
        process_message
    )
    
    await entity_resolver.initialize()
    await graph_sync.initialize()
    await kafka_consumer.start()
    
    logger.info("Canonical Service started successfully")
    
    yield
    
    # Shutdown
    logger.info("Shutting down Canonical Service")
    await kafka_consumer.stop()
    await graph_sync.close()
    await entity_resolver.close()
    logger.info("Canonical Service shutdown complete")

app = FastAPI(
    title="Canonical Service",
    description="Entity resolution and graph database service",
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
class EntityRequest(BaseModel):
    entity_type: str
    source_data: Dict[str, Any]
    source_system: str
    source_id: str

class EntityResponse(BaseModel):
    canonical_id: str
    match_score: float
    is_new: bool
    merged_entities: List[str] = Field(default_factory=list)

class ResolveRequest(BaseModel):
    entity_type: str
    search_criteria: Dict[str, Any]
    threshold: float = 0.85

class ResolveResponse(BaseModel):
    candidates: List[Dict[str, Any]]
    best_match: Optional[Dict[str, Any]] = None

class MergeRequest(BaseModel):
    canonical_id: str
    source_entity_id: str
    merge_reason: str
    user_id: str

async def process_message(message: Dict[str, Any]):
    """Process incoming message from Kafka"""
    try:
        message_type = message.get("metadata", {}).get("source")
        
        if message_type == "fhir":
            await process_fhir_message(message)
        elif message_type == "hl7_mllp":
            await process_hl7_message(message)
        elif message_type == "sftp":
            await process_sftp_message(message)
        else:
            logger.warning("Unknown message type", message_type=message_type)
            
    except Exception as e:
        logger.error("Error processing message", error=str(e))

async def process_fhir_message(message: Dict[str, Any]):
    """Process FHIR message"""
    try:
        resource = message.get("resource", {})
        resource_type = message.get("resource_type")
        
        if resource_type == "Patient":
            await process_patient_resource(resource, message.get("metadata", {}))
        elif resource_type == "Encounter":
            await process_encounter_resource(resource, message.get("metadata", {}))
        elif resource_type == "Observation":
            await process_observation_resource(resource, message.get("metadata", {}))
            
    except Exception as e:
        logger.error("Error processing FHIR message", error=str(e))

async def process_patient_resource(resource: Dict[str, Any], metadata: Dict[str, Any]):
    """Process FHIR Patient resource"""
    try:
        # Extract patient data
        patient_data = {
            "source_id": resource.get("id"),
            "source_system": "fhir_epic",
            "name": extract_patient_name(resource),
            "dob": extract_dob(resource),
            "gender": extract_gender(resource),
            "identifiers": extract_identifiers(resource),
            "addresses": extract_addresses(resource),
            "raw_data": resource,
            "metadata": metadata
        }
        
        # Resolve entity
        canonical_entity = await entity_resolver.resolve_entity(
            entity_type="patient",
            source_data=patient_data,
            source_system="fhir_epic",
            source_id=resource.get("id")
        )
        
        # Sync to graph
        await graph_sync.sync_entity("patient", canonical_entity)
        
        logger.info("Processed FHIR patient", patient_id=resource.get("id"))
        
    except Exception as e:
        logger.error("Error processing FHIR patient", error=str(e))

async def process_encounter_resource(resource: Dict[str, Any], metadata: Dict[str, Any]):
    """Process FHIR Encounter resource"""
    try:
        # Extract encounter data
        encounter_data = {
            "source_id": resource.get("id"),
            "source_system": "fhir_epic",
            "patient_id": extract_patient_reference(resource),
            "encounter_type": extract_encounter_type(resource),
            "start_date": extract_start_date(resource),
            "end_date": extract_end_date(resource),
            "status": resource.get("status"),
            "raw_data": resource,
            "metadata": metadata
        }
        
        # Resolve entity
        canonical_entity = await entity_resolver.resolve_entity(
            entity_type="encounter",
            source_data=encounter_data,
            source_system="fhir_epic",
            source_id=resource.get("id")
        )
        
        # Sync to graph
        await graph_sync.sync_entity("encounter", canonical_entity)
        
        logger.info("Processed FHIR encounter", encounter_id=resource.get("id"))
        
    except Exception as e:
        logger.error("Error processing FHIR encounter", error=str(e))

async def process_observation_resource(resource: Dict[str, Any], metadata: Dict[str, Any]):
    """Process FHIR Observation resource"""
    try:
        # Extract observation data
        observation_data = {
            "source_id": resource.get("id"),
            "source_system": "fhir_epic",
            "patient_id": extract_patient_reference(resource),
            "encounter_id": extract_encounter_reference(resource),
            "observation_code": extract_observation_code(resource),
            "value": extract_observation_value(resource),
            "unit": extract_observation_unit(resource),
            "effective_date": extract_effective_date(resource),
            "raw_data": resource,
            "metadata": metadata
        }
        
        # Resolve entity
        canonical_entity = await entity_resolver.resolve_entity(
            entity_type="observation",
            source_data=observation_data,
            source_system="fhir_epic",
            source_id=resource.get("id")
        )
        
        # Sync to graph
        await graph_sync.sync_entity("observation", canonical_entity)
        
        logger.info("Processed FHIR observation", observation_id=resource.get("id"))
        
    except Exception as e:
        logger.error("Error processing FHIR observation", error=str(e))

async def process_hl7_message(message: Dict[str, Any]):
    """Process HL7 message"""
    try:
        parsed_message = message.get("parsed_message", {})
        message_type = parsed_message.get("message_type")
        
        if message_type and "ADT" in message_type:
            await process_adt_message(parsed_message, message.get("metadata", {}))
        elif message_type and "ORU" in message_type:
            await process_oru_message(parsed_message, message.get("metadata", {}))
            
    except Exception as e:
        logger.error("Error processing HL7 message", error=str(e))

async def process_adt_message(parsed_message: Dict[str, Any], metadata: Dict[str, Any]):
    """Process ADT (Admit, Discharge, Transfer) message"""
    try:
        # Extract patient data from PID segment
        pid_segment = next((s for s in parsed_message.get("segments", []) if s["type"] == "PID"), None)
        if not pid_segment:
            return
        
        patient_data = {
            "source_id": pid_segment.get("patient_id"),
            "source_system": "hl7_mllp",
            "name": pid_segment.get("patient_name"),
            "dob": pid_segment.get("date_of_birth"),
            "gender": pid_segment.get("gender"),
            "raw_data": parsed_message,
            "metadata": metadata
        }
        
        # Resolve entity
        canonical_entity = await entity_resolver.resolve_entity(
            entity_type="patient",
            source_data=patient_data,
            source_system="hl7_mllp",
            source_id=pid_segment.get("patient_id")
        )
        
        # Sync to graph
        await graph_sync.sync_entity("patient", canonical_entity)
        
        logger.info("Processed HL7 ADT message", patient_id=pid_segment.get("patient_id"))
        
    except Exception as e:
        logger.error("Error processing HL7 ADT message", error=str(e))

async def process_oru_message(parsed_message: Dict[str, Any], metadata: Dict[str, Any]):
    """Process ORU (Observation Result) message"""
    try:
        # Extract observation data from OBX segments
        obx_segments = [s for s in parsed_message.get("segments", []) if s["type"] == "OBX"]
        
        for obx in obx_segments:
            observation_data = {
                "source_id": f"{parsed_message.get('message_control_id')}_{obx.get('observation_id')}",
                "source_system": "hl7_mllp",
                "observation_code": obx.get("observation_id"),
                "value": obx.get("observation_value"),
                "unit": obx.get("units"),
                "effective_date": obx.get("observation_date"),
                "raw_data": parsed_message,
                "metadata": metadata
            }
            
            # Resolve entity
            canonical_entity = await entity_resolver.resolve_entity(
                entity_type="observation",
                source_data=observation_data,
                source_system="hl7_mllp",
                source_id=observation_data["source_id"]
            )
            
            # Sync to graph
            await graph_sync.sync_entity("observation", canonical_entity)
        
        logger.info("Processed HL7 ORU message", observation_count=len(obx_segments))
        
    except Exception as e:
        logger.error("Error processing HL7 ORU message", error=str(e))

async def process_sftp_message(message: Dict[str, Any]):
    """Process SFTP message"""
    try:
        file_type = message.get("file_type")
        
        if file_type == "edi_835":
            await process_edi_835_message(message)
        elif file_type == "edi_837":
            await process_edi_837_message(message)
        elif file_type == "lab_results":
            await process_lab_results_message(message)
            
    except Exception as e:
        logger.error("Error processing SFTP message", error=str(e))

async def process_edi_835_message(message: Dict[str, Any]):
    """Process EDI 835 (Payment/Advice) message"""
    try:
        # Extract claim data from EDI 835
        parsed_content = message.get("parsed_content", {})
        segments = parsed_content.get("segments", [])
        
        for segment in segments:
            if segment[0].startswith("CLP"):  # Claim Payment Information
                claim_data = {
                    "source_id": f"edi_835_{segment[1]}",
                    "source_system": "sftp_claims",
                    "claim_id": segment[1],
                    "patient_id": segment[2],
                    "claim_amount": segment[3],
                    "payment_amount": segment[4],
                    "raw_data": message,
                    "metadata": message.get("metadata", {})
                }
                
                # Resolve entity
                canonical_entity = await entity_resolver.resolve_entity(
                    entity_type="claim",
                    source_data=claim_data,
                    source_system="sftp_claims",
                    source_id=claim_data["source_id"]
                )
                
                # Sync to graph
                await graph_sync.sync_entity("claim", canonical_entity)
        
        logger.info("Processed EDI 835 message", segment_count=len(segments))
        
    except Exception as e:
        logger.error("Error processing EDI 835 message", error=str(e))

async def process_edi_837_message(message: Dict[str, Any]):
    """Process EDI 837 (Healthcare Claim) message"""
    try:
        # Extract claim data from EDI 837
        parsed_content = message.get("parsed_content", {})
        segments = parsed_content.get("segments", [])
        
        for segment in segments:
            if segment[0].startswith("CLM"):  # Claim Information
                claim_data = {
                    "source_id": f"edi_837_{segment[1]}",
                    "source_system": "sftp_claims",
                    "claim_id": segment[1],
                    "claim_amount": segment[2],
                    "raw_data": message,
                    "metadata": message.get("metadata", {})
                }
                
                # Resolve entity
                canonical_entity = await entity_resolver.resolve_entity(
                    entity_type="claim",
                    source_data=claim_data,
                    source_system="sftp_claims",
                    source_id=claim_data["source_id"]
                )
                
                # Sync to graph
                await graph_sync.sync_entity("claim", canonical_entity)
        
        logger.info("Processed EDI 837 message", segment_count=len(segments))
        
    except Exception as e:
        logger.error("Error processing EDI 837 message", error=str(e))

async def process_lab_results_message(message: Dict[str, Any]):
    """Process lab results message"""
    try:
        parsed_content = message.get("parsed_content", {})
        results = parsed_content.get("results", [])
        
        for result in results:
            lab_data = {
                "source_id": f"lab_{result.get('patient_id')}_{result.get('test_name')}",
                "source_system": "sftp_lab",
                "patient_id": result.get("patient_id"),
                "test_name": result.get("test_name"),
                "result_value": result.get("result_value"),
                "reference_range": result.get("reference_range"),
                "timestamp": result.get("timestamp"),
                "raw_data": message,
                "metadata": message.get("metadata", {})
            }
            
            # Resolve entity
            canonical_entity = await entity_resolver.resolve_entity(
                entity_type="lab_result",
                source_data=lab_data,
                source_system="sftp_lab",
                source_id=lab_data["source_id"]
            )
            
            # Sync to graph
            await graph_sync.sync_entity("lab_result", canonical_entity)
        
        logger.info("Processed lab results message", result_count=len(results))
        
    except Exception as e:
        logger.error("Error processing lab results message", error=str(e))

# Helper functions for data extraction
def extract_patient_name(resource: Dict[str, Any]) -> Optional[str]:
    """Extract patient name from FHIR resource"""
    names = resource.get("name", [])
    if names and len(names) > 0:
        name = names[0]
        given = " ".join(name.get("given", []))
        family = name.get("family", "")
        return f"{given} {family}".strip()
    return None

def extract_dob(resource: Dict[str, Any]) -> Optional[str]:
    """Extract date of birth from FHIR resource"""
    return resource.get("birthDate")

def extract_gender(resource: Dict[str, Any]) -> Optional[str]:
    """Extract gender from FHIR resource"""
    return resource.get("gender")

def extract_identifiers(resource: Dict[str, Any]) -> List[Dict[str, str]]:
    """Extract identifiers from FHIR resource"""
    identifiers = []
    for identifier in resource.get("identifier", []):
        identifiers.append({
            "system": identifier.get("system", ""),
            "value": identifier.get("value", "")
        })
    return identifiers

def extract_addresses(resource: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Extract addresses from FHIR resource"""
    addresses = []
    for address in resource.get("address", []):
        addresses.append({
            "line": address.get("line", []),
            "city": address.get("city"),
            "state": address.get("state"),
            "postal_code": address.get("postalCode"),
            "country": address.get("country")
        })
    return addresses

def extract_patient_reference(resource: Dict[str, Any]) -> Optional[str]:
    """Extract patient reference from FHIR resource"""
    subject = resource.get("subject", {})
    if isinstance(subject, dict):
        return subject.get("reference", "").replace("Patient/", "")
    return None

def extract_encounter_type(resource: Dict[str, Any]) -> Optional[str]:
    """Extract encounter type from FHIR resource"""
    type_coding = resource.get("type", [])
    if type_coding and len(type_coding) > 0:
        return type_coding[0].get("coding", [{}])[0].get("code")
    return None

def extract_start_date(resource: Dict[str, Any]) -> Optional[str]:
    """Extract start date from FHIR resource"""
    period = resource.get("period", {})
    return period.get("start")

def extract_end_date(resource: Dict[str, Any]) -> Optional[str]:
    """Extract end date from FHIR resource"""
    period = resource.get("period", {})
    return period.get("end")

def extract_observation_code(resource: Dict[str, Any]) -> Optional[str]:
    """Extract observation code from FHIR resource"""
    coding = resource.get("code", {}).get("coding", [])
    if coding and len(coding) > 0:
        return coding[0].get("code")
    return None

def extract_observation_value(resource: Dict[str, Any]) -> Optional[Any]:
    """Extract observation value from FHIR resource"""
    value_quantity = resource.get("valueQuantity", {})
    if value_quantity:
        return value_quantity.get("value")
    
    value_string = resource.get("valueString")
    if value_string:
        return value_string
    
    return None

def extract_observation_unit(resource: Dict[str, Any]) -> Optional[str]:
    """Extract observation unit from FHIR resource"""
    value_quantity = resource.get("valueQuantity", {})
    return value_quantity.get("unit")

def extract_effective_date(resource: Dict[str, Any]) -> Optional[str]:
    """Extract effective date from FHIR resource"""
    return resource.get("effectiveDateTime")

def extract_encounter_reference(resource: Dict[str, Any]) -> Optional[str]:
    """Extract encounter reference from FHIR resource"""
    encounter = resource.get("encounter", {})
    if isinstance(encounter, dict):
        return encounter.get("reference", "").replace("Encounter/", "")
    return None

# API Endpoints
@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "canonical-service",
        "version": "1.0.0"
    }

@app.post("/resolve", response_model=ResolveResponse)
async def resolve_entity(request: ResolveRequest):
    """Resolve entity candidates"""
    try:
        candidates = await entity_resolver.find_candidates(
            entity_type=request.entity_type,
            search_criteria=request.search_criteria,
            threshold=request.threshold
        )
        
        best_match = None
        if candidates and candidates[0]["score"] >= request.threshold:
            best_match = candidates[0]
        
        return ResolveResponse(
            candidates=candidates,
            best_match=best_match
        )
        
    except Exception as e:
        logger.error("Error resolving entity", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/entities", response_model=EntityResponse)
async def create_entity(request: EntityRequest):
    """Create or resolve entity"""
    try:
        result = await entity_resolver.resolve_entity(
            entity_type=request.entity_type,
            source_data=request.source_data,
            source_system=request.source_system,
            source_id=request.source_id
        )
        
        return EntityResponse(
            canonical_id=result["canonical_id"],
            match_score=result["match_score"],
            is_new=result["is_new"],
            merged_entities=result.get("merged_entities", [])
        )
        
    except Exception as e:
        logger.error("Error creating entity", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/entities/{canonical_id}/merge")
async def merge_entities(canonical_id: str, request: MergeRequest):
    """Merge entities"""
    try:
        result = await entity_resolver.merge_entities(
            canonical_id=canonical_id,
            source_entity_id=request.source_entity_id,
            merge_reason=request.merge_reason,
            user_id=request.user_id
        )
        
        return {"message": "Entities merged successfully", "result": result}
        
    except Exception as e:
        logger.error("Error merging entities", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/entities/{canonical_id}/provenance")
async def get_entity_provenance(canonical_id: str):
    """Get entity provenance"""
    try:
        provenance = await entity_resolver.get_entity_provenance(canonical_id)
        return {"canonical_id": canonical_id, "provenance": provenance}
        
    except Exception as e:
        logger.error("Error getting entity provenance", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/graph/entities/{entity_type}")
async def get_graph_entities(entity_type: str, limit: int = 100):
    """Get entities from graph database"""
    try:
        entities = await graph_sync.get_entities(entity_type, limit)
        return {"entity_type": entity_type, "entities": entities}
        
    except Exception as e:
        logger.error("Error getting graph entities", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/graph/relationships/{entity_id}")
async def get_entity_relationships(entity_id: str, depth: int = 2):
    """Get entity relationships from graph database"""
    try:
        relationships = await graph_sync.get_entity_relationships(entity_id, depth)
        return {"entity_id": entity_id, "relationships": relationships}
        
    except Exception as e:
        logger.error("Error getting entity relationships", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8002,
        reload=True,
        log_level="info"
    )
