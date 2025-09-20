// Centralized mock data service for consistent data across all components
// This ensures data consistency across different pages

// Base date for all mock data (September 17, 2024)
const BASE_DATE = new Date('2024-09-17T00:00:00Z');

// Generate consistent patient data
const generatePatients = () => {
  const patients = [
    {
      id: 1,
      mrn: 'MRN001',
      name: 'John Smith',
      room: '201A',
      admission: '2024-09-15T08:30:00Z',
      predicted_los: 3.2,
      discharge_readiness: 85,
      status: 'Ready',
      priority: 'high',
      age: 45,
      gender: 'Male',
      diagnosis: 'Pneumonia',
      insurance: 'Blue Cross'
    },
    {
      id: 2,
      mrn: 'MRN002', 
      name: 'Jane Doe',
      room: '305B',
      admission: '2024-09-14T14:20:00Z',
      predicted_los: 5.1,
      discharge_readiness: 45,
      status: 'Not Ready',
      priority: 'medium',
      age: 67,
      gender: 'Female',
      diagnosis: 'Hip Replacement',
      insurance: 'Medicare'
    },
    {
      id: 3,
      mrn: 'MRN003',
      name: 'Bob Johnson',
      room: '102C',
      admission: '2024-09-13T10:15:00Z',
      predicted_los: 2.8,
      discharge_readiness: 92,
      status: 'Ready',
      priority: 'low',
      age: 34,
      gender: 'Male',
      diagnosis: 'Appendectomy',
      insurance: 'Aetna'
    },
    {
      id: 4,
      mrn: 'MRN004',
      name: 'Alice Brown',
      room: '408D',
      admission: '2024-09-16T16:45:00Z',
      predicted_los: 4.5,
      discharge_readiness: 38,
      status: 'Not Ready',
      priority: 'high',
      age: 52,
      gender: 'Female',
      diagnosis: 'Cardiac Surgery',
      insurance: 'United Health'
    }
  ];
  return patients;
};

// Generate consistent daily metrics
const generateDailyMetrics = () => {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date(BASE_DATE);
    date.setDate(date.getDate() - i);
    
    days.push({
      name: date.toLocaleDateString('en-US', { weekday: 'short' }),
      date: date.toISOString().split('T')[0],
      // Consistent patient counts
      admissions: Math.floor(Math.random() * 8) + 12, // 12-19 admissions
      discharges: Math.floor(Math.random() * 6) + 10, // 10-15 discharges
      // Revenue based on admissions
      revenue: (Math.floor(Math.random() * 8) + 12) * 2500, // $30k-$47.5k
      // Users based on admissions
      users: Math.floor(Math.random() * 8) + 12 + Math.floor(Math.random() * 5), // 12-24 users
      // Conversions based on discharges
      conversions: Math.floor(Math.random() * 6) + 10, // 10-15 conversions
      // Sessions based on users
      sessions: Math.floor(Math.random() * 8) + 12 + Math.floor(Math.random() * 10), // 12-29 sessions
      // Bounce rate inversely related to sessions
      bounce: Math.floor(Math.random() * 15) + 30, // 30-44% bounce rate
    });
  }
  return days;
};

// Generate consistent KPIs based on daily metrics
const generateKPIs = () => {
  const dailyMetrics = generateDailyMetrics();
  const today = dailyMetrics[dailyMetrics.length - 1];
  const yesterday = dailyMetrics[dailyMetrics.length - 2];
  
  return {
    // Healthcare KPIs
    healthcare: [
      { 
        title: 'Active Patients', 
        value: 47, // Consistent with patient table
        prefix: '', 
        suffix: '', 
        color: '#1890ff', 
        trend: '+12%',
        previousValue: 42
      },
      { 
        title: 'Avg Length of Stay', 
        value: '4.2', 
        prefix: '', 
        suffix: ' days', 
        color: '#52c41a', 
        trend: '-8%',
        previousValue: 4.6
      },
      { 
        title: 'Discharge Readiness', 
        value: 78, 
        prefix: '', 
        suffix: '%', 
        color: '#faad14', 
        trend: '+5%',
        previousValue: 74
      },
      { 
        title: 'Denial Recovery Rate', 
        value: 85, 
        prefix: '', 
        suffix: '%', 
        color: '#722ed1', 
        trend: '+3%',
        previousValue: 82
      }
    ],
    // General business KPIs
    business: [
      { 
        title: 'Total Revenue', 
        value: today.revenue, 
        prefix: '$', 
        suffix: '', 
        color: '#52c41a',
        trend: today.revenue > yesterday.revenue ? '+' : '-',
        previousValue: yesterday.revenue
      },
      { 
        title: 'Active Users', 
        value: today.users, 
        prefix: '', 
        suffix: '', 
        color: '#1890ff',
        trend: today.users > yesterday.users ? '+' : '-',
        previousValue: yesterday.users
      },
      { 
        title: 'Conversion Rate', 
        value: ((today.conversions / today.users) * 100).toFixed(1), 
        prefix: '', 
        suffix: '%', 
        color: '#faad14',
        trend: '+2%',
        previousValue: 11.5
      },
      { 
        title: 'Avg. Session', 
        value: '4m 32s', 
        prefix: '', 
        suffix: '', 
        color: '#722ed1',
        trend: '+5%',
        previousValue: '4m 18s'
      }
    ]
  };
};

