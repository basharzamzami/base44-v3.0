import React, { useState, useEffect } from 'react';
import { 
  Card, 
  Row, 
  Col, 
  Button, 
  Statistic, 
  Table, 
  Tag, 
  Progress, 
  Alert, 
  Spin, 
  Tabs, 
  Form, 
  Input, 
  Select, 
  InputNumber,
  message,
  Space,
  Divider
} from 'antd';
import { 
  PlayCircleOutlined, 
  PauseCircleOutlined, 
  ReloadOutlined, 
  RobotOutlined,
  DatabaseOutlined,
  WorkflowOutlined,
  ExperimentOutlined,
  AlertOutlined
} from '@ant-design/icons';

const { TabPane } = Tabs;
const { Option } = Select;

const FunctionalDashboard = () => {
  const [loading, setLoading] = useState(false);
  const [systemStatus, setSystemStatus] = useState({});
  const [services, setServices] = useState({});
  const [workflows, setWorkflows] = useState([]);
  const [models, setModels] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  const [realtimeStatus, setRealtimeStatus] = useState({});
  const [demoRunning, setDemoRunning] = useState(false);

  // Load initial data
  useEffect(() => {
    loadSystemStatus();
    loadServices();
    loadWorkflows();
    loadModels();
    loadAnomalies();
    loadRealtimeStatus();
  }, []);

  const loadSystemStatus = async () => {
    try {
      const response = await fetch('/api/functional/status');
      const data = await response.json();
      setSystemStatus(data);
    } catch (error) {
      console.error('Error loading system status:', error);
    }
  };

  const loadServices = async () => {
    try {
      const response = await fetch('/api/functional/status');
      const data = await response.json();
      setServices(data.services || {});
    } catch (error) {
      console.error('Error loading services:', error);
    }
  };

  const loadWorkflows = async () => {
    try {
      const response = await fetch('/api/functional/workflows');
      const data = await response.json();
      setWorkflows(data.workflows || []);
    } catch (error) {
      console.error('Error loading workflows:', error);
    }
  };

  const loadModels = async () => {
    try {
      const response = await fetch('/api/functional/ml/models');
      const data = await response.json();
      setModels(data.models || []);
    } catch (error) {
      console.error('Error loading models:', error);
    }
  };

  const loadAnomalies = async () => {
    try {
      const response = await fetch('/api/functional/anomalies?limit=10');
      const data = await response.json();
      setAnomalies(data.anomalies || []);
    } catch (error) {
      console.error('Error loading anomalies:', error);
    }
  };

  const loadRealtimeStatus = async () => {
    try {
      const response = await fetch('/api/functional/realtime/status');
      const data = await response.json();
      setRealtimeStatus(data.realtime_status || {});
    } catch (error) {
      console.error('Error loading realtime status:', error);
    }
  };

  const startService = async (serviceName) => {
    setLoading(true);
    try {
      const response = await fetch('/api/functional/services/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ service_name: serviceName })
      });
      const data = await response.json();
      
      if (data.status === 'success') {
        message.success(`${serviceName} started successfully`);
        loadServices();
      } else {
        message.error(`Failed to start ${serviceName}`);
      }
    } catch (error) {
      message.error(`Error starting ${serviceName}: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const stopService = async (serviceName) => {
    setLoading(true);
    try {
      const response = await fetch('/api/functional/services/stop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ service_name: serviceName })
      });
      const data = await response.json();
      
      if (data.status === 'success') {
        message.success(`${serviceName} stopped successfully`);
        loadServices();
      } else {
        message.error(`Failed to stop ${serviceName}`);
      }
    } catch (error) {
      message.error(`Error stopping ${serviceName}: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const runSystemDemo = async () => {
    setDemoRunning(true);
    try {
      const response = await fetch('/api/functional/system/demo', {
        method: 'POST'
      });
      const data = await response.json();
      
      if (data.status === 'success') {
        message.success('System demonstration completed successfully');
        // Reload all data
        loadSystemStatus();
        loadServices();
        loadWorkflows();
        loadModels();
        loadAnomalies();
        loadRealtimeStatus();
      } else {
        message.error(`Demo failed: ${data.message}`);
      }
    } catch (error) {
      message.error(`Error running demo: ${error.message}`);
    } finally {
      setDemoRunning(false);
    }
  };

  const simulateData = async (eventType, count = 10) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/functional/realtime/simulate?event_type=${eventType}&count=${count}`, {
        method: 'POST'
      });
      const data = await response.json();
      
      if (data.status === 'success') {
        message.success(`Simulated ${count} ${eventType} events`);
        loadRealtimeStatus();
        loadAnomalies();
      } else {
        message.error(`Failed to simulate ${eventType} events`);
      }
    } catch (error) {
      message.error(`Error simulating data: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const trainModel = async (modelName) => {
    setLoading(true);
    try {
      const response = await fetch('/api/functional/ml/train', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          model_name: modelName,
          num_samples: 1000
        })
      });
      const data = await response.json();
      
      if (data.status === 'success') {
        message.success(`Model ${modelName} training started`);
        loadModels();
      } else {
        message.error(`Failed to start training for ${modelName}`);
      }
    } catch (error) {
      message.error(`Error training model: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const deployModel = async (modelName) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/functional/ml/deploy/${modelName}`, {
        method: 'POST'
      });
      const data = await response.json();
      
      if (data.status === 'success') {
        message.success(`Model ${modelName} deployed successfully`);
        loadModels();
      } else {
        message.error(`Failed to deploy ${modelName}`);
      }
    } catch (error) {
      message.error(`Error deploying model: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const startWorkflow = async (workflowName) => {
    setLoading(true);
    try {
      const response = await fetch('/api/functional/workflows/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          workflow_name: workflowName,
          context: { test: true }
        })
      });
      const data = await response.json();
      
      if (data.status === 'success') {
        message.success(`Workflow ${workflowName} started`);
        loadWorkflows();
      } else {
        message.error(`Failed to start workflow ${workflowName}`);
      }
    } catch (error) {
      message.error(`Error starting workflow: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const serviceColumns = [
    {
      title: 'Service',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={status ? 'green' : 'red'}>
          {status ? 'Running' : 'Stopped'}
        </Tag>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Space>
          {record.status ? (
            <Button 
              size="small" 
              danger 
              onClick={() => stopService(record.name)}
              loading={loading}
            >
              Stop
            </Button>
          ) : (
            <Button 
              size="small" 
              type="primary" 
              onClick={() => startService(record.name)}
              loading={loading}
            >
              Start
            </Button>
          )}
        </Space>
      ),
    },
  ];

  const workflowColumns = [
    {
      title: 'Workflow ID',
      dataIndex: 'workflow_id',
      key: 'workflow_id',
      ellipsis: true,
    },
    {
      title: 'Name',
      dataIndex: 'workflow_name',
      key: 'workflow_name',
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={
          status === 'completed' ? 'green' : 
          status === 'running' ? 'blue' : 
          status === 'failed' ? 'red' : 'default'
        }>
          {status}
        </Tag>
      ),
    },
    {
      title: 'Progress',
      dataIndex: 'progress_percent',
      key: 'progress_percent',
      render: (percent) => (
        <Progress percent={Math.round(percent)} size="small" />
      ),
    },
    {
      title: 'Created',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (date) => new Date(date).toLocaleString(),
    },
  ];

  const modelColumns = [
    {
      title: 'Model Name',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: 'Type',
      dataIndex: 'model_type',
      key: 'model_type',
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={
          status === 'deployed' ? 'green' : 
          status === 'trained' ? 'blue' : 
          status === 'training' ? 'orange' : 
          status === 'failed' ? 'red' : 'default'
        }>
          {status}
        </Tag>
      ),
    },
    {
      title: 'Accuracy',
      dataIndex: 'accuracy',
      key: 'accuracy',
      render: (accuracy) => accuracy ? `${(accuracy * 100).toFixed(1)}%` : 'N/A',
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Space>
          {record.status === 'trained' && (
            <Button 
              size="small" 
              type="primary" 
              onClick={() => deployModel(record.name)}
              loading={loading}
            >
              Deploy
            </Button>
          )}
          {record.status !== 'training' && (
            <Button 
              size="small" 
              onClick={() => trainModel(record.name)}
              loading={loading}
            >
              Retrain
            </Button>
          )}
        </Space>
      ),
    },
  ];

  const anomalyColumns = [
    {
      title: 'Anomaly ID',
      dataIndex: 'anomaly_id',
      key: 'anomaly_id',
      ellipsis: true,
    },
    {
      title: 'Detector',
      dataIndex: 'detector',
      key: 'detector',
    },
    {
      title: 'ARS Score',
      dataIndex: 'ars',
      key: 'ars',
      render: (ars) => (
        <Tag color={ars > 80 ? 'red' : ars > 60 ? 'orange' : 'green'}>
          {ars.toFixed(1)}
        </Tag>
      ),
    },
    {
      title: 'Severity',
      dataIndex: 'severity',
      key: 'severity',
      render: (severity) => (
        <Tag color={
          severity === 'critical' ? 'red' : 
          severity === 'high' ? 'orange' : 
          severity === 'medium' ? 'yellow' : 'green'
        }>
          {severity}
        </Tag>
      ),
    },
    {
      title: 'Class',
      dataIndex: 'anomaly_class',
      key: 'anomaly_class',
    },
    {
      title: 'Created',
      dataIndex: 'created_ts',
      key: 'created_ts',
      render: (date) => new Date(date).toLocaleString(),
    },
  ];

  const serviceList = [
    { name: 'anomaly_processor', status: services.anomaly_processor },
    { name: 'data_ingestion', status: services.data_ingestion },
    { name: 'workflow_engine', status: services.workflow_engine },
    { name: 'ml_service', status: services.ml_service },
  ];

  return (
    <div style={{ padding: '24px' }}>
      <Row gutter={[16, 16]}>
        {/* Header */}
        <Col span={24}>
          <Card>
            <Row justify="space-between" align="middle">
              <Col>
                <h2>Functional System Dashboard</h2>
                <p>Real-time monitoring and control of all system components</p>
              </Col>
              <Col>
                <Space>
                  <Button 
                    type="primary" 
                    icon={<PlayCircleOutlined />}
                    onClick={runSystemDemo}
                    loading={demoRunning}
                    size="large"
                  >
                    Run System Demo
                  </Button>
                  <Button 
                    icon={<ReloadOutlined />}
                    onClick={() => {
                      loadSystemStatus();
                      loadServices();
                      loadWorkflows();
                      loadModels();
                      loadAnomalies();
                      loadRealtimeStatus();
                    }}
                    size="large"
                  >
                    Refresh All
                  </Button>
                </Space>
              </Col>
            </Row>
          </Card>
        </Col>

        {/* System Status */}
        <Col span={24}>
          <Card title="System Status" extra={
            <Tag color={systemStatus.status === 'operational' ? 'green' : 'red'}>
              {systemStatus.status || 'Unknown'}
            </Tag>
          }>
            <Row gutter={[16, 16]}>
              <Col span={6}>
                <Statistic 
                  title="Total Services" 
                  value={Object.keys(services).length}
                  prefix={<DatabaseOutlined />}
                />
              </Col>
              <Col span={6}>
                <Statistic 
                  title="Running Services" 
                  value={Object.values(services).filter(Boolean).length}
                  prefix={<PlayCircleOutlined />}
                />
              </Col>
              <Col span={6}>
                <Statistic 
                  title="Active Workflows" 
                  value={workflows.filter(w => w.status === 'running').length}
                  prefix={<WorkflowOutlined />}
                />
              </Col>
              <Col span={6}>
                <Statistic 
                  title="Deployed Models" 
                  value={models.filter(m => m.status === 'deployed').length}
                  prefix={<ExperimentOutlined />}
                />
              </Col>
            </Row>
          </Card>
        </Col>

        {/* Main Content Tabs */}
        <Col span={24}>
          <Card>
            <Tabs defaultActiveKey="services">
              <TabPane tab="Services" key="services">
                <Table 
                  columns={serviceColumns} 
                  dataSource={serviceList} 
                  rowKey="name"
                  pagination={false}
                />
              </TabPane>

              <TabPane tab="Workflows" key="workflows">
                <div style={{ marginBottom: 16 }}>
                  <Space>
                    <Button 
                      type="primary" 
                      onClick={() => startWorkflow('rcm_denial_appeal')}
                      loading={loading}
                    >
                      Start RCM Workflow
                    </Button>
                    <Button 
                      onClick={() => startWorkflow('patient_safety_alert')}
                      loading={loading}
                    >
                      Start Safety Workflow
                    </Button>
                    <Button 
                      onClick={() => startWorkflow('supply_reorder')}
                      loading={loading}
                    >
                      Start Supply Workflow
                    </Button>
                  </Space>
                </div>
                <Table 
                  columns={workflowColumns} 
                  dataSource={workflows} 
                  rowKey="workflow_id"
                  pagination={false}
                />
              </TabPane>

              <TabPane tab="ML Models" key="models">
                <div style={{ marginBottom: 16 }}>
                  <Space>
                    <Button 
                      type="primary" 
                      onClick={() => trainModel('denial_recovery_predictor')}
                      loading={loading}
                    >
                      Train Denial Predictor
                    </Button>
                    <Button 
                      onClick={() => trainModel('sepsis_risk_predictor')}
                      loading={loading}
                    >
                      Train Sepsis Predictor
                    </Button>
                    <Button 
                      onClick={() => trainModel('readmission_risk_predictor')}
                      loading={loading}
                    >
                      Train Readmission Predictor
                    </Button>
                  </Space>
                </div>
                <Table 
                  columns={modelColumns} 
                  dataSource={models} 
                  rowKey="model_id"
                  pagination={false}
                />
              </TabPane>

              <TabPane tab="Anomaly Detection" key="anomalies">
                <div style={{ marginBottom: 16 }}>
                  <Space>
                    <Button 
                      type="primary" 
                      onClick={() => simulateData('vital_signs', 20)}
                      loading={loading}
                    >
                      Simulate Vital Signs
                    </Button>
                    <Button 
                      onClick={() => simulateData('claims', 10)}
                      loading={loading}
                    >
                      Simulate Claims
                    </Button>
                    <Button 
                      onClick={() => simulateData('inventory', 15)}
                      loading={loading}
                    >
                      Simulate Inventory
                    </Button>
                  </Space>
                </div>
                <Table 
                  columns={anomalyColumns} 
                  dataSource={anomalies} 
                  rowKey="anomaly_id"
                  pagination={false}
                />
              </TabPane>

              <TabPane tab="Real-time Processing" key="realtime">
                <Row gutter={[16, 16]}>
                  <Col span={12}>
                    <Card title="Processing Stats" size="small">
                      <Statistic 
                        title="Processed Events" 
                        value={realtimeStatus.processed_events || 0}
                        prefix={<DatabaseOutlined />}
                      />
                      <Divider />
                      <Statistic 
                        title="Anomalies Detected" 
                        value={realtimeStatus.anomalies_detected || 0}
                        prefix={<AlertOutlined />}
                      />
                      <Divider />
                      <Statistic 
                        title="Active Detectors" 
                        value={realtimeStatus.active_detectors || 0}
                        prefix={<RobotOutlined />}
                      />
                    </Card>
                  </Col>
                  <Col span={12}>
                    <Card title="Buffer Status" size="small">
                      {realtimeStatus.buffer_sizes && Object.entries(realtimeStatus.buffer_sizes).map(([key, value]) => (
                        <div key={key} style={{ marginBottom: 8 }}>
                          <span style={{ textTransform: 'capitalize' }}>{key.replace('_', ' ')}:</span>
                          <Progress percent={Math.min(100, (value / 1000) * 100)} size="small" />
                        </div>
                      ))}
                    </Card>
                  </Col>
                </Row>
              </TabPane>
            </Tabs>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default FunctionalDashboard;
