const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

class AnomalyDetectionApi {
  constructor() {
    this.baseUrl = `${API_BASE_URL}/api/anomaly-detection`;
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`API request failed: ${endpoint}`, error);
      throw error;
    }
  }

  // Anomaly Detection
  async getStatus() {
    return this.request('/status');
  }

  async detectAnomalies(dataStream, detectorName = null) {
    return this.request('/detect', {
      method: 'POST',
      body: JSON.stringify({
        data_stream: dataStream,
        detector_name: detectorName
      }),
    });
  }

  async getAnomalies(filters = {}) {
    const params = new URLSearchParams();
    
    if (filters.anomaly_class) params.append('anomaly_class', filters.anomaly_class);
    if (filters.severity) params.append('severity', filters.severity);
    if (filters.status) params.append('status', filters.status);
    if (filters.limit) params.append('limit', filters.limit);
    if (filters.offset) params.append('offset', filters.offset);

    const queryString = params.toString();
    const endpoint = queryString ? `/anomalies?${queryString}` : '/anomalies';
    
    return this.request(endpoint);
  }

  async getAnomalyDetails(anomalyId) {
    return this.request(`/anomalies/${anomalyId}`);
  }

  async explainAnomaly(anomalyId) {
    return this.request(`/explain/${anomalyId}`);
  }

  async addFeedback(feedbackData) {
    return this.request('/feedback', {
      method: 'POST',
      body: JSON.stringify(feedbackData),
    });
  }

  // Task Management
  async triageAnomaly(anomaly) {
    return this.request('/triage', {
      method: 'POST',
      body: JSON.stringify(anomaly),
    });
  }

  async getTasks(filters = {}) {
    const params = new URLSearchParams();
    
    if (filters.assigned_to) params.append('assigned_to', filters.assigned_to);
    if (filters.status) params.append('status', filters.status);
    if (filters.priority) params.append('priority', filters.priority);
    if (filters.task_type) params.append('task_type', filters.task_type);

    const queryString = params.toString();
    const endpoint = queryString ? `/tasks?${queryString}` : '/tasks';
    
    return this.request(endpoint);
  }

  async assignTask(taskId, assignedTo) {
    return this.request('/tasks/assign', {
      method: 'POST',
      body: JSON.stringify({
        task_id: taskId,
        assigned_to: assignedTo
      }),
    });
  }

  async updateTaskStatus(taskId, status, resolutionNotes = null) {
    return this.request('/tasks/status', {
      method: 'POST',
      body: JSON.stringify({
        task_id: taskId,
        status: status,
        resolution_notes: resolutionNotes
      }),
    });
  }

  async getOverdueTasks() {
    return this.request('/overdue-tasks');
  }

  // Metrics and Analytics
  async getMetrics() {
    return this.request('/metrics');
  }

  // Detector Management
  async getDetectors() {
    return this.request('/detectors');
  }

  async testDetector(detectorName, testData) {
    return this.request(`/detectors/${detectorName}/test`, {
      method: 'POST',
      body: JSON.stringify(testData),
    });
  }

  // Model Calibration
  async calibrateModels(trainingData) {
    return this.request('/calibrate', {
      method: 'POST',
      body: JSON.stringify(trainingData),
    });
  }

  // Mock data generation for testing
  generateMockDataStream(eventCount = 10) {
    const eventTypes = [
      'vital_signs',
      'claim_submitted',
      'inventory_update',
      'patient_created',
      'ed_discharge',
      'inventory_consumption'
    ];

    const dataStream = [];
    
    for (let i = 0; i < eventCount; i++) {
      const eventType = eventTypes[Math.floor(Math.random() * eventTypes.length)];
      const timestamp = new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000).toISOString();
      
      let data = {};
      
      switch (eventType) {
        case 'vital_signs':
          data = {
            patient_id: `patient-${Math.floor(Math.random() * 100)}`,
            heart_rate: 60 + Math.random() * 40,
            bp_systolic: 100 + Math.random() * 40,
            bp_diastolic: 60 + Math.random() * 20,
            temperature: 97 + Math.random() * 4,
            resp_rate: 12 + Math.random() * 8,
            o2_sat: 95 + Math.random() * 5
          };
          break;
          
        case 'claim_submitted':
          data = {
            claim_id: `claim-${Math.floor(Math.random() * 1000)}`,
            patient_id: `patient-${Math.floor(Math.random() * 100)}`,
            payer_id: `payer-${Math.floor(Math.random() * 10)}`,
            claim_amount: 100 + Math.random() * 5000,
            provider_specialty: ['cardiology', 'orthopedics', 'internal_medicine'][Math.floor(Math.random() * 3)],
            payer_type: ['commercial', 'medicare', 'medicaid'][Math.floor(Math.random() * 3)],
            service_date: new Date().toISOString(),
            diagnosis_codes: ['I10', 'M25.511', 'Z00.00'].slice(0, Math.floor(Math.random() * 3) + 1),
            procedure_codes: ['99213', '99214', '99215'].slice(0, Math.floor(Math.random() * 3) + 1)
          };
          break;
          
        case 'inventory_update':
          data = {
            sku: `SKU-${Math.floor(Math.random() * 1000)}`,
            quantity: Math.floor(Math.random() * 100) - 10, // Some negative values
            location: `location-${Math.floor(Math.random() * 10)}`,
            unit_cost: 10 + Math.random() * 100
          };
          break;
          
        case 'patient_created':
          data = {
            patient_id: `patient-${Math.floor(Math.random() * 100)}`,
            mrn: `MRN-${Math.floor(Math.random() * 10000)}`,
            name: `Patient ${Math.floor(Math.random() * 100)}`,
            dob: new Date(1950 + Math.random() * 50, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1).toISOString()
          };
          break;
          
        case 'ed_discharge':
          data = {
            patient_id: `patient-${Math.floor(Math.random() * 100)}`,
            boarding_time_minutes: 60 + Math.random() * 480, // 1-8 hours
            discharge_reason: ['home', 'admission', 'transfer'][Math.floor(Math.random() * 3)]
          };
          break;
          
        case 'inventory_consumption':
          data = {
            sku: `SKU-${Math.floor(Math.random() * 1000)}`,
            quantity: Math.floor(Math.random() * 20),
            date: new Date().toISOString().split('T')[0],
            location: `location-${Math.floor(Math.random() * 10)}`
          };
          break;
      }
      
      dataStream.push({
        event_type: eventType,
        timestamp: timestamp,
        ...data
      });
    }
    
    return dataStream;
  }

  // Generate mock anomalies for testing
  generateMockAnomalies(count = 5) {
    const anomalyClasses = [
      'clinical_safety',
      'rcm_billing',
      'patient_flow',
      'supply_chain',
      'identity_data_quality',
      'integration',
      'security'
    ];
    
    const severities = ['critical', 'high', 'medium', 'low'];
    const detectors = [
      'duplicate_claim_rule',
      'vitals_zscore',
      'ed_boarding_spike',
      'sku_burn_spike',
      'clinical_multivariate',
      'financial_multivariate'
    ];
    
    const anomalies = [];
    
    for (let i = 0; i < count; i++) {
      const anomalyClass = anomalyClasses[Math.floor(Math.random() * anomalyClasses.length)];
      const severity = severities[Math.floor(Math.random() * severities.length)];
      const detector = detectors[Math.floor(Math.random() * detectors.length)];
      const ars = 20 + Math.random() * 80; // 20-100 ARS
      
      anomalies.push({
        anomaly_id: `anom-${Date.now()}-${i}`,
        detector: detector,
        detector_version: '1.0.0',
        ars: ars,
        severity: severity,
        anomaly_class: anomalyClass,
        expected_impact: {
          dollars: Math.floor(Math.random() * 10000),
          patient_risk_level: ['high', 'medium', 'low'][Math.floor(Math.random() * 3)],
          compliance: Math.random() > 0.5
        },
        input_features_snapshot: {
          feature1: Math.random() * 100,
          feature2: Math.random() * 50,
          feature3: Math.random() * 200
        },
        top_contributors: [
          { feature: 'feature1', contribution: Math.random() },
          { feature: 'feature2', contribution: Math.random() * 0.5 },
          { feature: 'feature3', contribution: Math.random() * 0.3 }
        ],
        provenance: [{
          system: 'test_system',
          event_id: `evt-${i}`,
          ts: new Date().toISOString()
        }],
        created_ts: new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000).toISOString(),
        status: ['open', 'assigned', 'resolved'][Math.floor(Math.random() * 3)],
        assigned_to: Math.random() > 0.5 ? `user-${Math.floor(Math.random() * 10)}` : null,
        links: {
          patient_summary: `/patients/patient-${i}`,
          details: `/anomalies/anom-${i}`
        }
      });
    }
    
    return anomalies;
  }

  // Generate mock tasks for testing
  generateMockTasks(count = 8) {
    const taskTypes = [
      'clinical_review',
      'financial_analysis',
      'operational_response',
      'security_investigation',
      'data_quality_fix',
      'supply_chain_action',
      'integration_fix'
    ];
    
    const priorities = ['critical', 'high', 'medium', 'low'];
    const statuses = ['pending', 'assigned', 'in_progress', 'completed', 'cancelled'];
    
    const tasks = [];
    
    for (let i = 0; i < count; i++) {
      const taskType = taskTypes[Math.floor(Math.random() * taskTypes.length)];
      const priority = priorities[Math.floor(Math.random() * priorities.length)];
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const slaHours = [0.5, 2, 8, 24, 72][Math.floor(Math.random() * 5)];
      
      const createdTs = new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000);
      const dueTs = new Date(createdTs.getTime() + slaHours * 60 * 60 * 1000);
      
      tasks.push({
        task_id: `task-${Date.now()}-${i}`,
        anomaly_id: `anom-${Math.floor(Math.random() * 100)}`,
        task_type: taskType,
        priority: priority,
        assigned_to: Math.random() > 0.3 ? `user-${Math.floor(Math.random() * 10)}` : null,
        created_ts: createdTs.toISOString(),
        due_ts: dueTs.toISOString(),
        status: status,
        description: `Handle ${taskType.replace('_', ' ')} for anomaly ${i}`,
        actions: [
          { type: 'review', details: 'Review the anomaly details' },
          { type: 'investigate', details: 'Investigate root cause' },
          { type: 'resolve', details: 'Take corrective action' }
        ],
        sla_hours: slaHours,
        auto_remediation: Math.random() > 0.5,
        completed_ts: status === 'completed' ? new Date(createdTs.getTime() + Math.random() * (dueTs.getTime() - createdTs.getTime())).toISOString() : null,
        resolution_notes: status === 'completed' ? `Resolved by ${Math.random() > 0.5 ? 'auto-remediation' : 'manual intervention'}` : null
      });
    }
    
    return tasks;
  }

  // Generate mock metrics for testing
  generateMockMetrics() {
    return {
      detection_metrics: {
        total_anomalies: 156,
        anomalies_by_class: {
          clinical_safety: 45,
          rcm_billing: 38,
          patient_flow: 28,
          supply_chain: 22,
          identity_data_quality: 15,
          integration: 8
        },
        anomalies_by_severity: {
          critical: 12,
          high: 34,
          medium: 67,
          low: 43
        },
        detection_performance: {
          precision_at_10: 0.847,
          recall_at_10: 0.782,
          false_positive_rate: 0.123,
          time_to_detect_median_minutes: 2.3,
          time_to_resolve_median_hours: 4.1
        },
        fp_budget_utilization: {
          critical: { used: 8, budget: 30, utilization_pct: 26.7 },
          high: { used: 45, budget: 100, utilization_pct: 45.0 },
          medium: { used: 234, budget: 500, utilization_pct: 46.8 },
          low: { used: 567, budget: 1000, utilization_pct: 56.7 }
        }
      },
      task_metrics: {
        total_tasks: 89,
        active_tasks: 23,
        completed_tasks: 66,
        overdue_tasks: 3,
        sla_compliance: 87.5,
        tasks_by_priority: {
          critical: 8,
          high: 25,
          medium: 41,
          low: 15
        },
        tasks_by_type: {
          clinical_review: 18,
          financial_analysis: 22,
          operational_response: 15,
          security_investigation: 5,
          data_quality_fix: 12,
          supply_chain_action: 10,
          integration_fix: 7
        },
        avg_resolution_time_hours: 6.2
      },
      scoring_metrics: {
        calibration_models: {
          clinical_safety: { status: 'trained', calibration_method: 'isotonic' },
          rcm_billing: { status: 'trained', calibration_method: 'isotonic' },
          patient_flow: { status: 'trained', calibration_method: 'isotonic' },
          supply_chain: { status: 'trained', calibration_method: 'isotonic' },
          identity_data_quality: { status: 'not_trained', calibration_method: 'isotonic' },
          integration: { status: 'not_trained', calibration_method: 'isotonic' },
          security: { status: 'not_trained', calibration_method: 'isotonic' }
        },
        scoring_weights: {
          clinical_safety: { patient_risk: 0.4, compliance: 0.3, financial_impact: 0.2, urgency: 0.1 },
          rcm_billing: { financial_impact: 0.6, compliance: 0.3, operational_impact: 0.1 },
          patient_flow: { financial_impact: 0.5, patient_risk: 0.3, operational_impact: 0.2 },
          supply_chain: { financial_impact: 0.4, operational_impact: 0.4, patient_risk: 0.2 },
          identity_data_quality: { compliance: 0.5, patient_risk: 0.3, operational_impact: 0.2 },
          integration: { operational_impact: 0.6, financial_impact: 0.2, patient_risk: 0.2 },
          security: { compliance: 0.5, patient_risk: 0.3, financial_impact: 0.2 }
        }
      }
    };
  }
}

export const anomalyDetectionApi = new AnomalyDetectionApi();
