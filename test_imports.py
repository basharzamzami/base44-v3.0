#!/usr/bin/env python3
"""Test script to check import issues"""

try:
    print("Testing basic imports...")
    from app.core.config import settings
    print("✓ Config imported")
    
    from app.core.database import create_tables
    print("✓ Database imported")
    
    from app.api import auth, tenants, connectors, kpis, alerts, ask, dashboard, predictions, graph
    print("✓ Basic API modules imported")
    
    print("\nTesting healthcare imports...")
    from app.api.healthcare_api import router
    print("✓ Healthcare API imported")
    
    from app.services.service_orchestrator import ServiceOrchestrator
    print("✓ Service orchestrator imported")
    
    from app.connectors.connector_manager import ConnectorManager
    print("✓ Connector manager imported")
    
    from app.services.identity_fabric import IdentityFabric
    print("✓ Identity fabric imported")
    
    print("\nTesting connector imports...")
    from app.connectors.fhir_connector import FHIRConnector
    print("✓ FHIR connector imported")
    
    from app.connectors.hl7_connector import HL7Connector
    print("✓ HL7 connector imported")
    
    from app.connectors.mqtt_connector import MQTTConnector
    print("✓ MQTT connector imported")
    
    print("\nAll imports successful!")
    
except ImportError as e:
    print(f"❌ Import error: {e}")
    import traceback
    traceback.print_exc()
except Exception as e:
    print(f"❌ Other error: {e}")
    import traceback
    traceback.print_exc()
