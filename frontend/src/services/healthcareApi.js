// Healthcare API service for integrating with the real backend
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

class HealthcareApiService {
  constructor() {
    this.baseUrl = API_BASE_URL;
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
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error(`API request failed for ${endpoint}:`, error);
      throw error;
    }
  }

  // Healthcare Platform Status
  async getHealthStatus() {
    return this.request('/api/healthcare/status');
  }

  async initializeServices() {
    return this.request('/api/healthcare/initialize', { method: 'POST' });
  }

  async ingestData() {
    return this.request('/api/healthcare/ingest-data', { method: 'POST' });
  }

  async getDashboardData() {
    return this.request('/api/healthcare/dashboard');
  }

  // Connector Management
  async getConnectorStatus() {
    return this.request('/api/healthcare/connectors/status');
  }

  async testConnector(connectorName) {
    return this.request(`/api/healthcare/connectors/test/${connectorName}`, { method: 'POST' });
  }

  // Capacity Management
  async getCurrentCapacity() {
    return this.request('/api/healthcare/capacity/current');
  }

  async getAvailableBeds(department = null, bedType = null) {
    const params = new URLSearchParams();
    if (department) params.append('department', department);
    if (bedType) params.append('bed_type', bedType);
    
    const queryString = params.toString();
    const endpoint = queryString ? `/api/healthcare/capacity/beds/available?${queryString}` : '/api/healthcare/capacity/beds/available';
    
    return this.request(endpoint);
  }

  async assignPatientToBed(patientId, bedId) {
    return this.request('/api/healthcare/capacity/assign-patient', {
      method: 'POST',
      body: JSON.stringify({ patient_id: patientId, bed_id: bedId }),
    });
  }

  async dischargePatient(patientId) {
    return this.request('/api/healthcare/capacity/discharge-patient', {
      method: 'POST',
      body: JSON.stringify({ patient_id: patientId }),
    });
  }

  // Workforce Management
  async getWorkforceMetrics() {
    return this.request('/api/healthcare/workforce/metrics');
  }

  async getDepartmentSchedule(department, startDate, endDate) {
    return this.request(`/api/healthcare/workforce/schedule/${department}?start_date=${startDate}&end_date=${endDate}`);
  }

  async optimizeSchedule(department, startDate, endDate) {
    return this.request('/api/healthcare/workforce/optimize-schedule', {
      method: 'POST',
      body: JSON.stringify({ department, start_date: startDate, end_date: endDate }),
    });
  }

  // RCM Management
  async getRcmMetrics() {
    return this.request('/api/healthcare/rcm/metrics');
  }

  async createClaim(patientId, providerId, payerId, serviceDate, totalCharges, diagnosisCodes, procedureCodes) {
    return this.request('/api/healthcare/rcm/create-claim', {
      method: 'POST',
      body: JSON.stringify({
        patient_id: patientId,
        provider_id: providerId,
        payer_id: payerId,
        service_date: serviceDate,
        total_charges: totalCharges,
        diagnosis_codes: diagnosisCodes,
        procedure_codes: procedureCodes,
      }),
    });
  }

  async getDenialAnalysis() {
    return this.request('/api/healthcare/rcm/denial-analysis');
  }

  // Supply Chain Management
  async getSupplyChainMetrics() {
    return this.request('/api/healthcare/supply-chain/metrics');
  }

  async getLowStockItems() {
    return this.request('/api/healthcare/supply-chain/low-stock');
  }

  async createReorder(sku, quantity, supplierId) {
    return this.request(`/api/healthcare/supply-chain/reorder/${sku}`, {
      method: 'POST',
      body: JSON.stringify({ quantity, supplier_id: supplierId }),
    });
  }

  // Clinical Decision Support
  async getClinicalAlerts(patientId = null) {
    const endpoint = patientId ? `/api/healthcare/clinical/alerts?patient_id=${patientId}` : '/api/healthcare/clinical/alerts';
    return this.request(endpoint);
  }

  async assessSepsisRisk(patientId, vitalSigns, labValues) {
    return this.request('/api/healthcare/clinical/assess-sepsis', {
      method: 'POST',
      body: JSON.stringify({ patient_id: patientId, vital_signs: vitalSigns, lab_values: labValues }),
    });
  }

  async assessReadmissionRisk(patientId, patientData) {
    return this.request('/api/healthcare/clinical/assess-readmission', {
      method: 'POST',
      body: JSON.stringify({ patient_id: patientId, patient_data: patientData }),
    });
  }

  // Research Management
  async getClinicalTrials() {
    return this.request('/api/healthcare/research/trials');
  }

  async discoverPatientCohort(criteria) {
    return this.request('/api/healthcare/research/discover-cohort', {
      method: 'POST',
      body: JSON.stringify(criteria),
    });
  }

  async getTrialMetrics(trialId) {
    return this.request(`/api/healthcare/research/trial/${trialId}/metrics`);
  }

  // Governance and Compliance
  async getAuditTrail(userId = null, startDate = null, endDate = null) {
    const params = new URLSearchParams();
    if (userId) params.append('user_id', userId);
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    
    const queryString = params.toString();
    const endpoint = queryString ? `/api/healthcare/governance/audit-trail?${queryString}` : '/api/healthcare/governance/audit-trail';
    
    return this.request(endpoint);
  }

  async getComplianceReport(startDate, endDate) {
    return this.request(`/api/healthcare/governance/compliance-report?start_date=${startDate}&end_date=${endDate}`);
  }

  async grantAccess(userId, resourceType, resourceId, accessLevel, grantedBy) {
    return this.request('/api/healthcare/governance/grant-access', {
      method: 'POST',
      body: JSON.stringify({
        user_id: userId,
        resource_type: resourceType,
        resource_id: resourceId,
        access_level: accessLevel,
        granted_by: grantedBy,
      }),
    });
  }

  // Data Consistency and Testing
  async testDataConsistency() {
    return this.request('/api/healthcare/data-consistency/test');
  }

  async exportOntology() {
    return this.request('/api/healthcare/ontology/export');
  }

  async getDataLineage(targetTable, targetField) {
    return this.request(`/api/healthcare/ontology/lineage/${targetTable}/${targetField}`);
  }
}

// Create singleton instance
const healthcareApi = new HealthcareApiService();

export default healthcareApi;
