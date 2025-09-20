"""
FHIR Adapter - Connects to FHIR servers (Epic, Cerner, etc.)
Handles FHIR R4 subscriptions and polling
"""

import asyncio
import json
import logging
import time
from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional
import httpx
from tenacity import retry, stop_after_attempt, wait_exponential
import structlog

logger = structlog.get_logger()

class FHIRAdapter:
    """FHIR API adapter for healthcare data ingestion"""
    
    def __init__(self, base_url: str, client_id: str, client_secret: str, 
                 kafka_producer, topic: str):
        self.base_url = base_url.rstrip('/')
        self.client_id = client_id
        self.client_secret = client_secret
        self.kafka_producer = kafka_producer
        self.topic = topic
        
        self.access_token = None
        self.token_expires_at = None
        self.is_running = False
        self.message_count = 0
        self.error_count = 0
        self.last_activity = None
        
        # FHIR resource types to monitor
        self.resource_types = [
            'Patient', 'Encounter', 'Observation', 'DiagnosticReport',
            'MedicationRequest', 'Procedure', 'Condition', 'AllergyIntolerance'
        ]
        
        # Subscription management
        self.subscriptions = {}
        self.polling_interval = 30  # seconds
        
    async def start(self):
        """Start the FHIR adapter"""
        try:
            # Authenticate
            await self._authenticate()
            
            # Start polling for updates
            self.is_running = True
            asyncio.create_task(self._poll_resources())
            
            logger.info("FHIR adapter started", base_url=self.base_url)
            
        except Exception as e:
            logger.error("Failed to start FHIR adapter", error=str(e))
            raise
    
    async def stop(self):
        """Stop the FHIR adapter"""
        self.is_running = False
        logger.info("FHIR adapter stopped")
    
    @retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=4, max=10))
    async def _authenticate(self):
        """Authenticate with FHIR server using OAuth2"""
        try:
            auth_url = f"{self.base_url}/oauth2/token"
            
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    auth_url,
                    data={
                        'grant_type': 'client_credentials',
                        'client_id': self.client_id,
                        'client_secret': self.client_secret,
                        'scope': 'system/*.read'
                    },
                    headers={'Content-Type': 'application/x-www-form-urlencoded'}
                )
                response.raise_for_status()
                
                token_data = response.json()
                self.access_token = token_data['access_token']
                expires_in = token_data.get('expires_in', 3600)
                self.token_expires_at = time.time() + expires_in - 60  # 1 minute buffer
                
                logger.info("FHIR authentication successful")
                
        except Exception as e:
            logger.error("FHIR authentication failed", error=str(e))
            raise
    
    async def _ensure_authenticated(self):
        """Ensure we have a valid access token"""
        if not self.access_token or time.time() >= self.token_expires_at:
            await self._authenticate()
    
    @retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=2, max=8))
    async def _make_fhir_request(self, url: str, params: Dict[str, Any] = None) -> Dict[str, Any]:
        """Make authenticated FHIR API request"""
        await self._ensure_authenticated()
        
        headers = {
            'Authorization': f'Bearer {self.access_token}',
            'Accept': 'application/fhir+json',
            'Content-Type': 'application/fhir+json'
        }
        
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(url, headers=headers, params=params)
            response.raise_for_status()
            return response.json()
    
    async def _poll_resources(self):
        """Poll FHIR resources for updates"""
        while self.is_running:
            try:
                for resource_type in self.resource_types:
                    await self._poll_resource_type(resource_type)
                    await asyncio.sleep(1)  # Rate limiting
                
                self.last_activity = datetime.utcnow().isoformat()
                await asyncio.sleep(self.polling_interval)
                
            except Exception as e:
                self.error_count += 1
                logger.error("Error in FHIR polling", error=str(e))
                await asyncio.sleep(5)  # Wait before retrying
    
    async def _poll_resource_type(self, resource_type: str):
        """Poll specific FHIR resource type for updates"""
        try:
            # Get recent updates (last 5 minutes)
            since = datetime.utcnow() - timedelta(minutes=5)
            since_str = since.strftime('%Y-%m-%dT%H:%M:%S.%fZ')
            
            url = f"{self.base_url}/{resource_type}"
            params = {
                '_lastUpdated': f'gt{since_str}',
                '_count': 100,
                '_sort': '_lastUpdated'
            }
            
            response = await self._make_fhir_request(url, params)
            
            if 'entry' in response:
                for entry in response['entry']:
                    await self._process_fhir_resource(entry['resource'], resource_type)
            
            logger.debug(
                "Polled FHIR resource type",
                resource_type=resource_type,
                count=len(response.get('entry', []))
            )
            
        except Exception as e:
            logger.error(
                "Error polling FHIR resource type",
                resource_type=resource_type,
                error=str(e)
            )
    
    async def _process_fhir_resource(self, resource: Dict[str, Any], resource_type: str):
        """Process individual FHIR resource"""
        try:
            # Create message for Kafka
            message = {
                "resource_type": resource_type,
                "resource_id": resource.get('id'),
                "resource": resource,
                "metadata": {
                    "source": "fhir",
                    "fhir_server": self.base_url,
                    "resource_type": resource_type,
                    "last_updated": resource.get('meta', {}).get('lastUpdated'),
                    "version_id": resource.get('meta', {}).get('versionId')
                }
            }
            
            # Send to Kafka
            await self.kafka_producer.send_message(self.topic, message)
            self.message_count += 1
            
            logger.debug(
                "Processed FHIR resource",
                resource_type=resource_type,
                resource_id=resource.get('id')
            )
            
        except Exception as e:
            self.error_count += 1
            logger.error(
                "Error processing FHIR resource",
                resource_type=resource_type,
                error=str(e)
            )
    
    async def get_patient_by_id(self, patient_id: str) -> Optional[Dict[str, Any]]:
        """Get specific patient by ID"""
        try:
            url = f"{self.base_url}/Patient/{patient_id}"
            return await self._make_fhir_request(url)
        except Exception as e:
            logger.error("Error getting patient", patient_id=patient_id, error=str(e))
            return None
    
    async def search_patients(self, search_params: Dict[str, str]) -> List[Dict[str, Any]]:
        """Search patients with given parameters"""
        try:
            url = f"{self.base_url}/Patient"
            response = await self._make_fhir_request(url, search_params)
            
            patients = []
            if 'entry' in response:
                for entry in response['entry']:
                    patients.append(entry['resource'])
            
            return patients
            
        except Exception as e:
            logger.error("Error searching patients", search_params=search_params, error=str(e))
            return []
    
    async def get_encounters_for_patient(self, patient_id: str) -> List[Dict[str, Any]]:
        """Get encounters for specific patient"""
        try:
            url = f"{self.base_url}/Encounter"
            params = {'patient': patient_id, '_count': 100}
            response = await self._make_fhir_request(url, params)
            
            encounters = []
            if 'entry' in response:
                for entry in response['entry']:
                    encounters.append(entry['resource'])
            
            return encounters
            
        except Exception as e:
            logger.error("Error getting encounters", patient_id=patient_id, error=str(e))
            return []
    
    async def get_status(self) -> Dict[str, Any]:
        """Get adapter status"""
        return {
            "status": "running" if self.is_running else "stopped",
            "last_activity": self.last_activity,
            "error_count": self.error_count,
            "message_count": self.message_count,
            "authenticated": self.access_token is not None,
            "token_expires_at": self.token_expires_at
        }
