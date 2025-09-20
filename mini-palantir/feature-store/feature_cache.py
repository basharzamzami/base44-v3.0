"""
Feature Cache - Online feature cache and serving
Handles Redis-based feature caching and retrieval
"""

import asyncio
import json
import logging
from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional
import structlog
import redis
import pandas as pd

logger = structlog.get_logger()

class FeatureCache:
    """Redis-based feature cache for online serving"""
    
    def __init__(self, redis_url: str):
        self.redis_url = redis_url
        self.redis_client = None
        self.cache_ttl = 3600  # 1 hour default TTL
        
    async def initialize(self):
        """Initialize the feature cache"""
        try:
            self.redis_client = redis.from_url(self.redis_url)
            
            # Test connection
            await self.redis_client.ping()
            
            logger.info("Feature cache initialized")
            
        except Exception as e:
            logger.error("Failed to initialize feature cache", error=str(e))
            raise
    
    async def store_feature(self, entity_id: str, entity_type: str, feature_name: str,
                          feature_value: Any, timestamp: datetime, ttl: Optional[int] = None):
        """Store feature value in cache"""
        try:
            # Create cache key
            cache_key = self._create_cache_key(entity_id, entity_type, feature_name)
            
            # Create cache value
            cache_value = {
                "feature_value": feature_value,
                "timestamp": timestamp.isoformat(),
                "entity_id": entity_id,
                "entity_type": entity_type,
                "feature_name": feature_name
            }
            
            # Store in Redis
            ttl_seconds = ttl or self.cache_ttl
            await self.redis_client.setex(
                cache_key,
                ttl_seconds,
                json.dumps(cache_value, default=str)
            )
            
            logger.debug("Stored feature in cache", cache_key=cache_key)
            
        except Exception as e:
            logger.error("Error storing feature in cache", error=str(e))
    
    async def get_feature(self, entity_id: str, entity_type: str, feature_name: str,
                         timestamp: Optional[datetime] = None) -> Optional[Any]:
        """Get feature value from cache"""
        try:
            # Create cache key
            cache_key = self._create_cache_key(entity_id, entity_type, feature_name)
            
            # Get from Redis
            cached_data = await self.redis_client.get(cache_key)
            
            if not cached_data:
                return None
            
            # Parse cached data
            cache_value = json.loads(cached_data)
            
            # Check timestamp if provided
            if timestamp:
                cached_timestamp = datetime.fromisoformat(cache_value["timestamp"])
                if cached_timestamp < timestamp:
                    return None
            
            logger.debug("Retrieved feature from cache", cache_key=cache_key)
            return cache_value["feature_value"]
            
        except Exception as e:
            logger.error("Error getting feature from cache", error=str(e))
            return None
    
    async def get_feature_values(self, feature_name: str, entity_type: str,
                               entity_ids: Optional[List[str]] = None,
                               start_time: Optional[datetime] = None,
                               end_time: Optional[datetime] = None,
                               limit: int = 1000) -> List[Dict[str, Any]]:
        """Get feature values for multiple entities"""
        try:
            # Create pattern for feature
            pattern = f"feature:{entity_type}:{feature_name}:*"
            
            # Get all keys matching pattern
            keys = await self.redis_client.keys(pattern)
            
            if not keys:
                return []
            
            # Limit keys if entity_ids specified
            if entity_ids:
                filtered_keys = []
                for key in keys:
                    entity_id = key.decode('utf-8').split(':')[-1]
                    if entity_id in entity_ids:
                        filtered_keys.append(key)
                keys = filtered_keys
            
            # Get values for keys
            values = []
            for key in keys[:limit]:
                try:
                    cached_data = await self.redis_client.get(key)
                    if cached_data:
                        cache_value = json.loads(cached_data)
                        
                        # Check time filters
                        if start_time or end_time:
                            cached_timestamp = datetime.fromisoformat(cache_value["timestamp"])
                            if start_time and cached_timestamp < start_time:
                                continue
                            if end_time and cached_timestamp > end_time:
                                continue
                        
                        values.append({
                            "entity_id": cache_value["entity_id"],
                            "feature_value": cache_value["feature_value"],
                            "timestamp": cache_value["timestamp"]
                        })
                except Exception as e:
                    logger.error("Error processing cached value", key=key, error=str(e))
                    continue
            
            return values
            
        except Exception as e:
            logger.error("Error getting feature values", error=str(e))
            return []
    
    async def clear_cache(self, entity_type: Optional[str] = None, feature_name: Optional[str] = None):
        """Clear feature cache"""
        try:
            if entity_type and feature_name:
                # Clear specific feature
                pattern = f"feature:{entity_type}:{feature_name}:*"
            elif entity_type:
                # Clear all features for entity type
                pattern = f"feature:{entity_type}:*"
            else:
                # Clear all features
                pattern = "feature:*"
            
            # Get keys matching pattern
            keys = await self.redis_client.keys(pattern)
            
            if keys:
                # Delete keys
                await self.redis_client.delete(*keys)
                logger.info("Cleared cache", pattern=pattern, count=len(keys))
            else:
                logger.info("No keys found to clear", pattern=pattern)
                
        except Exception as e:
            logger.error("Error clearing cache", error=str(e))
    
    async def get_stats(self) -> Dict[str, Any]:
        """Get cache statistics"""
        try:
            # Get all feature keys
            feature_keys = await self.redis_client.keys("feature:*")
            
            # Count by entity type and feature
            entity_counts = {}
            feature_counts = {}
            
            for key in feature_keys:
                key_parts = key.decode('utf-8').split(':')
                if len(key_parts) >= 4:
                    entity_type = key_parts[1]
                    feature_name = key_parts[2]
                    
                    entity_counts[entity_type] = entity_counts.get(entity_type, 0) + 1
                    feature_counts[feature_name] = feature_counts.get(feature_name, 0) + 1
            
            return {
                "total_keys": len(feature_keys),
                "entity_type_counts": entity_counts,
                "feature_counts": feature_counts,
                "cache_ttl": self.cache_ttl
            }
            
        except Exception as e:
            logger.error("Error getting cache stats", error=str(e))
            return {}
    
    def _create_cache_key(self, entity_id: str, entity_type: str, feature_name: str) -> str:
        """Create cache key for feature"""
        return f"feature:{entity_type}:{feature_name}:{entity_id}"
    
    async def close(self):
        """Close the feature cache"""
        if self.redis_client:
            self.redis_client.close()
        logger.info("Feature cache closed")
