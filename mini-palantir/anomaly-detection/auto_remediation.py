"""
Auto-Remediation Service - Automated response to anomalies
Handles auto-remediation rules, execution, and feedback loops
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
import json

logger = structlog.get_logger()

class AutoRemediationService:
    """Auto-remediation service for automated anomaly response"""
    
    def __init__(self, database_url: str, redis_url: str):
        self.database_url = database_url
        self.redis_url = redis_url
        self.engine = None
        self.Session = None
        self.redis_client = None
        self.metadata = None
        
        # Remediation rules registry
        self.remediation_rules = {}
        
        # Remediation execution context
        self.execution_context = {}
        
    async def initialize(self):
        """Initialize the auto-remediation service"""
        try:
            # Create database engine
            self.engine = create_engine(self.database_url)
            self.Session = sessionmaker(bind=self.engine)
            self.metadata = MetaData()
            
            # Create Redis client
            self.redis_client = redis.from_url(self.redis_url)
            
            # Create tables
            await self._create_tables()
            
            # Initialize remediation rules
            await self._initialize_remediation_rules()
            
            logger.info("Auto-remediation service initialized")
            
        except Exception as e:
            logger.error("Failed to initialize auto-remediation service", error=str(e))
            raise
    
    async def _create_tables(self):
        """Create database tables for auto-remediation"""
        try:
            # Remediation rules table
            remediation_rules = Table(
                'remediation_rules',
                self.metadata,
                Column('id', UUID(as_uuid=True), primary_key=True, default=uuid.uuid4),
                Column('rule_name', String(255), nullable=False, unique=True),
                Column('anomaly_class', String(50), nullable=False),
                Column('severity_threshold', String(20), nullable=False),
                Column('conditions', JSON, nullable=False),
                Column('actions', JSON, nullable=False),
                Column('is_active', Boolean, default=True),
                Column('created_at', DateTime, default=datetime.utcnow),
                Column('updated_at', DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
            )
            
            # Remediation executions table
            remediation_executions = Table(
                'remediation_executions',
                self.metadata,
                Column('id', UUID(as_uuid=True), primary_key=True, default=uuid.uuid4),
                Column('anomaly_id', String(255), nullable=False),
                Column('rule_name', String(255), nullable=False),
                Column('status', String(50), nullable=False),  # pending, running, completed, failed, cancelled
                Column('actions_executed', JSON),
                Column('execution_result', JSON),
                Column('error_message', Text),
                Column('started_at', DateTime),
                Column('completed_at', DateTime),
                Column('created_at', DateTime, default=datetime.utcnow)
            )
            
            # Remediation feedback table
            remediation_feedback = Table(
                'remediation_feedback',
                self.metadata,
                Column('id', UUID(as_uuid=True), primary_key=True, default=uuid.uuid4),
                Column('anomaly_id', String(255), nullable=False),
                Column('rule_name', String(255), nullable=False),
                Column('feedback_type', String(50), nullable=False),  # success, failure, improvement
                Column('feedback_score', Float),  # 1-10 scale
                Column('feedback_comment', Text),
                Column('feedback_by', String(100), nullable=False),
                Column('created_at', DateTime, default=datetime.utcnow)
            )
            
            # Create tables
            self.metadata.create_all(self.engine)
            
            logger.info("Auto-remediation tables created")
            
        except Exception as e:
            logger.error("Error creating tables", error=str(e))
            raise
    
    async def _initialize_remediation_rules(self):
        """Initialize built-in remediation rules"""
        try:
            # Clinical safety remediation rules
            self.remediation_rules["clinical_safety"] = {
                "critical": [
                    {
                        "rule_name": "critical_patient_alert",
                        "conditions": {"severity": "critical", "anomaly_class": "clinical_safety"},
                        "actions": [
                            {"type": "notification", "target": "clinical_team", "priority": "critical"},
                            {"type": "workflow", "workflow_type": "critical_patient_alert"},
                            {"type": "ehr_writeback", "operation": "alert_send", "priority": "critical"}
                        ]
                    }
                ],
                "high": [
                    {
                        "rule_name": "high_patient_alert",
                        "conditions": {"severity": "high", "anomaly_class": "clinical_safety"},
                        "actions": [
                            {"type": "notification", "target": "clinical_team", "priority": "high"},
                            {"type": "workflow", "workflow_type": "patient_safety_review"},
                            {"type": "task", "task_type": "clinical_review", "priority": "high"}
                        ]
                    }
                ]
            }
            
            # Patient flow remediation rules
            self.remediation_rules["patient_flow"] = {
                "critical": [
                    {
                        "rule_name": "bed_crisis_management",
                        "conditions": {"severity": "critical", "anomaly_class": "patient_flow"},
                        "actions": [
                            {"type": "notification", "target": "operations_team", "priority": "critical"},
                            {"type": "workflow", "workflow_type": "bed_crisis_management"},
                            {"type": "task", "task_type": "bed_assignment", "priority": "critical"}
                        ]
                    }
                ],
                "high": [
                    {
                        "rule_name": "discharge_acceleration",
                        "conditions": {"severity": "high", "anomaly_class": "patient_flow"},
                        "actions": [
                            {"type": "notification", "target": "case_management", "priority": "high"},
                            {"type": "workflow", "workflow_type": "discharge_acceleration"},
                            {"type": "task", "task_type": "discharge_planning", "priority": "high"}
                        ]
                    }
                ]
            }
            
            # RCM billing remediation rules
            self.remediation_rules["rcm_billing"] = {
                "critical": [
                    {
                        "rule_name": "denial_crisis_response",
                        "conditions": {"severity": "critical", "anomaly_class": "rcm_billing"},
                        "actions": [
                            {"type": "notification", "target": "billing_team", "priority": "critical"},
                            {"type": "workflow", "workflow_type": "denial_crisis_response"},
                            {"type": "task", "task_type": "denial_appeal", "priority": "critical"}
                        ]
                    }
                ],
                "high": [
                    {
                        "rule_name": "denial_appeal_workflow",
                        "conditions": {"severity": "high", "anomaly_class": "rcm_billing"},
                        "actions": [
                            {"type": "notification", "target": "billing_team", "priority": "high"},
                            {"type": "workflow", "workflow_type": "denial_appeal_workflow"},
                            {"type": "task", "task_type": "denial_appeal", "priority": "high"}
                        ]
                    }
                ]
            }
            
            # Supply chain remediation rules
            self.remediation_rules["supply_chain"] = {
                "critical": [
                    {
                        "rule_name": "supply_shortage_crisis",
                        "conditions": {"severity": "critical", "anomaly_class": "supply_chain"},
                        "actions": [
                            {"type": "notification", "target": "supply_team", "priority": "critical"},
                            {"type": "workflow", "workflow_type": "supply_shortage_crisis"},
                            {"type": "task", "task_type": "supply_management", "priority": "critical"}
                        ]
                    }
                ],
                "high": [
                    {
                        "rule_name": "inventory_alert",
                        "conditions": {"severity": "high", "anomaly_class": "supply_chain"},
                        "actions": [
                            {"type": "notification", "target": "supply_team", "priority": "high"},
                            {"type": "workflow", "workflow_type": "inventory_alert"},
                            {"type": "task", "task_type": "procurement_workflow", "priority": "high"}
                        ]
                    }
                ]
            }
            
            logger.info("Remediation rules initialized")
            
        except Exception as e:
            logger.error("Error initializing remediation rules", error=str(e))
            raise
    
    async def check_auto_remediation(self, anomaly_class: str, severity: str, ars_score: float, 
                                   context: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Check if auto-remediation should be triggered"""
        try:
            # Get applicable rules
            rules = self.remediation_rules.get(anomaly_class, {}).get(severity, [])
            
            if not rules:
                return None
            
            # Check conditions for each rule
            for rule in rules:
                if await self._evaluate_rule_conditions(rule["conditions"], context):
                    # Execute remediation
                    remediation_result = await self._execute_remediation(rule, context)
                    return remediation_result
            
            return None
            
        except Exception as e:
            logger.error("Error checking auto-remediation", error=str(e))
            return None
    
    async def _evaluate_rule_conditions(self, conditions: Dict[str, Any], context: Dict[str, Any]) -> bool:
        """Evaluate remediation rule conditions"""
        try:
            for condition_key, condition_value in conditions.items():
                if condition_key == "severity":
                    if context.get("severity") != condition_value:
                        return False
                elif condition_key == "anomaly_class":
                    if context.get("anomaly_class") != condition_value:
                        return False
                elif condition_key == "ars_score_min":
                    if context.get("ars_score", 0) < condition_value:
                        return False
                elif condition_key == "ars_score_max":
                    if context.get("ars_score", 0) > condition_value:
                        return False
                elif condition_key == "entity_type":
                    if context.get("entity_type") != condition_value:
                        return False
                elif condition_key == "time_of_day":
                    current_hour = datetime.utcnow().hour
                    if current_hour not in condition_value:
                        return False
            
            return True
            
        except Exception as e:
            logger.error("Error evaluating rule conditions", error=str(e))
            return False
    
    async def _execute_remediation(self, rule: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:
        """Execute remediation actions"""
        try:
            remediation_id = str(uuid.uuid4())
            anomaly_id = context.get("anomaly_id", f"remediation_{uuid.uuid4().hex[:8]}")
            
            # Store remediation execution
            await self._store_remediation_execution(
                anomaly_id=anomaly_id,
                rule_name=rule["rule_name"],
                status="running"
            )
            
            # Execute actions
            executed_actions = []
            execution_results = []
            
            for action in rule["actions"]:
                try:
                    action_result = await self._execute_remediation_action(action, context)
                    executed_actions.append(action)
                    execution_results.append(action_result)
                except Exception as e:
                    logger.error(f"Error executing remediation action: {action}", error=str(e))
                    execution_results.append({
                        "action": action,
                        "status": "failed",
                        "error": str(e)
                    })
            
            # Update remediation execution
            await self._update_remediation_execution(
                anomaly_id=anomaly_id,
                status="completed",
                actions_executed=executed_actions,
                execution_result=execution_results
            )
            
            return {
                "remediation_id": remediation_id,
                "rule_name": rule["rule_name"],
                "status": "completed",
                "actions_executed": executed_actions,
                "execution_results": execution_results
            }
            
        except Exception as e:
            logger.error("Error executing remediation", error=str(e))
            return {
                "remediation_id": str(uuid.uuid4()),
                "rule_name": rule["rule_name"],
                "status": "failed",
                "error": str(e)
            }
    
    async def _execute_remediation_action(self, action: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:
        """Execute individual remediation action"""
        try:
            action_type = action.get("type")
            
            if action_type == "notification":
                return await self._execute_notification_action(action, context)
            elif action_type == "workflow":
                return await self._execute_workflow_action(action, context)
            elif action_type == "task":
                return await self._execute_task_action(action, context)
            elif action_type == "ehr_writeback":
                return await self._execute_ehr_writeback_action(action, context)
            else:
                return {
                    "action": action,
                    "status": "skipped",
                    "reason": f"Unknown action type: {action_type}"
                }
                
        except Exception as e:
            logger.error("Error executing remediation action", error=str(e))
            return {
                "action": action,
                "status": "failed",
                "error": str(e)
            }
    
    async def _execute_notification_action(self, action: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:
        """Execute notification action"""
        try:
            # This would integrate with notification service
            # For now, return a placeholder result
            return {
                "action": action,
                "status": "completed",
                "result": {
                    "notification_id": f"notification_{uuid.uuid4().hex[:8]}",
                    "target": action.get("target"),
                    "priority": action.get("priority"),
                    "message": f"Anomaly detected: {context.get('anomaly_class', 'unknown')}"
                }
            }
            
        except Exception as e:
            logger.error("Error executing notification action", error=str(e))
            return {
                "action": action,
                "status": "failed",
                "error": str(e)
            }
    
    async def _execute_workflow_action(self, action: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:
        """Execute workflow action"""
        try:
            # This would integrate with workflow service
            # For now, return a placeholder result
            return {
                "action": action,
                "status": "completed",
                "result": {
                    "workflow_id": f"workflow_{uuid.uuid4().hex[:8]}",
                    "workflow_type": action.get("workflow_type"),
                    "entity_id": context.get("entity_id"),
                    "entity_type": context.get("entity_type")
                }
            }
            
        except Exception as e:
            logger.error("Error executing workflow action", error=str(e))
            return {
                "action": action,
                "status": "failed",
                "error": str(e)
            }
    
    async def _execute_task_action(self, action: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:
        """Execute task action"""
        try:
            # This would integrate with task manager
            # For now, return a placeholder result
            return {
                "action": action,
                "status": "completed",
                "result": {
                    "task_id": f"task_{uuid.uuid4().hex[:8]}",
                    "task_type": action.get("task_type"),
                    "priority": action.get("priority"),
                    "entity_id": context.get("entity_id"),
                    "entity_type": context.get("entity_type")
                }
            }
            
        except Exception as e:
            logger.error("Error executing task action", error=str(e))
            return {
                "action": action,
                "status": "failed",
                "error": str(e)
            }
    
    async def _execute_ehr_writeback_action(self, action: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:
        """Execute EHR writeback action"""
        try:
            # This would integrate with EHR adapter service
            # For now, return a placeholder result
            return {
                "action": action,
                "status": "completed",
                "result": {
                    "writeback_id": f"writeback_{uuid.uuid4().hex[:8]}",
                    "operation": action.get("operation"),
                    "priority": action.get("priority"),
                    "entity_id": context.get("entity_id"),
                    "entity_type": context.get("entity_type")
                }
            }
            
        except Exception as e:
            logger.error("Error executing EHR writeback action", error=str(e))
            return {
                "action": action,
                "status": "failed",
                "error": str(e)
            }
    
    async def _store_remediation_execution(self, anomaly_id: str, rule_name: str, status: str):
        """Store remediation execution in database"""
        try:
            with self.Session() as session:
                insert_query = text("""
                    INSERT INTO remediation_executions (
                        anomaly_id, rule_name, status, started_at
                    ) VALUES (
                        :anomaly_id, :rule_name, :status, :started_at
                    )
                """)
                
                session.execute(insert_query, {
                    "anomaly_id": anomaly_id,
                    "rule_name": rule_name,
                    "status": status,
                    "started_at": datetime.utcnow()
                })
                
                session.commit()
                
        except Exception as e:
            logger.error("Error storing remediation execution", error=str(e))
    
    async def _update_remediation_execution(self, anomaly_id: str, status: str, 
                                          actions_executed: List[Dict[str, Any]] = None,
                                          execution_result: List[Dict[str, Any]] = None,
                                          error_message: str = None):
        """Update remediation execution in database"""
        try:
            with self.Session() as session:
                update_query = text("""
                    UPDATE remediation_executions
                    SET status = :status, actions_executed = :actions_executed,
                        execution_result = :execution_result, error_message = :error_message,
                        completed_at = CASE WHEN :status IN ('completed', 'failed', 'cancelled') THEN NOW() ELSE completed_at END
                    WHERE anomaly_id = :anomaly_id
                """)
                
                session.execute(update_query, {
                    "anomaly_id": anomaly_id,
                    "status": status,
                    "actions_executed": actions_executed,
                    "execution_result": execution_result,
                    "error_message": error_message
                })
                
                session.commit()
                
        except Exception as e:
            logger.error("Error updating remediation execution", error=str(e))
    
    async def perform_remediation(self, anomaly_id: str, remediation_type: str, 
                                parameters: Dict[str, Any]) -> Dict[str, Any]:
        """Perform manual remediation"""
        try:
            # This would implement manual remediation logic
            # For now, return a placeholder result
            return {
                "remediation_id": str(uuid.uuid4()),
                "anomaly_id": anomaly_id,
                "remediation_type": remediation_type,
                "status": "completed",
                "message": "Manual remediation completed successfully",
                "parameters": parameters
            }
            
        except Exception as e:
            logger.error("Error performing manual remediation", error=str(e))
            return {
                "remediation_id": str(uuid.uuid4()),
                "anomaly_id": anomaly_id,
                "remediation_type": remediation_type,
                "status": "failed",
                "error": str(e)
            }
    
    async def submit_feedback(self, anomaly_id: str, rule_name: str, feedback_type: str,
                            feedback_score: float, feedback_comment: str, feedback_by: str):
        """Submit feedback for remediation"""
        try:
            with self.Session() as session:
                insert_query = text("""
                    INSERT INTO remediation_feedback (
                        anomaly_id, rule_name, feedback_type, feedback_score,
                        feedback_comment, feedback_by
                    ) VALUES (
                        :anomaly_id, :rule_name, :feedback_type, :feedback_score,
                        :feedback_comment, :feedback_by
                    )
                """)
                
                session.execute(insert_query, {
                    "anomaly_id": anomaly_id,
                    "rule_name": rule_name,
                    "feedback_type": feedback_type,
                    "feedback_score": feedback_score,
                    "feedback_comment": feedback_comment,
                    "feedback_by": feedback_by
                })
                
                session.commit()
                
            logger.info("Remediation feedback submitted", anomaly_id=anomaly_id, feedback_type=feedback_type)
            
        except Exception as e:
            logger.error("Error submitting feedback", error=str(e))
            raise
    
    async def get_metrics(self) -> Dict[str, Any]:
        """Get auto-remediation metrics"""
        try:
            with self.Session() as session:
                # Get remediation execution counts
                execution_query = text("""
                    SELECT 
                        COUNT(*) as total_executions,
                        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_executions,
                        COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_executions,
                        COUNT(CASE WHEN status = 'running' THEN 1 END) as running_executions,
                        COUNT(CASE WHEN created_at >= NOW() - INTERVAL '24 hours' THEN 1 END) as executions_24h
                    FROM remediation_executions
                """)
                
                execution_stats = session.execute(execution_query).fetchone()
                
                # Get feedback statistics
                feedback_query = text("""
                    SELECT 
                        COUNT(*) as total_feedback,
                        AVG(feedback_score) as avg_feedback_score,
                        COUNT(CASE WHEN feedback_type = 'success' THEN 1 END) as success_feedback,
                        COUNT(CASE WHEN feedback_type = 'failure' THEN 1 END) as failure_feedback
                    FROM remediation_feedback
                """)
                
                feedback_stats = session.execute(feedback_query).fetchone()
                
                # Get rule counts
                rule_query = text("""
                    SELECT 
                        COUNT(*) as total_rules,
                        COUNT(CASE WHEN is_active = true THEN 1 END) as active_rules
                    FROM remediation_rules
                """)
                
                rule_stats = session.execute(rule_query).fetchone()
                
                return {
                    "executions": {
                        "total": execution_stats[0] if execution_stats[0] else 0,
                        "completed": execution_stats[1] if execution_stats[1] else 0,
                        "failed": execution_stats[2] if execution_stats[2] else 0,
                        "running": execution_stats[3] if execution_stats[3] else 0,
                        "last_24h": execution_stats[4] if execution_stats[4] else 0,
                        "success_rate": (execution_stats[1] / execution_stats[0] * 100) if execution_stats[0] > 0 else 0
                    },
                    "feedback": {
                        "total": feedback_stats[0] if feedback_stats[0] else 0,
                        "avg_score": float(feedback_stats[1]) if feedback_stats[1] else 0.0,
                        "success": feedback_stats[2] if feedback_stats[2] else 0,
                        "failure": feedback_stats[3] if feedback_stats[3] else 0
                    },
                    "rules": {
                        "total": rule_stats[0] if rule_stats[0] else 0,
                        "active": rule_stats[1] if rule_stats[1] else 0
                    }
                }
                
        except Exception as e:
            logger.error("Error getting metrics", error=str(e))
            return {}
    
    async def close(self):
        """Close the auto-remediation service"""
        if self.engine:
            self.engine.dispose()
        if self.redis_client:
            self.redis_client.close()
        logger.info("Auto-remediation service closed")
