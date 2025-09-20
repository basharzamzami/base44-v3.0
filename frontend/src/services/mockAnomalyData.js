// Mock data generator for anomaly detection system
import { anomalyDetectionApi } from './anomalyDetectionApi';

class MockAnomalyDataGenerator {
  constructor() {
    this.anomalyCounter = 0;
    this.taskCounter = 0;
    this.notificationCounter = 0;
    this.isGenerating = false;
    this.intervalId = null;
    this.dataQuality = 0.95;
    this.seasonality = true;
    this.trends = {};
    this.correlations = {};
    this.performanceMetrics = {
      generationSpeed: 0,
      dataConsistency: 0,
      realismScore: 0
    };
  }

  // Generate realistic healthcare anomaly scenarios
  generateRealisticAnomalies() {
    const scenarios = [
      // Clinical Safety Anomalies
      {
        anomaly_class: 'clinical_safety',
        detector: 'vitals_zscore',
        severity: 'critical',
        ars: 92.5,
        scenario: 'Sepsis Risk - Patient 001',
        description: 'Heart rate spike detected: 145 bpm (normal: 72 bpm)',
        expected_impact: { dollars: 0, patient_risk_level: 'high', compliance: false },
        input_features: {
          heart_rate: 145,
          hr_mean_6h: 72,
          hr_std_6h: 8,
          temperature: 101.2,
          bp_systolic: 95,
          bp_diastolic: 60,
          resp_rate: 28,
          o2_sat: 88
        },
        patient_context: {
          patient_id: 'P001',
          name: 'Sarah Johnson',
          age: 67,
          room: 'ICU-3',
          diagnosis: 'Post-surgical infection',
          attending_physician: 'Dr. Martinez'
        }
      },
      {
        anomaly_class: 'clinical_safety',
        detector: 'clinical_multivariate',
        severity: 'high',
        ars: 78.3,
        scenario: 'Medication Error Pattern',
        description: 'Unusual medication administration pattern detected',
        expected_impact: { dollars: 2500, patient_risk_level: 'high', compliance: true },
        input_features: {
          medication_dose: 2.5,
          normal_dose: 1.0,
          time_since_last_dose: 2,
          patient_weight: 65,
          creatinine_level: 1.8
        },
        patient_context: {
          patient_id: 'P002',
          name: 'Robert Chen',
          age: 45,
          room: 'Med-7',
          diagnosis: 'Hypertension',
          attending_physician: 'Dr. Williams'
        }
      },

      // RCM/Billing Anomalies
      {
        anomaly_class: 'rcm_billing',
        detector: 'duplicate_claim_rule',
        severity: 'critical',
        ars: 95.0,
        scenario: 'Duplicate Claims Flood',
        description: '8 identical claims submitted for same procedure',
        expected_impact: { dollars: 24000, patient_risk_level: 'low', compliance: true },
        input_features: {
          duplicate_count: 8,
          claim_amount: 3000,
          payer_id: 'BLUE_CROSS_001',
          procedure_code: '99213',
          service_date: '2024-01-15'
        },
        billing_context: {
          provider: 'Metro General Hospital',
          department: 'Emergency Medicine',
          coder: 'Jennifer Lee',
          denial_risk: 0.85
        }
      },
      {
        anomaly_class: 'rcm_billing',
        detector: 'financial_multivariate',
        severity: 'high',
        ars: 82.1,
        scenario: 'Unusual Denial Pattern',
        description: 'Medicare denial rate spiked to 23% (normal: 8%)',
        expected_impact: { dollars: 45000, patient_risk_level: 'low', compliance: true },
        input_features: {
          denial_rate: 0.23,
          normal_denial_rate: 0.08,
          claims_volume: 156,
          payer_type: 'medicare',
          coding_complexity: 0.75
        },
        billing_context: {
          department: 'Cardiology',
          coder: 'Michael Rodriguez',
          appeal_success_rate: 0.68
        }
      },

      // Patient Flow Anomalies
      {
        anomaly_class: 'patient_flow',
        detector: 'ed_boarding_spike',
        severity: 'high',
        ars: 88.7,
        scenario: 'ED Boarding Crisis',
        description: 'Average boarding time: 6.2 hours (normal: 2.1 hours)',
        expected_impact: { dollars: 18600, patient_risk_level: 'medium', compliance: false },
        input_features: {
          boarding_time_minutes: 372,
          percentile_95: 180,
          historical_avg: 126,
          capacity_utilization: 0.94,
          discharge_delay_hours: 3.2
        },
        flow_context: {
          ed_volume: 45,
          available_beds: 3,
          discharge_coordinator: 'Lisa Park',
          bed_manager: 'Tom Wilson'
        }
      },
      {
        anomaly_class: 'patient_flow',
        detector: 'or_delay_detector',
        severity: 'medium',
        ars: 65.4,
        scenario: 'OR Start Time Delays',
        description: 'Average OR delay: 45 minutes (normal: 15 minutes)',
        expected_impact: { dollars: 12000, patient_risk_level: 'medium', compliance: false },
        input_features: {
          or_delay_minutes: 45,
          normal_delay: 15,
          cases_delayed: 8,
          surgeon_availability: 0.7
        },
        or_context: {
          surgeon: 'Dr. Anderson',
          procedure: 'Laparoscopic Cholecystectomy',
          anesthesiologist: 'Dr. Kim'
        }
      },

      // Supply Chain Anomalies
      {
        anomaly_class: 'supply_chain',
        detector: 'sku_burn_spike',
        severity: 'high',
        ars: 76.8,
        scenario: 'Critical Supply Shortage',
        description: 'Surgical gloves consumption 3.2x normal rate',
        expected_impact: { dollars: 8500, patient_risk_level: 'high', compliance: false },
        input_features: {
          sku: 'GLOVES_SURGICAL_MED',
          current_usage: 320,
          historical_mean: 100,
          historical_std: 25,
          days_of_inventory: 2.1,
          reorder_point: 7
        },
        supply_context: {
          supplier: 'MedSupply Corp',
          lead_time_days: 14,
          emergency_supplier: 'QuickMed Inc',
          cost_per_unit: 2.50
        }
      },
      {
        anomaly_class: 'supply_chain',
        detector: 'negative_inventory_rule',
        severity: 'medium',
        ars: 58.2,
        scenario: 'Inventory Discrepancy',
        description: 'Negative quantity detected: -15 units',
        expected_impact: { dollars: 375, patient_risk_level: 'low', compliance: true },
        input_features: {
          sku: 'SYRINGE_10ML',
          quantity: -15,
          location: 'Pharmacy_A',
          last_transaction: '2024-01-15T14:30:00Z'
        },
        supply_context: {
          expected_quantity: 45,
          last_count: '2024-01-14T08:00:00Z',
          inventory_manager: 'Maria Santos'
        }
      },

      // Security Anomalies
      {
        anomaly_class: 'security',
        detector: 'access_pattern_analyzer',
        severity: 'critical',
        ars: 94.2,
        scenario: 'Suspicious PHI Access',
        description: 'User accessed 150+ patient records in 2 hours',
        expected_impact: { dollars: 0, patient_risk_level: 'high', compliance: true },
        input_features: {
          access_frequency: 150,
          time_window_hours: 2,
          unusual_hours: true,
          data_export_volume: 2500,
          failed_login_attempts: 3
        },
        security_context: {
          user_id: 'nurse_jenny_001',
          department: 'Emergency',
          access_level: 'nurse',
          last_training: '2023-06-15'
        }
      },

      // Integration Anomalies
      {
        anomaly_class: 'integration',
        detector: 'connector_health_monitor',
        severity: 'high',
        ars: 81.5,
        scenario: 'Epic Connector Degradation',
        description: 'Epic API latency increased to 8.5s (normal: 1.2s)',
        expected_impact: { dollars: 5000, patient_risk_level: 'medium', compliance: false },
        input_features: {
          connector_name: 'epic_connector',
          latency_p95: 8.5,
          normal_latency: 1.2,
          error_rate: 0.15,
          throughput_drop: 0.4
        },
        integration_context: {
          epic_version: '2023.1',
          last_sync: '2024-01-15T13:45:00Z',
          sync_frequency: '5min',
          engineer: 'Alex Chen'
        }
      }
    ];

    return scenarios.map((scenario, index) => ({
      anomaly_id: `anom-${Date.now()}-${String(index).padStart(3, '0')}`,
      detector: scenario.detector,
      detector_version: '1.2.0',
      ars: scenario.ars,
      severity: scenario.severity,
      anomaly_class: scenario.anomaly_class,
      expected_impact: scenario.expected_impact,
      input_features_snapshot: scenario.input_features,
      top_contributors: this.generateTopContributors(scenario.input_features),
      provenance: [{
        system: this.getSystemName(scenario.anomaly_class),
        event_id: `evt-${Date.now()}-${index}`,
        ts: new Date().toISOString()
      }],
      created_ts: new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000).toISOString(),
      status: this.getRandomStatus(),
      assigned_to: Math.random() > 0.6 ? this.getRandomUser() : null,
      links: this.generateLinks(scenario),
      scenario: scenario.scenario,
      description: scenario.description,
      context: scenario[`${scenario.anomaly_class}_context`] || scenario.patient_context || scenario.billing_context || scenario.flow_context || scenario.supply_context || scenario.security_context || scenario.integration_context
    }));
  }

  generateTopContributors(features) {
    const featureNames = Object.keys(features);
    return featureNames.slice(0, 3).map((feature, index) => ({
      feature: feature,
      contribution: Math.max(0.1, 1.0 - (index * 0.3) + Math.random() * 0.2)
    }));
  }

  getSystemName(anomalyClass) {
    const systems = {
      clinical_safety: 'vitals_monitor',
      rcm_billing: 'billing_system',
      patient_flow: 'ed_tracking',
      supply_chain: 'inventory_system',
      security: 'audit_system',
      integration: 'connector_monitor'
    };
    return systems[anomalyClass] || 'unknown_system';
  }

  getRandomStatus() {
    const statuses = ['open', 'assigned', 'in_progress', 'resolved'];
    const weights = [0.3, 0.2, 0.3, 0.2];
    return this.weightedRandom(statuses, weights);
  }

  getRandomUser() {
    const users = [
      'dr_martinez',
      'nurse_sarah',
      'coder_jennifer',
      'bed_manager_tom',
      'supply_maria',
      'security_alex',
      'admin_lisa'
    ];
    return users[Math.floor(Math.random() * users.length)];
  }

  weightedRandom(items, weights) {
    const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
    let random = Math.random() * totalWeight;
    
    for (let i = 0; i < items.length; i++) {
      random -= weights[i];
      if (random <= 0) {
        return items[i];
      }
    }
    return items[items.length - 1];
  }

  generateLinks(scenario) {
    const baseLinks = {
      patient_summary: `/patients/${scenario.patient_context?.patient_id || 'unknown'}`,
      details: `/anomalies/${scenario.anomaly_id}`,
      ml_explanation: `/ml/explain?detector=${scenario.detector}`
    };

    if (scenario.anomaly_class === 'clinical_safety') {
      baseLinks.vitals_trend = `/patients/${scenario.patient_context?.patient_id}/vitals`;
      baseLinks.clinical_notes = `/patients/${scenario.patient_context?.patient_id}/notes`;
    } else if (scenario.anomaly_class === 'rcm_billing') {
      baseLinks.claim_details = `/claims/${scenario.input_features.claim_amount}`;
      baseLinks.appeal_packet = `/appeals/generate?anomaly=${scenario.anomaly_id}`;
    } else if (scenario.anomaly_class === 'patient_flow') {
      baseLinks.ed_dashboard = '/ed/dashboard';
      baseLinks.bed_management = '/capacity/beds';
    } else if (scenario.anomaly_class === 'supply_chain') {
      baseLinks.sku_details = `/inventory/sku/${scenario.input_features.sku}`;
      baseLinks.reorder_analysis = `/supply-chain/reorder?sku=${scenario.input_features.sku}`;
    }

    return baseLinks;
  }

  // Generate realistic notifications
  generateNotifications() {
    const notificationTypes = [
      {
        type: 'critical_alert',
        title: '🚨 Critical Anomaly Detected',
        message: 'Sepsis risk detected for Patient Sarah Johnson (ICU-3)',
        priority: 'high',
        timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
        action_required: true,
        category: 'clinical_safety'
      },
      {
        type: 'financial_alert',
        title: '💰 Revenue Impact Alert',
        message: 'Duplicate claims detected: $24,000 potential loss',
        priority: 'high',
        timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
        action_required: true,
        category: 'rcm_billing'
      },
      {
        type: 'operational_alert',
        title: '🏥 ED Boarding Crisis',
        message: 'Average boarding time: 6.2 hours (normal: 2.1 hours)',
        priority: 'medium',
        timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
        action_required: true,
        category: 'patient_flow'
      },
      {
        type: 'supply_alert',
        title: '📦 Supply Shortage Warning',
        message: 'Surgical gloves: 2.1 days remaining (reorder point: 7 days)',
        priority: 'medium',
        timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
        action_required: true,
        category: 'supply_chain'
      },
      {
        type: 'security_alert',
        title: '🔒 Security Investigation Required',
        message: 'Suspicious PHI access pattern detected',
        priority: 'critical',
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        action_required: true,
        category: 'security'
      },
      {
        type: 'system_alert',
        title: '⚙️ Integration Issue',
        message: 'Epic connector latency increased to 8.5s',
        priority: 'medium',
        timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
        action_required: false,
        category: 'integration'
      },
      {
        type: 'task_assigned',
        title: '📋 New Task Assigned',
        message: 'Review clinical safety anomaly for Patient Robert Chen',
        priority: 'high',
        timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
        action_required: true,
        category: 'task_management'
      },
      {
        type: 'sla_warning',
        title: '⏰ SLA Warning',
        message: 'Task "Review duplicate claims" due in 30 minutes',
        priority: 'medium',
        timestamp: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
        action_required: true,
        category: 'task_management'
      },
      {
        type: 'auto_remediation',
        title: '🤖 Auto-Remediation Applied',
        message: 'Inventory discrepancy automatically corrected',
        priority: 'low',
        timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
        action_required: false,
        category: 'supply_chain'
      },
      {
        type: 'model_update',
        title: '🧠 Model Updated',
        message: 'Sepsis risk model retrained with 95.2% accuracy',
        priority: 'low',
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        action_required: false,
        category: 'ml_ops'
      }
    ];

    return notificationTypes.map((notification, index) => ({
      id: `notif-${Date.now()}-${index}`,
      ...notification,
      read: Math.random() > 0.7,
      dismissed: Math.random() > 0.9
    }));
  }

  // Generate realistic tasks
  generateRealisticTasks() {
    const taskTemplates = [
      {
        type: 'clinical_review',
        priority: 'critical',
        description: 'Review sepsis risk alert for Patient Sarah Johnson',
        actions: [
          { type: 'review_patient', details: 'Review vital signs and clinical notes' },
          { type: 'notify_physician', details: 'Notify Dr. Martinez immediately' },
          { type: 'update_care_plan', details: 'Update patient care plan if needed' }
        ],
        sla_hours: 0.5,
        context: {
          patient_id: 'P001',
          patient_name: 'Sarah Johnson',
          room: 'ICU-3',
          attending_physician: 'Dr. Martinez'
        }
      },
      {
        type: 'financial_analysis',
        priority: 'high',
        description: 'Investigate duplicate claims for procedure 99213',
        actions: [
          { type: 'review_claims', details: 'Review all 8 duplicate claims' },
          { type: 'check_coding', details: 'Verify procedure codes and modifiers' },
          { type: 'prepare_appeal', details: 'Prepare appeal documentation' }
        ],
        sla_hours: 4,
        context: {
          claim_amount: 24000,
          payer: 'Blue Cross',
          procedure_code: '99213',
          coder: 'Jennifer Lee'
        }
      },
      {
        type: 'operational_response',
        priority: 'high',
        description: 'Address ED boarding crisis - 6.2 hour average',
        actions: [
          { type: 'check_bed_availability', details: 'Check available beds and assignments' },
          { type: 'coordinate_discharge', details: 'Coordinate patient discharge process' },
          { type: 'update_schedule', details: 'Update OR and procedure schedule' }
        ],
        sla_hours: 2,
        context: {
          boarding_time: 372,
          ed_volume: 45,
          available_beds: 3,
          discharge_coordinator: 'Lisa Park'
        }
      },
      {
        type: 'supply_chain_action',
        priority: 'high',
        description: 'Handle surgical gloves shortage - 2.1 days remaining',
        actions: [
          { type: 'check_inventory', details: 'Verify current inventory levels' },
          { type: 'create_reorder', details: 'Create emergency purchase order' },
          { type: 'notify_supplier', details: 'Contact emergency supplier' }
        ],
        sla_hours: 8,
        context: {
          sku: 'GLOVES_SURGICAL_MED',
          days_remaining: 2.1,
          reorder_point: 7,
          supplier: 'MedSupply Corp'
        }
      },
      {
        type: 'security_investigation',
        priority: 'critical',
        description: 'Investigate suspicious PHI access pattern',
        actions: [
          { type: 'investigate_access', details: 'Review access logs and patterns' },
          { type: 'check_user_activity', details: 'Analyze user behavior' },
          { type: 'notify_security', details: 'Escalate to security team' }
        ],
        sla_hours: 0.5,
        context: {
          user_id: 'nurse_jenny_001',
          access_count: 150,
          time_window: '2 hours',
          department: 'Emergency'
        }
      },
      {
        type: 'integration_fix',
        priority: 'high',
        description: 'Fix Epic connector latency issue - 8.5s response time',
        actions: [
          { type: 'check_connector', details: 'Review connector logs and status' },
          { type: 'restart_service', details: 'Restart integration service' },
          { type: 'verify_data_flow', details: 'Verify data synchronization' }
        ],
        sla_hours: 4,
        context: {
          connector: 'epic_connector',
          latency: 8.5,
          normal_latency: 1.2,
          engineer: 'Alex Chen'
        }
      }
    ];

    return taskTemplates.map((template, index) => {
      const createdTs = new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000);
      const dueTs = new Date(createdTs.getTime() + template.sla_hours * 60 * 60 * 1000);
      const isOverdue = dueTs < new Date();
      const isCompleted = Math.random() > 0.6;
      
      return {
        task_id: `task-${Date.now()}-${String(index).padStart(3, '0')}`,
        anomaly_id: `anom-${Date.now()}-${index}`,
        task_type: template.type,
        priority: template.priority,
        assigned_to: isCompleted ? this.getRandomUser() : (Math.random() > 0.3 ? this.getRandomUser() : null),
        created_ts: createdTs.toISOString(),
        due_ts: dueTs.toISOString(),
        status: isCompleted ? 'completed' : (isOverdue ? 'overdue' : this.getRandomStatus()),
        description: template.description,
        actions: template.actions,
        context: template.context,
        sla_hours: template.sla_hours,
        auto_remediation: template.type === 'supply_chain_action' && Math.random() > 0.5,
        completed_ts: isCompleted ? new Date(createdTs.getTime() + Math.random() * (dueTs.getTime() - createdTs.getTime())).toISOString() : null,
        resolution_notes: isCompleted ? this.generateResolutionNotes(template.type) : null
      };
    });
  }

  generateResolutionNotes(taskType) {
    const resolutionTemplates = {
      clinical_review: [
        'Patient condition stabilized after medication adjustment',
        'False positive - patient vitals returned to normal range',
        'Escalated to ICU team for further monitoring'
      ],
      financial_analysis: [
        'Claims reviewed and duplicates identified - appeal submitted',
        'Coding error corrected and claims resubmitted',
        'False positive - claims were legitimate but similar'
      ],
      operational_response: [
        'Additional discharge coordinator assigned - boarding time reduced',
        'Bed management system updated - capacity optimized',
        'Temporary surge protocol activated'
      ],
      supply_chain_action: [
        'Emergency order placed with 24-hour delivery',
        'Inventory levels corrected and reorder point updated',
        'Alternative supplier contacted for backup'
      ],
      security_investigation: [
        'User access pattern reviewed - legitimate clinical need confirmed',
        'Security training scheduled for user',
        'Access permissions reviewed and updated'
      ],
      integration_fix: [
        'Connector service restarted - latency returned to normal',
        'API timeout settings adjusted',
        'Epic system maintenance completed'
      ]
    };

    const templates = resolutionTemplates[taskType] || ['Task completed successfully'];
    return templates[Math.floor(Math.random() * templates.length)];
  }

  // Generate realistic metrics
  generateRealisticMetrics() {
    return {
      detection_metrics: {
        total_anomalies: 247,
        anomalies_by_class: {
          clinical_safety: 68,
          rcm_billing: 52,
          patient_flow: 41,
          supply_chain: 38,
          identity_data_quality: 24,
          integration: 15,
          security: 9
        },
        anomalies_by_severity: {
          critical: 23,
          high: 67,
          medium: 98,
          low: 59
        },
        detection_performance: {
          precision_at_10: 0.847,
          recall_at_10: 0.782,
          false_positive_rate: 0.123,
          time_to_detect_median_minutes: 2.3,
          time_to_resolve_median_hours: 4.1
        },
        fp_budget_utilization: {
          critical: { used: 18, budget: 30, utilization_pct: 60.0 },
          high: { used: 67, budget: 100, utilization_pct: 67.0 },
          medium: { used: 98, budget: 500, utilization_pct: 19.6 },
          low: { used: 59, budget: 1000, utilization_pct: 5.9 }
        }
      },
      task_metrics: {
        total_tasks: 156,
        active_tasks: 34,
        completed_tasks: 122,
        overdue_tasks: 7,
        sla_compliance: 87.5,
        tasks_by_priority: {
          critical: 12,
          high: 45,
          medium: 67,
          low: 32
        },
        tasks_by_type: {
          clinical_review: 28,
          financial_analysis: 35,
          operational_response: 25,
          security_investigation: 8,
          data_quality_fix: 18,
          supply_chain_action: 22,
          integration_fix: 20
        },
        avg_resolution_time_hours: 6.2
      },
      business_impact: {
        revenue_recovered: 125000,
        adverse_events_prevented: 12,
        operational_efficiency_gained: 0.15,
        compliance_incidents_avoided: 3,
        cost_savings: 45000
      }
    };
  }

  // Generate fake messages for chat/communication
  generateFakeMessages() {
    return [
      {
        id: 'msg-001',
        sender: 'Dr. Martinez',
        timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
        message: 'Thanks for the sepsis alert. Patient Sarah is responding well to treatment.',
        type: 'clinical',
        priority: 'normal'
      },
      {
        id: 'msg-002',
        sender: 'Jennifer Lee (Coder)',
        timestamp: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
        message: 'Duplicate claims issue resolved. Appeal submitted for $24K recovery.',
        type: 'financial',
        priority: 'high'
      },
      {
        id: 'msg-003',
        sender: 'Tom Wilson (Bed Manager)',
        timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
        message: 'ED boarding time down to 3.2 hours. Additional discharge coordinator helped.',
        type: 'operational',
        priority: 'normal'
      },
      {
        id: 'msg-004',
        sender: 'Maria Santos (Supply Chain)',
        timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
        message: 'Emergency gloves order placed. 2-day delivery confirmed.',
        type: 'supply',
        priority: 'high'
      },
      {
        id: 'msg-005',
        sender: 'Alex Chen (IT)',
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        message: 'Epic connector fixed. Latency back to 1.1s. Monitoring continues.',
        type: 'technical',
        priority: 'normal'
      },
      {
        id: 'msg-006',
        sender: 'System Alert',
        timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
        message: 'Auto-remediation applied: Inventory discrepancy corrected automatically.',
        type: 'system',
        priority: 'low'
      }
    ];
  }

  // Start/stop mock data generation
  startMockDataGeneration(intervalMs = 30000) {
    if (this.isGenerating) return;
    
    this.isGenerating = true;
    this.intervalId = setInterval(() => {
      this.generateNewAnomaly();
    }, intervalMs);
  }

  stopMockDataGeneration() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isGenerating = false;
  }

  generateNewAnomaly() {
    const newAnomalies = this.generateRealisticAnomalies().slice(0, 1);
    // In a real app, this would trigger a callback to update the UI
    console.log('New anomaly generated:', newAnomalies[0]);
    return newAnomalies[0];
  }

  // Get all mock data
  getAllMockData() {
    return {
      anomalies: this.generateRealisticAnomalies(),
      tasks: this.generateRealisticTasks(),
      notifications: this.generateNotifications(),
      messages: this.generateFakeMessages(),
      metrics: this.generateRealisticMetrics()
    };
  }
}

export const mockAnomalyDataGenerator = new MockAnomalyDataGenerator();
