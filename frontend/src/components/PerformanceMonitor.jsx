import React, { useState, useEffect, useRef } from 'react';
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
  Slider
} from 'antd';
import {
  DashboardOutlined,
  ThunderboltOutlined,
  DatabaseOutlined,
  CloudOutlined,
  WarningOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  ReloadOutlined,
  SettingOutlined,
  LineChartOutlined,
  BarChartOutlined
} from '@ant-design/icons';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, AreaChart, Area, BarChart, Bar } from 'recharts';

const { Title, Text } = Typography;

const PerformanceMonitor = () => {
  const [metrics, setMetrics] = useState({});
  const [isMonitoring, setIsMonitoring] = useState(true);
  const [alertThresholds, setAlertThresholds] = useState({});
  const [performanceHistory, setPerformanceHistory] = useState([]);
  const [systemHealth, setSystemHealth] = useState({});
  const [anomalyMetrics, setAnomalyMetrics] = useState({});
  const [intervalId, setIntervalId] = useState(null);

  useEffect(() => {
    if (isMonitoring) {
      startMonitoring();
    } else {
      stopMonitoring();
    }
    return () => stopMonitoring();
  }, [isMonitoring]);

  const startMonitoring = () => {
    const interval = setInterval(() => {
      generatePerformanceMetrics();
    }, 1000); // Update every second
    setIntervalId(interval);
  };

  const stopMonitoring = () => {
    if (intervalId) {
      clearInterval(intervalId);
      setIntervalId(null);
    }
  };

  const generatePerformanceMetrics = () => {
    const now = new Date();
    const newMetrics = {
      timestamp: now.toISOString(),
      cpu: {
        usage: Math.random() * 100,
        cores: 8,
        temperature: 45 + Math.random() * 20
      },
      memory: {
        usage: 60 + Math.random() * 30,
        total: 32,
        available: 32 - (60 + Math.random() * 30) * 0.32
      },
      disk: {
        usage: 40 + Math.random() * 20,
        total: 1000,
        available: 1000 - (40 + Math.random() * 20) * 10
      },
      network: {
        inbound: Math.random() * 1000,
        outbound: Math.random() * 500,
        latency: 10 + Math.random() * 50
      },
      database: {
        connections: 50 + Math.floor(Math.random() * 100),
        queryTime: 10 + Math.random() * 100,
        cacheHitRate: 85 + Math.random() * 10
      },
      anomalyDetection: {
        processingTime: 5 + Math.random() * 20,
        throughput: 100 + Math.floor(Math.random() * 500),
        accuracy: 90 + Math.random() * 8,
        falsePositiveRate: 2 + Math.random() * 3
      }
    };

    setMetrics(newMetrics);
    setPerformanceHistory(prev => [...prev.slice(-59), newMetrics]); // Keep last 60 data points
    
    // Update system health
    setSystemHealth({
      overall: calculateOverallHealth(newMetrics),
      status: getSystemStatus(newMetrics),
      alerts: generateAlerts(newMetrics)
    });

    // Update anomaly detection metrics
    setAnomalyMetrics({
      totalAnomalies: 247 + Math.floor(Math.random() * 10),
      activeDetectors: 10,
      avgProcessingTime: newMetrics.anomalyDetection.processingTime,
      accuracyRate: newMetrics.anomalyDetection.accuracy,
      falsePositiveRate: newMetrics.anomalyDetection.falsePositiveRate
    });
  };

  const calculateOverallHealth = (metrics) => {
    const cpuHealth = metrics.cpu.usage < 80 ? 1 : 0;
    const memoryHealth = metrics.memory.usage < 85 ? 1 : 0;
    const diskHealth = metrics.disk.usage < 90 ? 1 : 0;
    const networkHealth = metrics.network.latency < 100 ? 1 : 0;
    
    return (cpuHealth + memoryHealth + diskHealth + networkHealth) / 4 * 100;
  };

  const getSystemStatus = (metrics) => {
    const health = calculateOverallHealth(metrics);
    if (health >= 90) return 'excellent';
    if (health >= 75) return 'good';
    if (health >= 50) return 'warning';
    return 'critical';
  };

  const generateAlerts = (metrics) => {
    const alerts = [];
    
    if (metrics.cpu.usage > 80) {
      alerts.push({
        type: 'cpu',
        severity: 'warning',
        message: `High CPU usage: ${metrics.cpu.usage.toFixed(1)}%`
      });
    }
    
    if (metrics.memory.usage > 85) {
      alerts.push({
        type: 'memory',
        severity: 'critical',
        message: `High memory usage: ${metrics.memory.usage.toFixed(1)}%`
      });
    }
    
    if (metrics.disk.usage > 90) {
      alerts.push({
        type: 'disk',
        severity: 'critical',
        message: `High disk usage: ${metrics.disk.usage.toFixed(1)}%`
      });
    }
    
    if (metrics.network.latency > 100) {
      alerts.push({
        type: 'network',
        severity: 'warning',
        message: `High network latency: ${metrics.network.latency.toFixed(1)}ms`
      });
    }
    
    return alerts;
  };

  const getStatusColor = (status) => {
    const colors = {
      excellent: 'green',
      good: 'blue',
      warning: 'orange',
      critical: 'red'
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

  const performanceColumns = [
    {
      title: 'Metric',
      dataIndex: 'metric',
      key: 'metric',
      render: (text) => <Text strong>{text}</Text>
    },
    {
      title: 'Current Value',
      dataIndex: 'value',
      key: 'value',
      render: (value, record) => (
        <Space>
          <Text>{value}</Text>
          {record.unit && <Text type="secondary">{record.unit}</Text>}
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
      title: 'Trend',
      dataIndex: 'trend',
      key: 'trend',
      render: (trend) => (
        <Space>
          {trend === 'up' && <Text type="danger">↗</Text>}
          {trend === 'down' && <Text type="success">↘</Text>}
          {trend === 'stable' && <Text type="secondary">→</Text>}
        </Space>
      )
    }
  ];

  const performanceData = [
    {
      key: 'cpu',
      metric: 'CPU Usage',
      value: `${metrics.cpu?.usage?.toFixed(1) || 0}%`,
      unit: '',
      status: metrics.cpu?.usage > 80 ? 'warning' : 'good',
      trend: 'stable'
    },
    {
      key: 'memory',
      metric: 'Memory Usage',
      value: `${metrics.memory?.usage?.toFixed(1) || 0}%`,
      unit: '',
      status: metrics.memory?.usage > 85 ? 'critical' : 'good',
      trend: 'up'
    },
    {
      key: 'disk',
      metric: 'Disk Usage',
      value: `${metrics.disk?.usage?.toFixed(1) || 0}%`,
      unit: '',
      status: metrics.disk?.usage > 90 ? 'critical' : 'good',
      trend: 'stable'
    },
    {
      key: 'network',
      metric: 'Network Latency',
      value: `${metrics.network?.latency?.toFixed(1) || 0}`,
      unit: 'ms',
      status: metrics.network?.latency > 100 ? 'warning' : 'good',
      trend: 'down'
    },
    {
      key: 'database',
      metric: 'Query Time',
      value: `${metrics.database?.queryTime?.toFixed(1) || 0}`,
      unit: 'ms',
      status: metrics.database?.queryTime > 100 ? 'warning' : 'good',
      trend: 'stable'
    },
    {
      key: 'anomaly',
      metric: 'Anomaly Processing',
      value: `${metrics.anomalyDetection?.processingTime?.toFixed(1) || 0}`,
      unit: 'ms',
      status: metrics.anomalyDetection?.processingTime > 50 ? 'warning' : 'good',
      trend: 'down'
    }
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
                    Performance Monitor
                  </Title>
                  <Badge 
                    status={isMonitoring ? 'processing' : 'default'} 
                    text={isMonitoring ? 'Live' : 'Paused'}
                  />
                  <Tag color={getStatusColor(systemHealth.status)}>
                    {systemHealth.status?.toUpperCase()}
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
                  <Button icon={<ReloadOutlined />} onClick={generatePerformanceMetrics}>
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

        {/* System Health Overview */}
        <Col span={24}>
          <Card title="System Health Overview">
            <Row gutter={16}>
              <Col span={6}>
                <Card size="small">
                  <Statistic
                    title="Overall Health"
                    value={systemHealth.overall?.toFixed(1) || 0}
                    suffix="%"
                    valueStyle={{ 
                      color: systemHealth.overall >= 90 ? '#52c41a' : 
                             systemHealth.overall >= 75 ? '#1890ff' : 
                             systemHealth.overall >= 50 ? '#faad14' : '#ff4d4f'
                    }}
                  />
                  <Progress 
                    percent={systemHealth.overall || 0} 
                    strokeColor={systemHealth.overall >= 90 ? '#52c41a' : 
                                 systemHealth.overall >= 75 ? '#1890ff' : 
                                 systemHealth.overall >= 50 ? '#faad14' : '#ff4d4f'}
                    size="small"
                  />
                </Card>
              </Col>
              <Col span={6}>
                <Card size="small">
                  <Statistic
                    title="CPU Usage"
                    value={metrics.cpu?.usage?.toFixed(1) || 0}
                    suffix="%"
                    valueStyle={{ 
                      color: metrics.cpu?.usage > 80 ? '#ff4d4f' : '#52c41a'
                    }}
                  />
                  <Progress 
                    percent={metrics.cpu?.usage || 0} 
                    strokeColor={metrics.cpu?.usage > 80 ? '#ff4d4f' : '#52c41a'}
                    size="small"
                  />
                </Card>
              </Col>
              <Col span={6}>
                <Card size="small">
                  <Statistic
                    title="Memory Usage"
                    value={metrics.memory?.usage?.toFixed(1) || 0}
                    suffix="%"
                    valueStyle={{ 
                      color: metrics.memory?.usage > 85 ? '#ff4d4f' : '#52c41a'
                    }}
                  />
                  <Progress 
                    percent={metrics.memory?.usage || 0} 
                    strokeColor={metrics.memory?.usage > 85 ? '#ff4d4f' : '#52c41a'}
                    size="small"
                  />
                </Card>
              </Col>
              <Col span={6}>
                <Card size="small">
                  <Statistic
                    title="Disk Usage"
                    value={metrics.disk?.usage?.toFixed(1) || 0}
                    suffix="%"
                    valueStyle={{ 
                      color: metrics.disk?.usage > 90 ? '#ff4d4f' : '#52c41a'
                    }}
                  />
                  <Progress 
                    percent={metrics.disk?.usage || 0} 
                    strokeColor={metrics.disk?.usage > 90 ? '#ff4d4f' : '#52c41a'}
                    size="small"
                  />
                </Card>
              </Col>
            </Row>
          </Card>
        </Col>

        {/* Performance Charts */}
        <Col span={12}>
          <Card title="System Performance Trends">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={performanceHistory}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="timestamp" tickFormatter={(value) => new Date(value).toLocaleTimeString()} />
                <YAxis />
                <RechartsTooltip />
                <Line type="monotone" dataKey="cpu.usage" stroke="#ff4d4f" strokeWidth={2} name="CPU %" />
                <Line type="monotone" dataKey="memory.usage" stroke="#1890ff" strokeWidth={2} name="Memory %" />
                <Line type="monotone" dataKey="disk.usage" stroke="#52c41a" strokeWidth={2} name="Disk %" />
              </LineChart>
            </ResponsiveContainer>
          </Card>
        </Col>

        <Col span={12}>
          <Card title="Anomaly Detection Performance">
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={performanceHistory}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="timestamp" tickFormatter={(value) => new Date(value).toLocaleTimeString()} />
                <YAxis />
                <RechartsTooltip />
                <Area type="monotone" dataKey="anomalyDetection.throughput" stroke="#722ed1" fill="#722ed1" fillOpacity={0.3} name="Throughput" />
                <Area type="monotone" dataKey="anomalyDetection.accuracy" stroke="#faad14" fill="#faad14" fillOpacity={0.3} name="Accuracy %" />
              </AreaChart>
            </ResponsiveContainer>
          </Card>
        </Col>

        {/* Performance Metrics Table */}
        <Col span={24}>
          <Card title="Detailed Performance Metrics">
            <Table
              columns={performanceColumns}
              dataSource={performanceData}
              rowKey="key"
              pagination={false}
              size="small"
            />
          </Card>
        </Col>

        {/* System Alerts */}
        {systemHealth.alerts && systemHealth.alerts.length > 0 && (
          <Col span={24}>
            <Card title="System Alerts">
              {systemHealth.alerts.map((alert, index) => (
                <Alert
                  key={index}
                  message={alert.message}
                  type={alert.severity === 'critical' ? 'error' : 'warning'}
                  showIcon
                  style={{ marginBottom: '8px' }}
                />
              ))}
            </Card>
          </Col>
        )}

        {/* Anomaly Detection Metrics */}
        <Col span={24}>
          <Card title="Anomaly Detection System Metrics">
            <Row gutter={16}>
              <Col span={6}>
                <Statistic
                  title="Total Anomalies"
                  value={anomalyMetrics.totalAnomalies}
                  prefix={<WarningOutlined />}
                />
              </Col>
              <Col span={6}>
                <Statistic
                  title="Active Detectors"
                  value={anomalyMetrics.activeDetectors}
                  prefix={<ThunderboltOutlined />}
                />
              </Col>
              <Col span={6}>
                <Statistic
                  title="Avg Processing Time"
                  value={anomalyMetrics.avgProcessingTime?.toFixed(1) || 0}
                  suffix="ms"
                  prefix={<ClockCircleOutlined />}
                />
              </Col>
              <Col span={6}>
                <Statistic
                  title="Accuracy Rate"
                  value={anomalyMetrics.accuracyRate?.toFixed(1) || 0}
                  suffix="%"
                  prefix={<CheckCircleOutlined />}
                />
              </Col>
            </Row>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default PerformanceMonitor;
