"""
Entity Resolver - Core entity resolution logic
Handles deterministic and probabilistic matching
"""

import asyncio
import hashlib
import logging
import uuid
from datetime import datetime
from typing import Dict, Any, List, Optional, Tuple
import structlog
from sqlalchemy import create_engine, text, MetaData, Table, Column, String, Float, DateTime, JSON, Text
from sqlalchemy.orm import sessionmaker
from sqlalchemy.dialects.postgresql import UUID
from fuzzywuzzy import fuzz
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

logger = structlog.get_logger()

class EntityResolver:
    """Entity resolution service for canonical entity management"""
    
    def __init__(self, database_url: str):
        self.database_url = database_url
        self.engine = None
        self.Session = None
        self.metadata = None
        
        # Matching configuration
        self.deterministic_keys = ["mrn", "ssn", "national_id", "insurance_id"]
        self.probabilistic_weights = {
            "name": 0.45,
            "dob": 0.30,
            "address": 0.15,
            "phone": 0.10
        }
        self.auto_merge_threshold = 0.98
        self.manual_review_threshold = 0.85
        
    async def initialize(self):
        """Initialize the entity resolver"""
        try:
            # Create database engine
            self.engine = create_engine(self.database_url)
            self.Session = sessionmaker(bind=self.engine)
            self.metadata = MetaData()
            
            # Create tables
            await self._create_tables()
            
            logger.info("Entity resolver initialized")
            
        except Exception as e:
            logger.error("Failed to initialize entity resolver", error=str(e))
            raise
    
    async def _create_tables(self):
        """Create database tables for entity resolution"""
        try:
            # Canonical entities table
            canonical_entities = Table(
                'canonical_entities',
                self.metadata,
                Column('canonical_id', String(255), primary_key=True),
                Column('entity_type', String(50), nullable=False),
                Column('canonical_data', JSON, nullable=False),
                Column('created_at', DateTime, default=datetime.utcnow),
                Column('updated_at', DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
            )
            
            # Source entities table
            source_entities = Table(
                'source_entities',
                self.metadata,
                Column('source_id', String(255), primary_key=True),
                Column('canonical_id', String(255), nullable=False),
                Column('source_system', String(100), nullable=False),
                Column('source_data', JSON, nullable=False),
                Column('match_score', Float),
                Column('created_at', DateTime, default=datetime.utcnow)
            )
            
            # Entity provenance table
            entity_provenance = Table(
                'entity_provenance',
                self.metadata,
                Column('id', UUID(as_uuid=True), primary_key=True, default=uuid.uuid4),
                Column('canonical_id', String(255), nullable=False),
                Column('action', String(50), nullable=False),  # create, merge, update
                Column('source_entity_id', String(255)),
                Column('merge_reason', Text),
                Column('user_id', String(100)),
                Column('timestamp', DateTime, default=datetime.utcnow),
                Column('metadata', JSON)
            )
            
            # Create tables
            self.metadata.create_all(self.engine)
            
            logger.info("Database tables created")
            
        except Exception as e:
            logger.error("Error creating tables", error=str(e))
            raise
    
    async def resolve_entity(self, entity_type: str, source_data: Dict[str, Any], 
                           source_system: str, source_id: str) -> Dict[str, Any]:
        """Resolve entity to canonical form"""
        try:
            # Check if source entity already exists
            existing_source = await self._get_source_entity(source_id, source_system)
            if existing_source:
                return await self._get_canonical_entity(existing_source["canonical_id"])
            
            # Try deterministic matching first
            deterministic_match = await self._deterministic_match(entity_type, source_data)
            if deterministic_match:
                # Merge with existing canonical entity
                canonical_id = deterministic_match["canonical_id"]
                await self._merge_source_entity(canonical_id, source_id, source_system, source_data, 1.0)
                return await self._get_canonical_entity(canonical_id)
            
            # Try probabilistic matching
            probabilistic_matches = await self._probabilistic_match(entity_type, source_data)
            if probabilistic_matches and probabilistic_matches[0]["score"] >= self.auto_merge_threshold:
                # Auto-merge with highest scoring match
                best_match = probabilistic_matches[0]
                canonical_id = best_match["canonical_id"]
                await self._merge_source_entity(canonical_id, source_id, source_system, source_data, best_match["score"])
                return await self._get_canonical_entity(canonical_id)
            
            # Create new canonical entity
            canonical_id = await self._create_canonical_entity(entity_type, source_data, source_id, source_system)
            return await self._get_canonical_entity(canonical_id)
            
        except Exception as e:
            logger.error("Error resolving entity", error=str(e))
            raise
    
    async def _deterministic_match(self, entity_type: str, source_data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Find deterministic matches using exact key matching"""
        try:
            with self.Session() as session:
                # Build deterministic search criteria
                search_conditions = []
                params = {"entity_type": entity_type}
                
                for key in self.deterministic_keys:
                    if key in source_data and source_data[key]:
                        search_conditions.append(f"canonical_data->>'{key}' = :{key}")
                        params[key] = source_data[key]
                
                if not search_conditions:
                    return None
                
                # Search for matches
                query = text(f"""
                    SELECT canonical_id, canonical_data
                    FROM canonical_entities
                    WHERE entity_type = :entity_type
                    AND ({' OR '.join(search_conditions)})
                    LIMIT 1
                """)
                
                result = session.execute(query, params).fetchone()
                if result:
                    return {
                        "canonical_id": result[0],
                        "canonical_data": result[1],
                        "match_type": "deterministic"
                    }
                
                return None
                
        except Exception as e:
            logger.error("Error in deterministic matching", error=str(e))
            return None
    
    async def _probabilistic_match(self, entity_type: str, source_data: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Find probabilistic matches using fuzzy matching"""
        try:
            with self.Session() as session:
                # Get all canonical entities of this type
                query = text("""
                    SELECT canonical_id, canonical_data
                    FROM canonical_entities
                    WHERE entity_type = :entity_type
                """)
                
                results = session.execute(query, {"entity_type": entity_type}).fetchall()
                
                matches = []
                for result in results:
                    canonical_id, canonical_data = result
                    score = self._calculate_similarity_score(source_data, canonical_data)
                    
                    if score >= self.manual_review_threshold:
                        matches.append({
                            "canonical_id": canonical_id,
                            "canonical_data": canonical_data,
                            "score": score,
                            "match_type": "probabilistic"
                        })
                
                # Sort by score descending
                matches.sort(key=lambda x: x["score"], reverse=True)
                return matches
                
        except Exception as e:
            logger.error("Error in probabilistic matching", error=str(e))
            return []
    
    def _calculate_similarity_score(self, source_data: Dict[str, Any], canonical_data: Dict[str, Any]) -> float:
        """Calculate similarity score between source and canonical data"""
        try:
            total_score = 0.0
            total_weight = 0.0
            
            # Name similarity
            if "name" in source_data and "name" in canonical_data:
                name_score = fuzz.ratio(
                    str(source_data["name"]).lower(),
                    str(canonical_data["name"]).lower()
                ) / 100.0
                total_score += name_score * self.probabilistic_weights["name"]
                total_weight += self.probabilistic_weights["name"]
            
            # Date of birth similarity
            if "dob" in source_data and "dob" in canonical_data:
                dob_score = 1.0 if source_data["dob"] == canonical_data["dob"] else 0.0
                total_score += dob_score * self.probabilistic_weights["dob"]
                total_weight += self.probabilistic_weights["dob"]
            
            # Address similarity
            if "addresses" in source_data and "addresses" in canonical_data:
                address_score = self._calculate_address_similarity(
                    source_data["addresses"], canonical_data["addresses"]
                )
                total_score += address_score * self.probabilistic_weights["address"]
                total_weight += self.probabilistic_weights["address"]
            
            # Phone similarity
            if "phone" in source_data and "phone" in canonical_data:
                phone_score = fuzz.ratio(
                    str(source_data["phone"]).lower(),
                    str(canonical_data["phone"]).lower()
                ) / 100.0
                total_score += phone_score * self.probabilistic_weights["phone"]
                total_weight += self.probabilistic_weights["phone"]
            
            return total_score / total_weight if total_weight > 0 else 0.0
            
        except Exception as e:
            logger.error("Error calculating similarity score", error=str(e))
            return 0.0
    
    def _calculate_address_similarity(self, source_addresses: List[Dict], canonical_addresses: List[Dict]) -> float:
        """Calculate address similarity score"""
        try:
            if not source_addresses or not canonical_addresses:
                return 0.0
            
            # Use the first address for comparison
            source_addr = source_addresses[0]
            canonical_addr = canonical_addresses[0]
            
            # Compare address components
            components = ["line", "city", "state", "postal_code"]
            scores = []
            
            for component in components:
                if component in source_addr and component in canonical_addr:
                    if component == "line":
                        # Compare address lines
                        source_lines = source_addr[component] if isinstance(source_addr[component], list) else [source_addr[component]]
                        canonical_lines = canonical_addr[component] if isinstance(canonical_addr[component], list) else [canonical_addr[component]]
                        
                        line_scores = []
                        for s_line in source_lines:
                            for c_line in canonical_lines:
                                line_scores.append(fuzz.ratio(str(s_line).lower(), str(c_line).lower()) / 100.0)
                        
                        if line_scores:
                            scores.append(max(line_scores))
                    else:
                        # Compare single values
                        score = fuzz.ratio(
                            str(source_addr[component]).lower(),
                            str(canonical_addr[component]).lower()
                        ) / 100.0
                        scores.append(score)
            
            return sum(scores) / len(scores) if scores else 0.0
            
        except Exception as e:
            logger.error("Error calculating address similarity", error=str(e))
            return 0.0
    
    async def _create_canonical_entity(self, entity_type: str, source_data: Dict[str, Any], 
                                     source_id: str, source_system: str) -> str:
        """Create new canonical entity"""
        try:
            canonical_id = f"{entity_type}::{self._generate_canonical_id(source_data)}"
            
            with self.Session() as session:
                # Insert canonical entity
                canonical_query = text("""
                    INSERT INTO canonical_entities (canonical_id, entity_type, canonical_data)
                    VALUES (:canonical_id, :entity_type, :canonical_data)
                """)
                
                session.execute(canonical_query, {
                    "canonical_id": canonical_id,
                    "entity_type": entity_type,
                    "canonical_data": source_data
                })
                
                # Insert source entity
                source_query = text("""
                    INSERT INTO source_entities (source_id, canonical_id, source_system, source_data, match_score)
                    VALUES (:source_id, :canonical_id, :source_system, :source_data, :match_score)
                """)
                
                session.execute(source_query, {
                    "source_id": source_id,
                    "canonical_id": canonical_id,
                    "source_system": source_system,
                    "source_data": source_data,
                    "match_score": 1.0
                })
                
                # Log provenance
                provenance_query = text("""
                    INSERT INTO entity_provenance (canonical_id, action, source_entity_id, user_id)
                    VALUES (:canonical_id, :action, :source_entity_id, :user_id)
                """)
                
                session.execute(provenance_query, {
                    "canonical_id": canonical_id,
                    "action": "create",
                    "source_entity_id": source_id,
                    "user_id": "system"
                })
                
                session.commit()
            
            logger.info("Created canonical entity", canonical_id=canonical_id, entity_type=entity_type)
            return canonical_id
            
        except Exception as e:
            logger.error("Error creating canonical entity", error=str(e))
            raise
    
    async def _merge_source_entity(self, canonical_id: str, source_id: str, 
                                 source_system: str, source_data: Dict[str, Any], match_score: float):
        """Merge source entity with existing canonical entity"""
        try:
            with self.Session() as session:
                # Insert source entity
                source_query = text("""
                    INSERT INTO source_entities (source_id, canonical_id, source_system, source_data, match_score)
                    VALUES (:source_id, :canonical_id, :source_system, :source_data, :match_score)
                    ON CONFLICT (source_id) DO UPDATE SET
                        canonical_id = EXCLUDED.canonical_id,
                        source_data = EXCLUDED.source_data,
                        match_score = EXCLUDED.match_score
                """)
                
                session.execute(source_query, {
                    "source_id": source_id,
                    "canonical_id": canonical_id,
                    "source_system": source_system,
                    "source_data": source_data,
                    "match_score": match_score
                })
                
                # Log provenance
                provenance_query = text("""
                    INSERT INTO entity_provenance (canonical_id, action, source_entity_id, user_id)
                    VALUES (:canonical_id, :action, :source_entity_id, :user_id)
                """)
                
                session.execute(provenance_query, {
                    "canonical_id": canonical_id,
                    "action": "merge",
                    "source_entity_id": source_id,
                    "user_id": "system"
                })
                
                session.commit()
            
            logger.info("Merged source entity", canonical_id=canonical_id, source_id=source_id)
            
        except Exception as e:
            logger.error("Error merging source entity", error=str(e))
            raise
    
    async def _get_canonical_entity(self, canonical_id: str) -> Dict[str, Any]:
        """Get canonical entity by ID"""
        try:
            with self.Session() as session:
                query = text("""
                    SELECT canonical_id, entity_type, canonical_data, created_at, updated_at
                    FROM canonical_entities
                    WHERE canonical_id = :canonical_id
                """)
                
                result = session.execute(query, {"canonical_id": canonical_id}).fetchone()
                if result:
                    return {
                        "canonical_id": result[0],
                        "entity_type": result[1],
                        "canonical_data": result[2],
                        "created_at": result[3].isoformat() if result[3] else None,
                        "updated_at": result[4].isoformat() if result[4] else None,
                        "is_new": False
                    }
                
                return None
                
        except Exception as e:
            logger.error("Error getting canonical entity", error=str(e))
            return None
    
    async def _get_source_entity(self, source_id: str, source_system: str) -> Optional[Dict[str, Any]]:
        """Get source entity by ID and system"""
        try:
            with self.Session() as session:
                query = text("""
                    SELECT source_id, canonical_id, source_system, source_data, match_score
                    FROM source_entities
                    WHERE source_id = :source_id AND source_system = :source_system
                """)
                
                result = session.execute(query, {
                    "source_id": source_id,
                    "source_system": source_system
                }).fetchone()
                
                if result:
                    return {
                        "source_id": result[0],
                        "canonical_id": result[1],
                        "source_system": result[2],
                        "source_data": result[3],
                        "match_score": result[4]
                    }
                
                return None
                
        except Exception as e:
            logger.error("Error getting source entity", error=str(e))
            return None
    
    def _generate_canonical_id(self, source_data: Dict[str, Any]) -> str:
        """Generate canonical ID from source data"""
        try:
            # Use deterministic keys to create hash
            hash_input = ""
            for key in self.deterministic_keys:
                if key in source_data and source_data[key]:
                    hash_input += str(source_data[key])
            
            # If no deterministic keys, use name and dob
            if not hash_input:
                name = source_data.get("name", "")
                dob = source_data.get("dob", "")
                hash_input = f"{name}_{dob}"
            
            # Generate SHA256 hash
            return hashlib.sha256(hash_input.encode()).hexdigest()[:16]
            
        except Exception as e:
            logger.error("Error generating canonical ID", error=str(e))
            return str(uuid.uuid4())[:16]
    
    async def find_candidates(self, entity_type: str, search_criteria: Dict[str, Any], 
                            threshold: float = 0.85) -> List[Dict[str, Any]]:
        """Find entity candidates for resolution"""
        try:
            with self.Session() as session:
                # Get all canonical entities of this type
                query = text("""
                    SELECT canonical_id, canonical_data
                    FROM canonical_entities
                    WHERE entity_type = :entity_type
                """)
                
                results = session.execute(query, {"entity_type": entity_type}).fetchall()
                
                candidates = []
                for result in results:
                    canonical_id, canonical_data = result
                    score = self._calculate_similarity_score(search_criteria, canonical_data)
                    
                    if score >= threshold:
                        candidates.append({
                            "canonical_id": canonical_id,
                            "canonical_data": canonical_data,
                            "score": score
                        })
                
                # Sort by score descending
                candidates.sort(key=lambda x: x["score"], reverse=True)
                return candidates
                
        except Exception as e:
            logger.error("Error finding candidates", error=str(e))
            return []
    
    async def merge_entities(self, canonical_id: str, source_entity_id: str, 
                           merge_reason: str, user_id: str) -> Dict[str, Any]:
        """Merge entities manually"""
        try:
            with self.Session() as session:
                # Get source entity
                source_query = text("""
                    SELECT source_id, canonical_id, source_system, source_data
                    FROM source_entities
                    WHERE source_id = :source_id
                """)
                
                source_result = session.execute(source_query, {"source_id": source_entity_id}).fetchone()
                if not source_result:
                    raise ValueError("Source entity not found")
                
                # Update source entity canonical_id
                update_query = text("""
                    UPDATE source_entities
                    SET canonical_id = :canonical_id
                    WHERE source_id = :source_id
                """)
                
                session.execute(update_query, {
                    "canonical_id": canonical_id,
                    "source_id": source_entity_id
                })
                
                # Log provenance
                provenance_query = text("""
                    INSERT INTO entity_provenance (canonical_id, action, source_entity_id, merge_reason, user_id)
                    VALUES (:canonical_id, :action, :source_entity_id, :merge_reason, :user_id)
                """)
                
                session.execute(provenance_query, {
                    "canonical_id": canonical_id,
                    "action": "merge",
                    "source_entity_id": source_entity_id,
                    "merge_reason": merge_reason,
                    "user_id": user_id
                })
                
                session.commit()
            
            logger.info("Merged entities", canonical_id=canonical_id, source_entity_id=source_entity_id)
            return {"status": "success", "canonical_id": canonical_id}
            
        except Exception as e:
            logger.error("Error merging entities", error=str(e))
            raise
    
    async def get_entity_provenance(self, canonical_id: str) -> List[Dict[str, Any]]:
        """Get entity provenance history"""
        try:
            with self.Session() as session:
                query = text("""
                    SELECT action, source_entity_id, merge_reason, user_id, timestamp, metadata
                    FROM entity_provenance
                    WHERE canonical_id = :canonical_id
                    ORDER BY timestamp DESC
                """)
                
                results = session.execute(query, {"canonical_id": canonical_id}).fetchall()
                
                provenance = []
                for result in results:
                    provenance.append({
                        "action": result[0],
                        "source_entity_id": result[1],
                        "merge_reason": result[2],
                        "user_id": result[3],
                        "timestamp": result[4].isoformat() if result[4] else None,
                        "metadata": result[5]
                    })
                
                return provenance
                
        except Exception as e:
            logger.error("Error getting entity provenance", error=str(e))
            return []
    
    async def close(self):
        """Close the entity resolver"""
        if self.engine:
            self.engine.dispose()
        logger.info("Entity resolver closed")