// Generate consistent chart data
const generateChartData = () => {
  const dailyMetrics = generateDailyMetrics();
  
  return {
    // Revenue and users trend
    revenueUsers: dailyMetrics.map(day => ({
      name: day.name,
      revenue: day.revenue,
      users: day.users,
      admissions: day.admissions,
      discharges: day.discharges
    })),
    
    // Device usage (consistent with user count)
    deviceUsage: [
      { name: 'Desktop', value: Math.floor(47 * 0.4), color: '#0088FE' },
      { name: 'Mobile', value: Math.floor(47 * 0.35), color: '#00C49F' },
      { name: 'Tablet', value: Math.floor(47 * 0.15), color: '#FFBB28' },
      { name: 'Other', value: Math.floor(47 * 0.1), color: '#FF8042' }
    ],
    
    // Discharge predictions vs actual
    dischargePredictions: dailyMetrics.map(day => ({
      name: day.name,
      predicted: day.discharges,
      actual: day.discharges + Math.floor(Math.random() * 3) - 1, // ±1 variation
      target: Math.floor(day.discharges * 1.1) // 10% above predicted
    })),
    
    // Denial reasons (consistent with total claims)
    denialReasons: [
      { name: 'Prior Auth', value: 35, color: '#ff4d4f' },
      { name: 'Medical Necessity', value: 25, color: '#ff7a45' },
      { name: 'Coding Error', value: 20, color: '#ffa940' },
      { name: 'Documentation', value: 15, color: '#ffec3d' },
      { name: 'Other', value: 5, color: '#b7eb8f' }
    ]
  };
};

// Generate consistent workflow tasks
const generateWorkflowTasks = () => {
  const patients = generatePatients();
  
  return [
    { 
      id: 1, 
      type: 'discharge', 
      patient: patients[0].name, 
      task: 'Pharmacy reconciliation', 
      status: 'completed', 
      priority: 'high',
      dueDate: '2024-09-17T10:00:00Z'
    },
    { 
      id: 2, 
      type: 'discharge', 
      patient: patients[1].name, 
      task: 'Home health referral', 
      status: 'in_progress', 
      priority: 'medium',
      dueDate: '2024-09-17T14:00:00Z'
    },
    { 
      id: 3, 
      type: 'denial', 
      patient: patients[2].name, 
      task: 'Appeal packet preparation', 
      status: 'pending', 
      priority: 'high',
      dueDate: '2024-09-17T16:00:00Z'
    },
    { 
      id: 4, 
      type: 'discharge', 
      patient: patients[3].name, 
      task: 'Transport booking', 
      status: 'completed', 
      priority: 'low',
      dueDate: '2024-09-17T12:00:00Z'
    }
  ];
};

// Generate consistent connector data
const generateConnectorData = () => {
  return [
    {
      key: '1',
      name: 'Epic FHIR Server',
      type: 'FHIR',
      status: 'Connected',
      lastSync: '2 minutes ago',
      records: '125,430',
      health: 'healthy',
      icon: 'ApiOutlined',
      config: { base_url: 'https://fhir.epic.com', version: 'R4' }
    },
    {
      key: '2',
      name: 'Cerner HL7 ADT',
      type: 'HL7',
      status: 'Connected',
      lastSync: '1 minute ago',
      records: '8,432',
      health: 'healthy',
      icon: 'DatabaseOutlined',
      config: { host: 'hl7.cerner.com', port: 8080, version: '2.5.1' }
    },
    {
      key: '3',
      name: 'Claims SFTP',
      type: 'SFTP',
      status: 'Connected',
      lastSync: '1 hour ago',
      records: '45,231',
      health: 'warning',
      icon: 'CloudOutlined',
      config: { host: 'sftp.claims.com', username: 'base44_user' }
    },
    {
      key: '4',
      name: 'Device MQTT',
      type: 'MQTT',
      status: 'Disconnected',
      lastSync: '2 days ago',
      records: '0',
      health: 'error',
      icon: 'DatabaseOutlined',
      config: { broker: 'mqtt.devices.com', port: 1883 }
    }
  ];
};

// Export all mock data
export const mockData = {
  patients: generatePatients(),
  dailyMetrics: generateDailyMetrics(),
  kpis: generateKPIs(),
  chartData: generateChartData(),
  workflowTasks: generateWorkflowTasks(),
  connectors: generateConnectorData(),
  
  // Helper functions
  getPatientById: (id) => generatePatients().find(p => p.id === id),
  getPatientsByStatus: (status) => generatePatients().filter(p => p.status === status),
  getTasksByType: (type) => generateWorkflowTasks().filter(t => t.type === type),
  getConnectorsByStatus: (status) => generateConnectorData().filter(c => c.status === status)
};

export default mockData;
