import React, { useState, useEffect } from 'react';
import {
  Card,
  Row,
  Col,
  Statistic,
  Progress,
  Table,
  Tag,
  Space,
  Typography,
  Alert,
  Button,
  Tooltip,
  Badge,
  Timeline,
  Divider,
  Switch,
  Slider,
  Tabs
} from 'antd';
import {
  DatabaseOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  WarningOutlined,
  BugOutlined,
  ReloadOutlined,
  SettingOutlined,
  LineChartOutlined,
  BarChartOutlined,
  PieChartOutlined
} from '@ant-design/icons';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';

const { Title, Text } = Typography;
const { TabPane } = Tabs;

const DataQualityMonitor = () => {
  const [qualityMetrics, setQualityMetrics] = useState({});
  const [isMonitoring, setIsMonitoring] = useState(true);
  const [qualityHistory, setQualityHistory] = useState([]);
  const [dataSources, setDataSources] = useState([]);
  const [qualityRules, setQualityRules] = useState([]);
  const [violations, setViolations] = useState([]);
  const [intervalId, setIntervalId] = useState(null);

  useEffect(() => {
    if (isMonitoring) {
      startQualityMonitoring();
    } else {
      stopQualityMonitoring();
    }
    return () => stopQualityMonitoring();
  }, [isMonitoring]);

  const startQualityMonitoring = () => {
    const interval = setInterval(() => {
      generateQualityMetrics();
    }, 2000); // Update every 2 seconds
    setIntervalId(interval);
  };

  const stopQualityMonitoring = () => {
    if (intervalId) {
      clearInterval(intervalId);
      setIntervalId(null);
    }
  };

  const generateQualityMetrics = () => {
    const now = new Date();
    const newMetrics = {
      timestamp: now.toISOString(),
      overall: {
        score: 85 + Math.random() * 10,
        completeness: 90 + Math.random() * 8,
        accuracy: 88 + Math.random() * 10,
        consistency: 92 + Math.random() * 6,
        validity: 87 + Math.random() * 11,
        timeliness: 94 + Math.random() * 5
      },
      dataSources: {
        epic: {
          score: 92 + Math.random() * 6,
          completeness: 95 + Math.random() * 4,
          accuracy: 90 + Math.random() * 8,
          latency: 50 + Math.random() * 100
        },
        cerner: {
          score: 88 + Math.random() * 8,
          completeness: 92 + Math.random() * 6,
          accuracy: 85 + Math.random() * 12,
          latency: 75 + Math.random() * 150
        },
        fhir: {
          score: 94 + Math.random() * 4,
          completeness: 96 + Math.random() * 3,
          accuracy: 93 + Math.random() * 5,
          latency: 30 + Math.random() * 50
        },
        hl7: {
          score: 82 + Math.random() * 12,
          completeness: 88 + Math.random() * 8,
          accuracy: 80 + Math.random() * 15,
          latency: 100 + Math.random() * 200
        }
      },
      violations: {
        total: 15 + Math.floor(Math.random() * 10),
        critical: 2 + Math.floor(Math.random() * 3),
        warning: 8 + Math.floor(Math.random() * 5),
        info: 5 + Math.floor(Math.random() * 8)
      }
    };

    setQualityMetrics(newMetrics);
    setQualityHistory(prev => [...prev.slice(-29), newMetrics]); // Keep last 30 data points

    // Generate data source metrics
    setDataSources([
      {
        name: 'Epic',
        type: 'EHR',
        status: 'healthy',
        score: newMetrics.dataSources.epic.score,
        completeness: newMetrics.dataSources.epic.completeness,
        accuracy: newMetrics.dataSources.epic.accuracy,
        latency: newMetrics.dataSources.epic.latency,
        lastSync: new Date(now.getTime() - Math.random() * 300000).toISOString()
      },
      {
        name: 'Cerner',
        type: 'EHR',
        status: 'warning',
        score: newMetrics.dataSources.cerner.score,
        completeness: newMetrics.dataSources.cerner.completeness,
        accuracy: newMetrics.dataSources.cerner.accuracy,
        latency: newMetrics.dataSources.cerner.latency,
        lastSync: new Date(now.getTime() - Math.random() * 600000).toISOString()
      },
      {
        name: 'FHIR API',
        type: 'API',
        status: 'healthy',
        score: newMetrics.dataSources.fhir.score,
        completeness: newMetrics.dataSources.fhir.completeness,
        accuracy: newMetrics.dataSources.fhir.accuracy,
        latency: newMetrics.dataSources.fhir.latency,
        lastSync: new Date(now.getTime() - Math.random() * 120000).toISOString()
      },
      {
        name: 'HL7 Stream',
        type: 'Stream',
        status: 'critical',
        score: newMetrics.dataSources.hl7.score,
        completeness: newMetrics.dataSources.hl7.completeness,
        accuracy: newMetrics.dataSources.hl7.accuracy,
        latency: newMetrics.dataSources.hl7.latency,
        lastSync: new Date(now.getTime() - Math.random() * 900000).toISOString()
      }
    ]);

    // Generate quality rules
    setQualityRules([
      {
        id: 'rule_001',
        name: 'Patient ID Completeness',
        description: 'All patients must have a valid MRN',
        status: 'passing',
        violations: 0,
        lastChecked: new Date(now.getTime() - Math.random() * 60000).toISOString()
      },
      {
        id: 'rule_002',
        name: 'Date Format Validation',
        description: 'All dates must be in ISO 8601 format',
        status: 'failing',
        violations: 3,
        lastChecked: new Date(now.getTime() - Math.random() * 120000).toISOString()
      },
      {
        id: 'rule_003',
        name: 'Required Field Validation',
        description: 'Critical fields cannot be null or empty',
        status: 'warning',
        violations: 1,
        lastChecked: new Date(now.getTime() - Math.random() * 180000).toISOString()
      },
      {
        id: 'rule_004',
        name: 'Data Type Consistency',
        description: 'Field types must match schema definitions',
        status: 'passing',
        violations: 0,
        lastChecked: new Date(now.getTime() - Math.random() * 30000).toISOString()
      }
    ]);

    // Generate violations
    setViolations([
      {
        id: 'violation_001',
        rule: 'Date Format Validation',
        severity: 'critical',
        description: 'Invalid date format in encounter.admission_date',
        count: 3,
        lastOccurrence: new Date(now.getTime() - Math.random() * 300000).toISOString(),
        affectedRecords: 15
      },
      {
        id: 'violation_002',
        rule: 'Required Field Validation',
        severity: 'warning',
        description: 'Missing patient.gender in 5 records',
        count: 1,
        lastOccurrence: new Date(now.getTime() - Math.random() * 600000).toISOString(),
        affectedRecords: 5
      }
    ]);
  };

  const getStatusColor = (status) => {
    const colors = {
      healthy: 'green',
      warning: 'orange',
      critical: 'red',
      passing: 'green',
      failing: 'red'
    };
    return colors[status] || 'default';
  };

  const getSeverityColor = (severity) => {
    const colors = {
      critical: 'red',
      warning: 'orange',
      info: 'blue'
    };
    return colors[severity] || 'default';
  };

  const getScoreColor = (score) => {
    if (score >= 90) return '#52c41a';
    if (score >= 80) return '#1890ff';
    if (score >= 70) return '#faad14';
    return '#ff4d4f';
  };

  const dataSourceColumns = [
    {
      title: 'Data Source',
      dataIndex: 'name',
      key: 'name',
      render: (text, record) => (
        <Space>
          <Text strong>{text}</Text>
          <Tag color="blue">{record.type}</Tag>
        </Space>
      )
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={getStatusColor(status)}>
          {status.toUpperCase()}
        </Tag>
      )
    },
    {
      title: 'Quality Score',
      dataIndex: 'score',
      key: 'score',
      render: (score) => (
        <Space>
          <Progress
            type="circle"
            size={40}
            percent={score}
            strokeColor={getScoreColor(score)}
          />
          <Text>{score.toFixed(1)}%</Text>
        </Space>
      )
    },
    {
      title: 'Completeness',
      dataIndex: 'completeness',
      key: 'completeness',
      render: (completeness) => `${completeness.toFixed(1)}%`
    },
    {
      title: 'Accuracy',
      dataIndex: 'accuracy',
      key: 'accuracy',
      render: (accuracy) => `${accuracy.toFixed(1)}%`
    },
    {
      title: 'Latency',
      dataIndex: 'latency',
      key: 'latency',
      render: (latency) => `${latency.toFixed(0)}ms`
    },
    {
      title: 'Last Sync',
      dataIndex: 'lastSync',
      key: 'lastSync',
      render: (text) => new Date(text).toLocaleString()
    }
  ];

  const ruleColumns = [
    {
      title: 'Rule Name',
      dataIndex: 'name',
      key: 'name',
      render: (text) => <Text strong>{text}</Text>
    },
    {
      title: 'Description',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={getStatusColor(status)}>
          {status.toUpperCase()}
        </Tag>
      )
    },
    {
      title: 'Violations',
      dataIndex: 'violations',
      key: 'violations',
      render: (violations) => (
        <Badge 
          count={violations} 
          color={violations === 0 ? 'green' : violations < 3 ? 'orange' : 'red'}
        />
      )
    },
    {
      title: 'Last Checked',
      dataIndex: 'lastChecked',
      key: 'lastChecked',
      render: (text) => new Date(text).toLocaleString()
    }
  ];

  const violationColumns = [
    {
      title: 'Rule',
      dataIndex: 'rule',
      key: 'rule',
      render: (text) => <Text strong>{text}</Text>
    },
    {
      title: 'Severity',
      dataIndex: 'severity',
      key: 'severity',
      render: (severity) => (
        <Tag color={getSeverityColor(severity)}>
          {severity.toUpperCase()}
        </Tag>
      )
    },
    {
      title: 'Description',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true
    },
    {
      title: 'Count',
      dataIndex: 'count',
      key: 'count',
      render: (count) => <Badge count={count} color="red" />
    },
    {
      title: 'Affected Records',
      dataIndex: 'affectedRecords',
      key: 'affectedRecords',
      render: (records) => <Text>{records}</Text>
    },
    {
      title: 'Last Occurrence',
      dataIndex: 'lastOccurrence',
      key: 'lastOccurrence',
      render: (text) => new Date(text).toLocaleString()
    }
  ];

  const qualityDimensions = [
    { name: 'Completeness', value: qualityMetrics.overall?.completeness || 0, color: '#1890ff' },
    { name: 'Accuracy', value: qualityMetrics.overall?.accuracy || 0, color: '#52c41a' },
    { name: 'Consistency', value: qualityMetrics.overall?.consistency || 0, color: '#faad14' },
    { name: 'Validity', value: qualityMetrics.overall?.validity || 0, color: '#722ed1' },
    { name: 'Timeliness', value: qualityMetrics.overall?.timeliness || 0, color: '#13c2c2' }
  ];

  return (
    <div style={{ padding: '24px' }}>
      <Row gutter={[16, 16]}>
        {/* Header */}
        <Col span={24}>
          <Card>
            <Row justify="space-between" align="middle">
              <Col>
                <Space>
                  <Title level={3} style={{ margin: 0 }}>
                    Data Quality Monitor
                  </Title>
                  <Badge 
                    status={isMonitoring ? 'processing' : 'default'} 
                    text={isMonitoring ? 'Live' : 'Paused'}
                  />
                  <Tag color={getScoreColor(qualityMetrics.overall?.score || 0)}>
                    {qualityMetrics.overall?.score?.toFixed(1) || 0}% Quality
                  </Tag>
                </Space>
              </Col>
              <Col>
                <Space>
                  <Switch
                    checked={isMonitoring}
                    onChange={setIsMonitoring}
                    checkedChildren="Live"
                    unCheckedChildren="Paused"
                  />
                  <Button icon={<ReloadOutlined />} onClick={generateQualityMetrics}>
                    Refresh
                  </Button>
                  <Button icon={<SettingOutlined />}>
                    Settings
                  </Button>
                </Space>
              </Col>
            </Row>
          </Card>
        </Col>

        {/* Quality Overview */}
        <Col span={24}>
          <Card title="Data Quality Overview">
            <Row gutter={16}>
              <Col span={6}>
                <Card size="small">
                  <Statistic
                    title="Overall Quality Score"
                    value={qualityMetrics.overall?.score?.toFixed(1) || 0}
                    suffix="%"
                    valueStyle={{ color: getScoreColor(qualityMetrics.overall?.score || 0) }}
                  />
                  <Progress 
                    percent={qualityMetrics.overall?.score || 0} 
                    strokeColor={getScoreColor(qualityMetrics.overall?.score || 0)}
                    size="small"
                  />
                </Card>
              </Col>
              <Col span={6}>
                <Card size="small">
                  <Statistic
                    title="Completeness"
                    value={qualityMetrics.overall?.completeness?.toFixed(1) || 0}
                    suffix="%"
                    valueStyle={{ color: getScoreColor(qualityMetrics.overall?.completeness || 0) }}
                  />
                </Card>
              </Col>
              <Col span={6}>
                <Card size="small">
                  <Statistic
                    title="Accuracy"
                    value={qualityMetrics.overall?.accuracy?.toFixed(1) || 0}
                    suffix="%"
                    valueStyle={{ color: getScoreColor(qualityMetrics.overall?.accuracy || 0) }}
                  />
                </Card>
              </Col>
              <Col span={6}>
                <Card size="small">
                  <Statistic
                    title="Consistency"
                    value={qualityMetrics.overall?.consistency?.toFixed(1) || 0}
                    suffix="%"
                    valueStyle={{ color: getScoreColor(qualityMetrics.overall?.consistency || 0) }}
                  />
                </Card>
              </Col>
            </Row>
          </Card>
        </Col>

        {/* Quality Trends */}
        <Col span={12}>
          <Card title="Quality Trends">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={qualityHistory}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="timestamp" tickFormatter={(value) => new Date(value).toLocaleTimeString()} />
                <YAxis domain={[0, 100]} />
                <RechartsTooltip />
                <Line type="monotone" dataKey="overall.score" stroke="#1890ff" strokeWidth={2} name="Overall Score" />
                <Line type="monotone" dataKey="overall.completeness" stroke="#52c41a" strokeWidth={2} name="Completeness" />
                <Line type="monotone" dataKey="overall.accuracy" stroke="#faad14" strokeWidth={2} name="Accuracy" />
              </LineChart>
            </ResponsiveContainer>
          </Card>
        </Col>

        <Col span={12}>
          <Card title="Quality Dimensions">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={qualityDimensions}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value.toFixed(1)}%`}
                >
                  {qualityDimensions.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <RechartsTooltip />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </Col>

        {/* Detailed Metrics */}
        <Col span={24}>
          <Card title="Detailed Quality Metrics">
            <Tabs defaultActiveKey="sources">
              <TabPane tab="Data Sources" key="sources">
                <Table
                  columns={dataSourceColumns}
                  dataSource={dataSources}
                  rowKey="name"
                  pagination={false}
                  size="small"
                />
              </TabPane>
              <TabPane tab="Quality Rules" key="rules">
                <Table
                  columns={ruleColumns}
                  dataSource={qualityRules}
                  rowKey="id"
                  pagination={false}
                  size="small"
                />
              </TabPane>
              <TabPane tab="Violations" key="violations">
                <Table
                  columns={violationColumns}
                  dataSource={violations}
                  rowKey="id"
                  pagination={false}
                  size="small"
                />
              </TabPane>
            </Tabs>
          </Card>
        </Col>

        {/* Quality Alerts */}
        {qualityMetrics.violations && qualityMetrics.violations.critical > 0 && (
          <Col span={24}>
            <Alert
              message={`${qualityMetrics.violations.critical} Critical Quality Issues Detected`}
              description="Immediate attention required for data quality violations"
              type="error"
              showIcon
              action={
                <Button size="small" danger>
                  View Details
                </Button>
              }
            />
          </Col>
        )}
      </Row>
    </div>
  );
};

export default DataQualityMonitor;
