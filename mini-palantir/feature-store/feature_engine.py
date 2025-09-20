"""
Feature Engine - Core feature computation and management
Handles feature definitions, computation, and statistics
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
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.feature_extraction.text import TfidfVectorizer
import json

logger = structlog.get_logger()

class FeatureEngine:
    """Core feature computation engine"""
    
    def __init__(self, database_url: str, redis_url: str):
        self.database_url = database_url
        self.redis_url = redis_url
        self.engine = None
        self.Session = None
        self.redis_client = None
        self.metadata = None
        
        # Feature computation contexts
        self.computation_contexts = {}
        
    async def initialize(self):
        """Initialize the feature engine"""
        try:
            # Create database engine
            self.engine = create_engine(self.database_url)
            self.Session = sessionmaker(bind=self.engine)
            self.metadata = MetaData()
            
            # Create Redis client
            self.redis_client = redis.from_url(self.redis_url)
            
            # Create tables
            await self._create_tables()
            
            # Initialize computation contexts
            await self._initialize_computation_contexts()
            
            logger.info("Feature engine initialized")
            
        except Exception as e:
            logger.error("Failed to initialize feature engine", error=str(e))
            raise
    
    async def _create_tables(self):
        """Create database tables for feature management"""
        try:
            # Feature definitions table
            features = Table(
                'feature_definitions',
                self.metadata,
                Column('id', String(255), primary_key=True),
                Column('name', String(255), nullable=False, unique=True),
                Column('description', Text),
                Column('feature_type', String(50), nullable=False),
                Column('entity_type', String(50), nullable=False),
                Column('computation_sql', Text, nullable=False),
                Column('window_size', Integer, default=0),
                Column('aggregation_type', String(50)),
                Column('tags', JSON),
                Column('author', String(100), nullable=False),
                Column('version', String(20), nullable=False),
                Column('is_active', Boolean, default=True),
                Column('created_at', DateTime, default=datetime.utcnow),
                Column('updated_at', DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
            )
            
            # Feature computations table
            computations = Table(
                'feature_computations',
                self.metadata,
                Column('id', UUID(as_uuid=True), primary_key=True, default=uuid.uuid4),
                Column('feature_name', String(255), nullable=False),
                Column('entity_id', String(255), nullable=False),
                Column('entity_type', String(50), nullable=False),
                Column('feature_value', JSON, nullable=False),
                Column('computation_context', JSON),
                Column('computation_time', Float),
                Column('created_at', DateTime, default=datetime.utcnow)
            )
            
            # Feature statistics table
            statistics = Table(
                'feature_statistics',
                self.metadata,
                Column('id', UUID(as_uuid=True), primary_key=True, default=uuid.uuid4),
                Column('feature_name', String(255), nullable=False),
                Column('entity_type', String(50), nullable=False),
                Column('statistics', JSON, nullable=False),
                Column('computed_at', DateTime, default=datetime.utcnow)
            )
            
            # Create tables
            self.metadata.create_all(self.engine)
            
            logger.info("Feature engine tables created")
            
        except Exception as e:
            logger.error("Error creating tables", error=str(e))
            raise
    
    async def _initialize_computation_contexts(self):
        """Initialize computation contexts for different feature types"""
        try:
            # Numerical feature context
            self.computation_contexts["numerical"] = {
                "scalers": {},
                "statistics": {}
            }
            
            # Categorical feature context
            self.computation_contexts["categorical"] = {
                "encoders": {},
                "categories": {}
            }
            
            # Text feature context
            self.computation_contexts["text"] = {
                "vectorizers": {},
                "embeddings": {}
            }
            
            # Embedding feature context
            self.computation_contexts["embedding"] = {
                "models": {},
                "dimensions": {}
            }
            
            logger.info("Computation contexts initialized")
            
        except Exception as e:
            logger.error("Error initializing computation contexts", error=str(e))
            raise
    
    async def create_feature(self, feature: Dict[str, Any]) -> str:
        """Create a new feature definition"""
        try:
            feature_id = f"{feature['name']}_{feature['version']}".replace(" ", "_").lower()
            
            with self.Session() as session:
                # Insert feature definition
                insert_query = text("""
                    INSERT INTO feature_definitions (
                        id, name, description, feature_type, entity_type,
                        computation_sql, window_size, aggregation_type, tags,
                        author, version, is_active
                    ) VALUES (
                        :id, :name, :description, :feature_type, :entity_type,
                        :computation_sql, :window_size, :aggregation_type, :tags,
                        :author, :version, :is_active
                    )
                """)
                
                session.execute(insert_query, {
                    "id": feature_id,
                    "name": feature["name"],
                    "description": feature["description"],
                    "feature_type": feature["feature_type"],
                    "entity_type": feature["entity_type"],
                    "computation_sql": feature["computation_sql"],
                    "window_size": feature.get("window_size", 0),
                    "aggregation_type": feature.get("aggregation_type"),
                    "tags": feature.get("tags", []),
                    "author": feature["author"],
                    "version": feature["version"],
                    "is_active": True
                })
                
                session.commit()
            
            logger.info("Feature created", feature_id=feature_id)
            return feature_id
            
        except Exception as e:
            logger.error("Error creating feature", error=str(e))
            raise
    
    async def get_feature(self, feature_name: str) -> Optional[Dict[str, Any]]:
        """Get feature definition by name"""
        try:
            with self.Session() as session:
                query = text("""
                    SELECT id, name, description, feature_type, entity_type,
                           computation_sql, window_size, aggregation_type, tags,
                           author, version, is_active, created_at, updated_at
                    FROM feature_definitions
                    WHERE name = :feature_name AND is_active = true
                """)
                
                result = session.execute(query, {"feature_name": feature_name}).fetchone()
                if result:
                    return {
                        "id": result[0],
                        "name": result[1],
                        "description": result[2],
                        "feature_type": result[3],
                        "entity_type": result[4],
                        "computation_sql": result[5],
                        "window_size": result[6],
                        "aggregation_type": result[7],
                        "tags": result[8],
                        "author": result[9],
                        "version": result[10],
                        "is_active": result[11],
                        "created_at": result[12].isoformat() if result[12] else None,
                        "updated_at": result[13].isoformat() if result[13] else None
                    }
                
                return None
                
        except Exception as e:
            logger.error("Error getting feature", error=str(e))
            return None
    
    async def list_features(self, filters: Dict[str, Any], limit: int = 100) -> List[Dict[str, Any]]:
        """List features with optional filtering"""
        try:
            with self.Session() as session:
                # Build query with filters
                where_conditions = ["is_active = true"]
                params = {"limit": limit}
                
                if "entity_type" in filters:
                    where_conditions.append("entity_type = :entity_type")
                    params["entity_type"] = filters["entity_type"]
                
                if "feature_type" in filters:
                    where_conditions.append("feature_type = :feature_type")
                    params["feature_type"] = filters["feature_type"]
                
                if "tags" in filters:
                    where_conditions.append("tags && :tags")
                    params["tags"] = filters["tags"]
                
                query = text(f"""
                    SELECT id, name, description, feature_type, entity_type,
                           window_size, aggregation_type, tags, author, version,
                           created_at, updated_at
                    FROM feature_definitions
                    WHERE {' AND '.join(where_conditions)}
                    ORDER BY updated_at DESC
                    LIMIT :limit
                """)
                
                results = session.execute(query, params).fetchall()
                
                features = []
                for result in results:
                    features.append({
                        "id": result[0],
                        "name": result[1],
                        "description": result[2],
                        "feature_type": result[3],
                        "entity_type": result[4],
                        "window_size": result[5],
                        "aggregation_type": result[6],
                        "tags": result[7],
                        "author": result[8],
                        "version": result[9],
                        "created_at": result[10].isoformat() if result[10] else None,
                        "updated_at": result[11].isoformat() if result[11] else None
                    })
                
                return features
                
        except Exception as e:
            logger.error("Error listing features", error=str(e))
            return []
    
    async def compute_feature(self, feature_name: str, entity_id: str, entity_type: str,
                            input_data: Dict[str, Any], computation_context: Dict[str, Any]) -> Any:
        """Compute feature for specific entity"""
        try:
            start_time = time.time()
            
            # Get feature definition
            feature = await self.get_feature(feature_name)
            if not feature:
                raise ValueError(f"Feature {feature_name} not found")
            
            # Compute feature based on type
            if feature["feature_type"] == "numerical":
                feature_value = await self._compute_numerical_feature(feature, entity_id, input_data, computation_context)
            elif feature["feature_type"] == "categorical":
                feature_value = await self._compute_categorical_feature(feature, entity_id, input_data, computation_context)
            elif feature["feature_type"] == "text":
                feature_value = await self._compute_text_feature(feature, entity_id, input_data, computation_context)
            elif feature["feature_type"] == "embedding":
                feature_value = await self._compute_embedding_feature(feature, entity_id, input_data, computation_context)
            else:
                raise ValueError(f"Unsupported feature type: {feature['feature_type']}")
            
            computation_time = time.time() - start_time
            
            # Store computation result
            await self._store_computation_result(
                feature_name, entity_id, entity_type, feature_value,
                computation_context, computation_time
            )
            
            return feature_value
            
        except Exception as e:
            logger.error("Error computing feature", error=str(e))
            raise
    
    async def _compute_numerical_feature(self, feature: Dict[str, Any], entity_id: str,
                                       input_data: Dict[str, Any], computation_context: Dict[str, Any]) -> float:
        """Compute numerical feature"""
        try:
            # Execute SQL computation
            sql_result = await self._execute_sql_computation(feature["computation_sql"], entity_id, input_data)
            
            if sql_result is None or sql_result == "":
                return 0.0
            
            # Convert to float
            try:
                return float(sql_result)
            except (ValueError, TypeError):
                return 0.0
                
        except Exception as e:
            logger.error("Error computing numerical feature", error=str(e))
            return 0.0
    
    async def _compute_categorical_feature(self, feature: Dict[str, Any], entity_id: str,
                                         input_data: Dict[str, Any], computation_context: Dict[str, Any]) -> str:
        """Compute categorical feature"""
        try:
            # Execute SQL computation
            sql_result = await self._execute_sql_computation(feature["computation_sql"], entity_id, input_data)
            
            if sql_result is None:
                return "unknown"
            
            # Convert to string
            return str(sql_result)
            
        except Exception as e:
            logger.error("Error computing categorical feature", error=str(e))
            return "unknown"
    
    async def _compute_text_feature(self, feature: Dict[str, Any], entity_id: str,
                                  input_data: Dict[str, Any], computation_context: Dict[str, Any]) -> str:
        """Compute text feature"""
        try:
            # Execute SQL computation
            sql_result = await self._execute_sql_computation(feature["computation_sql"], entity_id, input_data)
            
            if sql_result is None:
                return ""
            
            # Process text (clean, normalize, etc.)
            text = str(sql_result).strip().lower()
            
            # Apply text processing based on feature requirements
            if "tfidf" in feature.get("tags", []):
                # Apply TF-IDF vectorization
                text = await self._apply_tfidf_vectorization(text, feature["name"])
            
            return text
            
        except Exception as e:
            logger.error("Error computing text feature", error=str(e))
            return ""
    
    async def _compute_embedding_feature(self, feature: Dict[str, Any], entity_id: str,
                                       input_data: Dict[str, Any], computation_context: Dict[str, Any]) -> List[float]:
        """Compute embedding feature"""
        try:
            # Execute SQL computation
            sql_result = await self._execute_sql_computation(feature["computation_sql"], entity_id, input_data)
            
            if sql_result is None:
                return [0.0] * 128  # Default embedding size
            
            # Convert to embedding (placeholder implementation)
            # In production, this would use actual embedding models
            text = str(sql_result)
            embedding = [hash(text + str(i)) % 1000 / 1000.0 for i in range(128)]
            
            return embedding
            
        except Exception as e:
            logger.error("Error computing embedding feature", error=str(e))
            return [0.0] * 128
    
    async def _execute_sql_computation(self, sql: str, entity_id: str, input_data: Dict[str, Any]) -> Any:
        """Execute SQL computation for feature"""
        try:
            with self.Session() as session:
                # Replace placeholders in SQL
                formatted_sql = sql.replace("{entity_id}", f"'{entity_id}'")
                
                # Add input data as parameters
                for key, value in input_data.items():
                    if isinstance(value, str):
                        formatted_sql = formatted_sql.replace(f"{{{key}}}", f"'{value}'")
                    else:
                        formatted_sql = formatted_sql.replace(f"{{{key}}}", str(value))
                
                # Execute SQL
                result = session.execute(text(formatted_sql))
                
                if result.returns_rows:
                    row = result.fetchone()
                    return row[0] if row else None
                else:
                    return result.rowcount
                    
        except Exception as e:
            logger.error("Error executing SQL computation", error=str(e))
            return None
    
    async def _apply_tfidf_vectorization(self, text: str, feature_name: str) -> str:
        """Apply TF-IDF vectorization to text"""
        try:
            # Get or create TF-IDF vectorizer for this feature
            if feature_name not in self.computation_contexts["text"]["vectorizers"]:
                self.computation_contexts["text"]["vectorizers"][feature_name] = TfidfVectorizer(
                    max_features=1000,
                    stop_words='english'
                )
            
            vectorizer = self.computation_contexts["text"]["vectorizers"][feature_name]
            
            # Fit and transform text
            tfidf_matrix = vectorizer.fit_transform([text])
            feature_vector = tfidf_matrix.toarray()[0]
            
            # Convert to string representation
            return json.dumps(feature_vector.tolist())
            
        except Exception as e:
            logger.error("Error applying TF-IDF vectorization", error=str(e))
            return text
    
    async def get_features_for_entity_type(self, entity_type: str) -> List[Dict[str, Any]]:
        """Get features applicable to entity type"""
        try:
            with self.Session() as session:
                query = text("""
                    SELECT name, feature_type, computation_sql, window_size, aggregation_type
                    FROM feature_definitions
                    WHERE entity_type = :entity_type AND is_active = true
                    ORDER BY name
                """)
                
                results = session.execute(query, {"entity_type": entity_type}).fetchall()
                
                features = []
                for result in results:
                    features.append({
                        "name": result[0],
                        "feature_type": result[1],
                        "computation_sql": result[2],
                        "window_size": result[3],
                        "aggregation_type": result[4]
                    })
                
                return features
                
        except Exception as e:
            logger.error("Error getting features for entity type", error=str(e))
            return []
    
    async def get_feature_statistics(self, feature_name: str, entity_type: str) -> Dict[str, Any]:
        """Get feature statistics"""
        try:
            with self.Session() as session:
                # Get recent computations for this feature
                query = text("""
                    SELECT feature_value, computation_time, created_at
                    FROM feature_computations
                    WHERE feature_name = :feature_name AND entity_type = :entity_type
                    AND created_at >= NOW() - INTERVAL '30 days'
                    ORDER BY created_at DESC
                """)
                
                results = session.execute(query, {
                    "feature_name": feature_name,
                    "entity_type": entity_type
                }).fetchall()
                
                if not results:
                    return {"error": "No data available"}
                
                # Calculate statistics
                values = []
                computation_times = []
                
                for result in results:
                    try:
                        value = result[0]
                        if isinstance(value, (int, float)):
                            values.append(float(value))
                        elif isinstance(value, str) and value.replace('.', '').replace('-', '').isdigit():
                            values.append(float(value))
                        computation_times.append(result[1] or 0)
                    except (ValueError, TypeError):
                        continue
                
                if not values:
                    return {"error": "No valid numerical values"}
                
                values_array = np.array(values)
                
                statistics = {
                    "feature_name": feature_name,
                    "entity_type": entity_type,
                    "count": len(values),
                    "mean": float(np.mean(values_array)),
                    "std": float(np.std(values_array)),
                    "min": float(np.min(values_array)),
                    "max": float(np.max(values_array)),
                    "median": float(np.median(values_array)),
                    "percentiles": {
                        "25": float(np.percentile(values_array, 25)),
                        "50": float(np.percentile(values_array, 50)),
                        "75": float(np.percentile(values_array, 75)),
                        "90": float(np.percentile(values_array, 90)),
                        "95": float(np.percentile(values_array, 95)),
                        "99": float(np.percentile(values_array, 99))
                    },
                    "computation_stats": {
                        "avg_time": float(np.mean(computation_times)) if computation_times else 0,
                        "max_time": float(np.max(computation_times)) if computation_times else 0,
                        "min_time": float(np.min(computation_times)) if computation_times else 0
                    },
                    "computed_at": datetime.utcnow().isoformat()
                }
                
                # Store statistics
                await self._store_feature_statistics(feature_name, entity_type, statistics)
                
                return statistics
                
        except Exception as e:
            logger.error("Error getting feature statistics", error=str(e))
            return {"error": str(e)}
    
    async def _store_computation_result(self, feature_name: str, entity_id: str, entity_type: str,
                                      feature_value: Any, computation_context: Dict[str, Any], computation_time: float):
        """Store feature computation result"""
        try:
            with self.Session() as session:
                insert_query = text("""
                    INSERT INTO feature_computations (
                        feature_name, entity_id, entity_type, feature_value,
                        computation_context, computation_time
                    ) VALUES (
                        :feature_name, :entity_id, :entity_type, :feature_value,
                        :computation_context, :computation_time
                    )
                """)
                
                session.execute(insert_query, {
                    "feature_name": feature_name,
                    "entity_id": entity_id,
                    "entity_type": entity_type,
                    "feature_value": feature_value,
                    "computation_context": computation_context,
                    "computation_time": computation_time
                })
                
                session.commit()
                
        except Exception as e:
            logger.error("Error storing computation result", error=str(e))
    
    async def _store_feature_statistics(self, feature_name: str, entity_type: str, statistics: Dict[str, Any]):
        """Store feature statistics"""
        try:
            with self.Session() as session:
                insert_query = text("""
                    INSERT INTO feature_statistics (feature_name, entity_type, statistics)
                    VALUES (:feature_name, :entity_type, :statistics)
                """)
                
                session.execute(insert_query, {
                    "feature_name": feature_name,
                    "entity_type": entity_type,
                    "statistics": statistics
                })
                
                session.commit()
                
        except Exception as e:
            logger.error("Error storing feature statistics", error=str(e))
    
    async def validate_feature(self, feature: Dict[str, Any]) -> Dict[str, Any]:
        """Validate feature definition"""
        try:
            # Validate required fields
            required_fields = ["name", "feature_type", "entity_type", "computation_sql"]
            for field in required_fields:
                if field not in feature or not feature[field]:
                    return {"valid": False, "error": f"Missing required field: {field}"}
            
            # Validate feature type
            valid_types = ["numerical", "categorical", "text", "embedding"]
            if feature["feature_type"] not in valid_types:
                return {"valid": False, "error": f"Invalid feature type. Must be one of: {valid_types}"}
            
            # Validate SQL syntax (basic check)
            sql = feature["computation_sql"]
            if not sql.strip():
                return {"valid": False, "error": "Empty computation SQL"}
            
            # Check for required placeholders
            if "{entity_id}" not in sql:
                return {"valid": False, "error": "SQL must contain {entity_id} placeholder"}
            
            return {"valid": True}
            
        except Exception as e:
            return {"valid": False, "error": str(e)}
    
    async def get_metrics(self) -> Dict[str, Any]:
        """Get feature engine metrics"""
        try:
            with self.Session() as session:
                # Get feature counts
                feature_query = text("""
                    SELECT 
                        COUNT(*) as total_features,
                        COUNT(CASE WHEN is_active = true THEN 1 END) as active_features,
                        COUNT(CASE WHEN feature_type = 'numerical' THEN 1 END) as numerical_features,
                        COUNT(CASE WHEN feature_type = 'categorical' THEN 1 END) as categorical_features,
                        COUNT(CASE WHEN feature_type = 'text' THEN 1 END) as text_features,
                        COUNT(CASE WHEN feature_type = 'embedding' THEN 1 END) as embedding_features
                    FROM feature_definitions
                """)
                
                feature_stats = session.execute(feature_query).fetchone()
                
                # Get computation stats
                computation_query = text("""
                    SELECT 
                        COUNT(*) as total_computations,
                        COUNT(CASE WHEN created_at >= NOW() - INTERVAL '24 hours' THEN 1 END) as computations_24h,
                        AVG(computation_time) as avg_computation_time
                    FROM feature_computations
                """)
                
                computation_stats = session.execute(computation_query).fetchone()
                
                return {
                    "features": {
                        "total": feature_stats[0] if feature_stats[0] else 0,
                        "active": feature_stats[1] if feature_stats[1] else 0,
                        "by_type": {
                            "numerical": feature_stats[2] if feature_stats[2] else 0,
                            "categorical": feature_stats[3] if feature_stats[3] else 0,
                            "text": feature_stats[4] if feature_stats[4] else 0,
                            "embedding": feature_stats[5] if feature_stats[5] else 0
                        }
                    },
                    "computations": {
                        "total": computation_stats[0] if computation_stats[0] else 0,
                        "last_24h": computation_stats[1] if computation_stats[1] else 0,
                        "avg_time": float(computation_stats[2]) if computation_stats[2] else 0
                    }
                }
                
        except Exception as e:
            logger.error("Error getting metrics", error=str(e))
            return {}
    
    async def close(self):
        """Close the feature engine"""
        if self.engine:
            self.engine.dispose()
        if self.redis_client:
            self.redis_client.close()
        logger.info("Feature engine closed")
