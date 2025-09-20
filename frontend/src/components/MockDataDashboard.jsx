import React, { useState, useEffect } from 'react';
import {
  Card,
  Row,
  Col,
  Statistic,
  Table,
  Tag,
  Badge,
  Space,
  Button,
  Typography,
  Timeline,
  Alert,
  Progress,
  Divider,
  Tabs,
  List,
  Avatar,
  Tooltip
} from 'antd';
import {
  ExclamationCircleOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  DollarOutlined,
  MedicineBoxOutlined,
  DatabaseOutlined,
  SecurityScanOutlined,
  BellOutlined,
  UserOutlined,
  RobotOutlined,
  AlertOutlined,
  SyncOutlined,
  PlayCircleOutlined,
  PauseCircleOutlined
} from '@ant-design/icons';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { mockAnomalyDataGenerator } from '../services/mockAnomalyData';

const { Title, Text } = Typography;
const { TabPane } = Tabs;

const MockDataDashboard = () => {
  const [mockData, setMockData] = useState({});
  const [isLive, setIsLive] = useState(true);
  const [intervalId, setIntervalId] = useState(null);

  useEffect(() => {
    loadMockData();
    if (isLive) {
      startLiveUpdates();
    }
    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [isLive]);

  const loadMockData = () => {
    const data = mockAnomalyDataGenerator.getAllMockData();
    setMockData(data);
  };

  const startLiveUpdates = () => {
    const interval = setInterval(() => {
      // Generate new mock data periodically
      const newAnomaly = mockAnomalyDataGenerator.generateNewAnomaly();
      if (newAnomaly) {
        setMockData(prev => ({
          ...prev,
          anomalies: [newAnomaly, ...prev.anomalies.slice(0, 19)] // Keep last 20
        }));
      }
    }, 15000); // Update every 15 seconds
    setIntervalId(interval);
  };

  const getSeverityColor = (severity) => {
    const colors = {
      critical: 'red',
      high: 'orange',
      medium: 'blue',
      low: 'green'
    };
    return colors[severity] || 'default';
  };

  const getPriorityColor = (priority) => {
    const colors = {
      critical: 'red',
      high: 'orange',
      medium: 'blue',
      low: 'green'
    };
    return colors[priority] || 'default';
  };

  const formatTimestamp = (timestamp) => {
    const time = new Date(timestamp);
    return time.toLocaleString();
  };

  // Generate mock chart data
  const generateChartData = () => {
    const data = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      data.push({
        date: date.toLocaleDateString(),
        anomalies: Math.floor(Math.random() * 20) + 5,
        tasks: Math.floor(Math.random() * 15) + 3,
        revenue: Math.floor(Math.random() * 50000) + 100000
      });
    }
    return data;
  };

  const chartData = generateChartData();

  const anomalyColumns = [
    {
      title: 'Anomaly ID',
      dataIndex: 'anomaly_id',
      key: 'anomaly_id',
      width: 150,
      render: (text) => <code>{text}</code>
    },
    {
      title: 'Type',
      dataIndex: 'anomaly_class',
      key: 'anomaly_class',
      width: 120,
      render: (text) => <Tag color="blue">{text.replace('_', ' ')}</Tag>
    },
    {
      title: 'Severity',
      dataIndex: 'severity',
      key: 'severity',
      width: 100,
      render: (severity) => (
        <Tag color={getSeverityColor(severity)}>
          {severity.toUpperCase()}
        </Tag>
      )
    },
    {
      title: 'ARS',
      dataIndex: 'ars',
      key: 'ars',
      width: 80,
      render: (ars) => (
        <Badge
          count={ars.toFixed(1)}
          style={{
            backgroundColor: ars >= 80 ? '#ff4d4f' : ars >= 60 ? '#faad14' : ars >= 40 ? '#1890ff' : '#52c41a'
          }}
        />
      )
    },
    {
      title: 'Detector',
      dataIndex: 'detector',
      key: 'detector',
      width: 120
    },
    {
      title: 'Created',
      dataIndex: 'created_ts',
      key: 'created_ts',
      width: 150,
      render: (text) => formatTimestamp(text)
    }
  ];

  const taskColumns = [
    {
      title: 'Task ID',
      dataIndex: 'task_id',
      key: 'task_id',
      width: 150,
      render: (text) => <code>{text}</code>
    },
    {
      title: 'Type',
      dataIndex: 'task_type',
      key: 'task_type',
      width: 120,
      render: (text) => <Tag color="blue">{text.replace('_', ' ')}</Tag>
    },
    {
      title: 'Priority',
      dataIndex: 'priority',
      key: 'priority',
      width: 100,
      render: (priority) => (
        <Tag color={getPriorityColor(priority)}>
          {priority.toUpperCase()}
        </Tag>
      )
    },
    {
      title: 'Assigned To',
      dataIndex: 'assigned_to',
      key: 'assigned_to',
      width: 120,
      render: (text) => text || <Tag color="gray">Unassigned</Tag>
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status) => (
        <Tag color={getSeverityColor(status)}>
          {status.replace('_', ' ').toUpperCase()}
        </Tag>
      )
    },
    {
      title: 'SLA',
      key: 'sla',
      width: 100,
      render: (_, record) => {
        const now = new Date();
        const due = new Date(record.due_ts);
        const hoursLeft = (due - now) / (1000 * 60 * 60);
        const isOverdue = hoursLeft < 0;
        
        return (
          <div>
            <div style={{ color: isOverdue ? '#ff4d4f' : '#52c41a' }}>
              {isOverdue ? 'OVERDUE' : `${Math.ceil(hoursLeft)}h left`}
            </div>
            <Progress
              percent={Math.max(0, Math.min(100, (record.sla_hours - hoursLeft) / record.sla_hours * 100))}
              size="small"
              status={isOverdue ? 'exception' : 'active'}
            />
          </div>
        );
      }
    }
  ];

  const notificationColumns = [
    {
      title: 'Type',
      dataIndex: 'type',
      key: 'type',
      width: 120,
      render: (type) => <Tag color="blue">{type.replace('_', ' ')}</Tag>
    },
    {
      title: 'Title',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true
    },
    {
      title: 'Priority',
      dataIndex: 'priority',
      key: 'priority',
      width: 100,
      render: (priority) => (
        <Tag color={getPriorityColor(priority)}>
          {priority.toUpperCase()}
        </Tag>
      )
    },
    {
      title: 'Read',
      dataIndex: 'read',
      key: 'read',
      width: 80,
      render: (read) => (
        <Badge status={read ? 'default' : 'processing'} text={read ? 'Read' : 'Unread'} />
      )
    },
    {
      title: 'Time',
      dataIndex: 'timestamp',
      key: 'timestamp',
      width: 150,
      render: (text) => formatTimestamp(text)
    }
  ];

  return (
    <div style={{ padding: '24px' }}>
      <div style={{ marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Title level={2}>Mock Data Dashboard</Title>
        <Space>
          <Button
            type={isLive ? 'primary' : 'default'}
            icon={isLive ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
            onClick={() => setIsLive(!isLive)}
          >
            {isLive ? 'Pause Live Updates' : 'Start Live Updates'}
          </Button>
          <Button icon={<SyncOutlined />} onClick={loadMockData}>
            Refresh Data
          </Button>
        </Space>
      </div>

      {/* Key Metrics */}
      <Row gutter={16} style={{ marginBottom: '24px' }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="Total Anomalies"
              value={mockData.anomalies?.length || 0}
              prefix={<ExclamationCircleOutlined />}
              valueStyle={{ color: '#ff4d4f' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Active Tasks"
              value={mockData.tasks?.filter(t => t.status !== 'completed').length || 0}
              prefix={<ClockCircleOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Unread Notifications"
              value={mockData.notifications?.filter(n => !n.read).length || 0}
              prefix={<BellOutlined />}
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Revenue Impact"
              value={mockData.metrics?.business_impact?.revenue_recovered || 0}
              prefix={<DollarOutlined />}
              valueStyle={{ color: '#52c41a' }}
              formatter={(value) => `$${value.toLocaleString()}`}
            />
          </Card>
        </Col>
      </Row>

      {/* Charts */}
      <Row gutter={16} style={{ marginBottom: '24px' }}>
        <Col span={12}>
          <Card title="Anomalies & Tasks Over Time">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <RechartsTooltip />
                <Line type="monotone" dataKey="anomalies" stroke="#ff4d4f" strokeWidth={2} />
                <Line type="monotone" dataKey="tasks" stroke="#1890ff" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </Card>
        </Col>
        <Col span={12}>
          <Card title="Anomaly Distribution by Class">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={Object.entries(mockData.metrics?.detection_metrics?.anomalies_by_class || {}).map(([name, value]) => ({
                    name: name.replace('_', ' '),
                    value
                  }))}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {Object.entries(mockData.metrics?.detection_metrics?.anomalies_by_class || {}).map((_, index) => (
                    <Cell key={`cell-${index}`} fill={['#ff4d4f', '#52c41a', '#1890ff', '#faad14', '#722ed1', '#8c8c8c'][index % 6]} />
                  ))}
                </Pie>
                <RechartsTooltip />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>

      {/* Detailed Tables */}
      <Tabs defaultActiveKey="anomalies">
        <TabPane tab="Anomalies" key="anomalies">
          <Card>
            <Table
              columns={anomalyColumns}
              dataSource={mockData.anomalies || []}
              rowKey="anomaly_id"
              pagination={{ pageSize: 10 }}
              scroll={{ x: 800 }}
            />
          </Card>
        </TabPane>
        
        <TabPane tab="Tasks" key="tasks">
          <Card>
            <Table
              columns={taskColumns}
              dataSource={mockData.tasks || []}
              rowKey="task_id"
              pagination={{ pageSize: 10 }}
              scroll={{ x: 800 }}
            />
          </Card>
        </TabPane>
        
        <TabPane tab="Notifications" key="notifications">
          <Card>
            <Table
              columns={notificationColumns}
              dataSource={mockData.notifications || []}
              rowKey="id"
              pagination={{ pageSize: 10 }}
              scroll={{ x: 800 }}
            />
          </Card>
        </TabPane>
        
        <TabPane tab="Messages" key="messages">
          <Card>
            <List
              dataSource={mockData.messages || []}
              renderItem={(message) => (
                <List.Item>
                  <List.Item.Meta
                    avatar={
                      <Avatar 
                        icon={<UserOutlined />}
                        style={{ backgroundColor: '#1890ff' }}
                      />
                    }
                    title={
                      <Space>
                        <Text strong>{message.sender}</Text>
                        <Tag color={getPriorityColor(message.priority)}>
                          {message.priority.toUpperCase()}
                        </Tag>
                        <Text type="secondary" style={{ fontSize: '12px' }}>
                          {formatTimestamp(message.timestamp)}
                        </Text>
                      </Space>
                    }
                    description={message.message}
                  />
                </List.Item>
              )}
            />
          </Card>
        </TabPane>
        
        <TabPane tab="Activity Timeline" key="timeline">
          <Card>
            <Timeline>
              {mockData.anomalies?.slice(0, 10).map((anomaly, index) => (
                <Timeline.Item
                  key={anomaly.anomaly_id}
                  color={getSeverityColor(anomaly.severity)}
                >
                  <div>
                    <Text strong>Anomaly Detected: {anomaly.scenario || 'Unknown'}</Text>
                    <br />
                    <Text type="secondary">
                      {anomaly.description} - ARS: {anomaly.ars}
                    </Text>
                    <br />
                    <Space>
                      <Tag color={getSeverityColor(anomaly.severity)}>
                        {anomaly.severity.toUpperCase()}
                      </Tag>
                      <Tag color="blue">{anomaly.anomaly_class}</Tag>
                    </Space>
                  </div>
                </Timeline.Item>
              ))}
            </Timeline>
          </Card>
        </TabPane>
      </Tabs>

      {/* Live Status */}
      {isLive && (
        <Alert
          message="Live Updates Active"
          description="Mock data is being generated and updated in real-time. New anomalies, tasks, and notifications will appear automatically."
          type="info"
          showIcon
          style={{ marginTop: '24px' }}
        />
      )}
    </div>
  );
};

export default MockDataDashboard;
