"""
Graph Sync - Neo4j graph database synchronization
Handles entity relationships and graph operations
"""

import asyncio
import logging
from datetime import datetime
from typing import Dict, Any, List, Optional
import structlog
from neo4j import AsyncGraphDatabase

logger = structlog.get_logger()

class GraphSync:
    """Neo4j graph database synchronization service"""
    
    def __init__(self, neo4j_uri: str, username: str, password: str):
        self.neo4j_uri = neo4j_uri
        self.username = username
        self.password = password
        self.driver = None
        
    async def initialize(self):
        """Initialize Neo4j connection"""
        try:
            self.driver = AsyncGraphDatabase.driver(
                self.neo4j_uri,
                auth=(self.username, self.password)
            )
            
            # Test connection
            await self.driver.verify_connectivity()
            
            # Create indexes and constraints
            await self._create_indexes()
            
            logger.info("Graph sync initialized", uri=self.neo4j_uri)
            
        except Exception as e:
            logger.error("Failed to initialize graph sync", error=str(e))
            raise
    
    async def _create_indexes(self):
        """Create Neo4j indexes and constraints"""
        try:
            async with self.driver.session() as session:
                # Create constraints
                constraints = [
                    "CREATE CONSTRAINT canonical_id_unique IF NOT EXISTS FOR (e:Entity) REQUIRE e.canonical_id IS UNIQUE",
                    "CREATE CONSTRAINT source_id_unique IF NOT EXISTS FOR (s:Source) REQUIRE s.source_id IS UNIQUE"
                ]
                
                for constraint in constraints:
                    try:
                        await session.run(constraint)
                    except Exception as e:
                        logger.warning("Constraint creation failed", constraint=constraint, error=str(e))
                
                # Create indexes
                indexes = [
                    "CREATE INDEX entity_type_index IF NOT EXISTS FOR (e:Entity) ON (e.entity_type)",
                    "CREATE INDEX source_system_index IF NOT EXISTS FOR (s:Source) ON (s.source_system)"
                ]
                
                for index in indexes:
                    try:
                        await session.run(index)
                    except Exception as e:
                        logger.warning("Index creation failed", index=index, error=str(e))
            
            logger.info("Graph indexes and constraints created")
            
        except Exception as e:
            logger.error("Error creating indexes", error=str(e))
    
    async def sync_entity(self, entity_type: str, canonical_entity: Dict[str, Any]):
        """Sync canonical entity to graph database"""
        try:
            async with self.driver.session() as session:
                canonical_id = canonical_entity["canonical_id"]
                canonical_data = canonical_entity["canonical_data"]
                
                # Create or update entity node
                entity_query = """
                MERGE (e:Entity {canonical_id: $canonical_id})
                SET e.entity_type = $entity_type,
                    e.canonical_data = $canonical_data,
                    e.updated_at = datetime()
                ON CREATE SET e.created_at = datetime()
                """
                
                await session.run(entity_query, {
                    "canonical_id": canonical_id,
                    "entity_type": entity_type,
                    "canonical_data": canonical_data
                })
                
                # Create source nodes and relationships
                if "source_entities" in canonical_entity:
                    for source in canonical_entity["source_entities"]:
                        source_query = """
                        MERGE (s:Source {source_id: $source_id})
                        SET s.source_system = $source_system,
                            s.source_data = $source_data,
                            s.match_score = $match_score,
                            s.updated_at = datetime()
                        ON CREATE SET s.created_at = datetime()
                        
                        MERGE (e:Entity {canonical_id: $canonical_id})
                        MERGE (s)-[:BELONGS_TO]->(e)
                        """
                        
                        await session.run(source_query, {
                            "source_id": source["source_id"],
                            "source_system": source["source_system"],
                            "source_data": source["source_data"],
                            "match_score": source.get("match_score", 1.0),
                            "canonical_id": canonical_id
                        })
                
                # Create relationships based on entity type
                await self._create_entity_relationships(session, entity_type, canonical_entity)
                
            logger.debug("Synced entity to graph", canonical_id=canonical_id, entity_type=entity_type)
            
        except Exception as e:
            logger.error("Error syncing entity to graph", error=str(e))
    
    async def _create_entity_relationships(self, session, entity_type: str, canonical_entity: Dict[str, Any]):
        """Create relationships based on entity type"""
        try:
            canonical_id = canonical_entity["canonical_id"]
            canonical_data = canonical_entity["canonical_data"]
            
            if entity_type == "patient":
                # Patient relationships
                await self._create_patient_relationships(session, canonical_id, canonical_data)
            elif entity_type == "encounter":
                # Encounter relationships
                await self._create_encounter_relationships(session, canonical_id, canonical_data)
            elif entity_type == "observation":
                # Observation relationships
                await self._create_observation_relationships(session, canonical_id, canonical_data)
            elif entity_type == "claim":
                # Claim relationships
                await self._create_claim_relationships(session, canonical_id, canonical_data)
                
        except Exception as e:
            logger.error("Error creating entity relationships", error=str(e))
    
    async def _create_patient_relationships(self, session, canonical_id: str, canonical_data: Dict[str, Any]):
        """Create patient-specific relationships"""
        try:
            # Patient -> Encounters
            if "encounters" in canonical_data:
                for encounter_id in canonical_data["encounters"]:
                    encounter_query = """
                    MATCH (p:Entity {canonical_id: $patient_id})
                    MATCH (e:Entity {canonical_id: $encounter_id})
                    MERGE (p)-[:HAS_ENCOUNTER]->(e)
                    """
                    await session.run(encounter_query, {
                        "patient_id": canonical_id,
                        "encounter_id": encounter_id
                    })
            
            # Patient -> Observations
            if "observations" in canonical_data:
                for observation_id in canonical_data["observations"]:
                    observation_query = """
                    MATCH (p:Entity {canonical_id: $patient_id})
                    MATCH (o:Entity {canonical_id: $observation_id})
                    MERGE (p)-[:HAS_OBSERVATION]->(o)
                    """
                    await session.run(observation_query, {
                        "patient_id": canonical_id,
                        "observation_id": observation_id
                    })
            
            # Patient -> Claims
            if "claims" in canonical_data:
                for claim_id in canonical_data["claims"]:
                    claim_query = """
                    MATCH (p:Entity {canonical_id: $patient_id})
                    MATCH (c:Entity {canonical_id: $claim_id})
                    MERGE (p)-[:HAS_CLAIM]->(c)
                    """
                    await session.run(claim_query, {
                        "patient_id": canonical_id,
                        "claim_id": claim_id
                    })
                    
        except Exception as e:
            logger.error("Error creating patient relationships", error=str(e))
    
    async def _create_encounter_relationships(self, session, canonical_id: str, canonical_data: Dict[str, Any]):
        """Create encounter-specific relationships"""
        try:
            # Encounter -> Patient
            if "patient_id" in canonical_data:
                patient_query = """
                MATCH (e:Entity {canonical_id: $encounter_id})
                MATCH (p:Entity {canonical_id: $patient_id})
                MERGE (e)-[:BELONGS_TO_PATIENT]->(p)
                """
                await session.run(patient_query, {
                    "encounter_id": canonical_id,
                    "patient_id": canonical_data["patient_id"]
                })
            
            # Encounter -> Observations
            if "observations" in canonical_data:
                for observation_id in canonical_data["observations"]:
                    observation_query = """
                    MATCH (e:Entity {canonical_id: $encounter_id})
                    MATCH (o:Entity {canonical_id: $observation_id})
                    MERGE (e)-[:HAS_OBSERVATION]->(o)
                    """
                    await session.run(observation_query, {
                        "encounter_id": canonical_id,
                        "observation_id": observation_id
                    })
                    
        except Exception as e:
            logger.error("Error creating encounter relationships", error=str(e))
    
    async def _create_observation_relationships(self, session, canonical_id: str, canonical_data: Dict[str, Any]):
        """Create observation-specific relationships"""
        try:
            # Observation -> Patient
            if "patient_id" in canonical_data:
                patient_query = """
                MATCH (o:Entity {canonical_id: $observation_id})
                MATCH (p:Entity {canonical_id: $patient_id})
                MERGE (o)-[:BELONGS_TO_PATIENT]->(p)
                """
                await session.run(patient_query, {
                    "observation_id": canonical_id,
                    "patient_id": canonical_data["patient_id"]
                })
            
            # Observation -> Encounter
            if "encounter_id" in canonical_data:
                encounter_query = """
                MATCH (o:Entity {canonical_id: $observation_id})
                MATCH (e:Entity {canonical_id: $encounter_id})
                MERGE (o)-[:BELONGS_TO_ENCOUNTER]->(e)
                """
                await session.run(encounter_query, {
                    "observation_id": canonical_id,
                    "encounter_id": canonical_data["encounter_id"]
                })
                
        except Exception as e:
            logger.error("Error creating observation relationships", error=str(e))
    
    async def _create_claim_relationships(self, session, canonical_id: str, canonical_data: Dict[str, Any]):
        """Create claim-specific relationships"""
        try:
            # Claim -> Patient
            if "patient_id" in canonical_data:
                patient_query = """
                MATCH (c:Entity {canonical_id: $claim_id})
                MATCH (p:Entity {canonical_id: $patient_id})
                MERGE (c)-[:BELONGS_TO_PATIENT]->(p)
                """
                await session.run(patient_query, {
                    "claim_id": canonical_id,
                    "patient_id": canonical_data["patient_id"]
                })
                
        except Exception as e:
            logger.error("Error creating claim relationships", error=str(e))
    
    async def get_entities(self, entity_type: str, limit: int = 100) -> List[Dict[str, Any]]:
        """Get entities from graph database"""
        try:
            async with self.driver.session() as session:
                query = """
                MATCH (e:Entity {entity_type: $entity_type})
                RETURN e.canonical_id as canonical_id,
                       e.entity_type as entity_type,
                       e.canonical_data as canonical_data,
                       e.created_at as created_at,
                       e.updated_at as updated_at
                LIMIT $limit
                """
                
                result = await session.run(query, {"entity_type": entity_type, "limit": limit})
                entities = []
                
                async for record in result:
                    entities.append({
                        "canonical_id": record["canonical_id"],
                        "entity_type": record["entity_type"],
                        "canonical_data": record["canonical_data"],
                        "created_at": record["created_at"].isoformat() if record["created_at"] else None,
                        "updated_at": record["updated_at"].isoformat() if record["updated_at"] else None
                    })
                
                return entities
                
        except Exception as e:
            logger.error("Error getting entities", error=str(e))
            return []
    
    async def get_entity_relationships(self, entity_id: str, depth: int = 2) -> Dict[str, Any]:
        """Get entity relationships from graph database"""
        try:
            async with self.driver.session() as session:
                query = f"""
                MATCH (e:Entity {{canonical_id: $entity_id}})
                MATCH path = (e)-[*1..{depth}]-(related)
                RETURN path
                """
                
                result = await session.run(query, {"entity_id": entity_id})
                relationships = []
                
                async for record in result:
                    path = record["path"]
                    relationships.append(self._path_to_dict(path))
                
                return {
                    "entity_id": entity_id,
                    "depth": depth,
                    "relationships": relationships
                }
                
        except Exception as e:
            logger.error("Error getting entity relationships", error=str(e))
            return {"entity_id": entity_id, "relationships": []}
    
    def _path_to_dict(self, path) -> Dict[str, Any]:
        """Convert Neo4j path to dictionary"""
        try:
            nodes = []
            relationships = []
            
            for i, node in enumerate(path.nodes):
                nodes.append({
                    "id": node.id,
                    "labels": list(node.labels),
                    "properties": dict(node)
                })
            
            for i, rel in enumerate(path.relationships):
                relationships.append({
                    "id": rel.id,
                    "type": rel.type,
                    "start_node": rel.start_node.id,
                    "end_node": rel.end_node.id,
                    "properties": dict(rel)
                })
            
            return {
                "nodes": nodes,
                "relationships": relationships
            }
            
        except Exception as e:
            logger.error("Error converting path to dict", error=str(e))
            return {"nodes": [], "relationships": []}
    
    async def close(self):
        """Close Neo4j connection"""
        if self.driver:
            await self.driver.close()
        logger.info("Graph sync closed")
