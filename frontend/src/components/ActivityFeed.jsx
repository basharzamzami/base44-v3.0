import React, { useState, useEffect } from 'react';
import {
  Card,
  List,
  Avatar,
  Typography,
  Tag,
  Space,
  Timeline,
  Badge,
  Button,
  Divider,
  Tooltip,
  Progress
} from 'antd';
import {
  ExclamationCircleOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  UserOutlined,
  RobotOutlined,
  MedicineBoxOutlined,
  DollarOutlined,
  DatabaseOutlined,
  SecurityScanOutlined,
  SettingOutlined,
  AlertOutlined,
  SyncOutlined,
  PlayCircleOutlined,
  PauseCircleOutlined
} from '@ant-design/icons';
import { mockAnomalyDataGenerator } from '../services/mockAnomalyData';

const { Text, Title } = Typography;

const ActivityFeed = () => {
  const [activities, setActivities] = useState([]);
  const [isLive, setIsLive] = useState(true);
  const [intervalId, setIntervalId] = useState(null);

  useEffect(() => {
    loadInitialActivities();
    if (isLive) {
      startLiveUpdates();
    }
    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [isLive]);

  const loadInitialActivities = () => {
    const mockData = mockAnomalyDataGenerator.getAllMockData();
    const allActivities = [
      ...mockData.anomalies.map(anomaly => ({
        id: `anomaly-${anomaly.anomaly_id}`,
        type: 'anomaly_detected',
        timestamp: anomaly.created_ts,
        data: anomaly,
        priority: anomaly.severity
      })),
      ...mockData.tasks.map(task => ({
        id: `task-${task.task_id}`,
        type: 'task_created',
        timestamp: task.created_ts,
        data: task,
        priority: task.priority
      })),
      ...mockData.notifications.map(notif => ({
        id: `notif-${notif.id}`,
        type: 'notification_sent',
        timestamp: notif.timestamp,
        data: notif,
        priority: notif.priority
      }))
    ].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    setActivities(allActivities.slice(0, 50)); // Show last 50 activities
  };

  const startLiveUpdates = () => {
    const interval = setInterval(() => {
      generateNewActivity();
    }, 10000); // New activity every 10 seconds
    setIntervalId(interval);
  };

  const generateNewActivity = () => {
    const activityTypes = [
      'anomaly_detected',
      'task_completed',
      'auto_remediation',
      'model_update',
      'user_action',
      'system_event'
    ];

    const randomType = activityTypes[Math.floor(Math.random() * activityTypes.length)];
    const newActivity = createActivity(randomType);
    
    setActivities(prev => [newActivity, ...prev.slice(0, 49)]); // Keep last 50
  };

  const createActivity = (type) => {
    const timestamp = new Date().toISOString();
    const baseActivity = {
      id: `activity-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp,
      priority: ['critical', 'high', 'medium', 'low'][Math.floor(Math.random() * 4)]
    };

    switch (type) {
      case 'anomaly_detected':
        return {
          ...baseActivity,
          type: 'anomaly_detected',
          data: {
            anomaly_class: ['clinical_safety', 'rcm_billing', 'patient_flow'][Math.floor(Math.random() * 3)],
            detector: 'vitals_zscore',
            ars: 70 + Math.random() * 30,
            description: 'New anomaly detected in patient monitoring system'
          }
        };
      
      case 'task_completed':
        return {
          ...baseActivity,
          type: 'task_completed',
          data: {
            task_type: 'clinical_review',
            user: 'Dr. Martinez',
            description: 'Clinical safety review completed',
            resolution_time: '2.3 hours'
          }
        };
      
      case 'auto_remediation':
        return {
          ...baseActivity,
          type: 'auto_remediation',
          data: {
            action: 'inventory_adjustment',
            description: 'Inventory discrepancy automatically corrected',
            impact: '$500 saved'
          }
        };
      
      case 'model_update':
        return {
          ...baseActivity,
          type: 'model_update',
          data: {
            model: 'sepsis_risk_predictor',
            accuracy: 95.2,
            description: 'ML model retrained with improved accuracy'
          }
        };
      
      case 'user_action':
        return {
          ...baseActivity,
          type: 'user_action',
          data: {
            user: 'Jennifer Lee',
            action: 'claim_reviewed',
            description: 'Financial anomaly reviewed and resolved'
          }
        };
      
      case 'system_event':
        return {
          ...baseActivity,
          type: 'system_event',
          data: {
            event: 'connector_restored',
            description: 'Epic connector latency restored to normal',
            duration: '15 minutes'
          }
        };
      
      default:
        return baseActivity;
    }
  };

  const getActivityIcon = (type) => {
    const iconMap = {
      anomaly_detected: <ExclamationCircleOutlined style={{ color: '#ff4d4f' }} />,
      task_completed: <CheckCircleOutlined style={{ color: '#52c41a' }} />,
      auto_remediation: <RobotOutlined style={{ color: '#1890ff' }} />,
      model_update: <AlertOutlined style={{ color: '#722ed1' }} />,
      user_action: <UserOutlined style={{ color: '#1890ff' }} />,
      system_event: <SettingOutlined style={{ color: '#8c8c8c' }} />
    };
    return iconMap[type] || <ClockCircleOutlined />;
  };

  const getActivityColor = (type) => {
    const colors = {
      anomaly_detected: '#ff4d4f',
      task_completed: '#52c41a',
      auto_remediation: '#1890ff',
      model_update: '#722ed1',
      user_action: '#1890ff',
      system_event: '#8c8c8c'
    };
    return colors[type] || '#8c8c8c';
  };

  const getPriorityColor = (priority) => {
    const colors = {
      critical: '#ff4d4f',
      high: '#fa8c16',
      medium: '#1890ff',
      low: '#52c41a'
    };
    return colors[priority] || '#8c8c8c';
  };

  const formatTimestamp = (timestamp) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffMs = now - time;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return time.toLocaleDateString();
  };

  const renderActivityContent = (activity) => {
    const { type, data } = activity;

    switch (type) {
      case 'anomaly_detected':
        return (
          <div>
            <Text strong>Anomaly Detected</Text>
            <br />
            <Text type="secondary">
              {data.description} - ARS: {data.ars.toFixed(1)}
            </Text>
            <br />
            <Tag color={getActivityColor(type)} size="small">
              {data.anomaly_class.replace('_', ' ').toUpperCase()}
            </Tag>
          </div>
        );
      
      case 'task_completed':
        return (
          <div>
            <Text strong>Task Completed</Text>
            <br />
            <Text type="secondary">
              {data.description} by {data.user}
            </Text>
            <br />
            <Text type="secondary" style={{ fontSize: '12px' }}>
              Resolution time: {data.resolution_time}
            </Text>
          </div>
        );
      
      case 'auto_remediation':
        return (
          <div>
            <Text strong>Auto-Remediation Applied</Text>
            <br />
            <Text type="secondary">
              {data.description}
            </Text>
            <br />
            <Text type="secondary" style={{ fontSize: '12px' }}>
              Impact: {data.impact}
            </Text>
          </div>
        );
      
      case 'model_update':
        return (
          <div>
            <Text strong>Model Updated</Text>
            <br />
            <Text type="secondary">
              {data.description}
            </Text>
            <br />
            <Text type="secondary" style={{ fontSize: '12px' }}>
              {data.model}: {data.accuracy}% accuracy
            </Text>
          </div>
        );
      
      case 'user_action':
        return (
          <div>
            <Text strong>User Action</Text>
            <br />
            <Text type="secondary">
              {data.user}: {data.description}
            </Text>
          </div>
        );
      
      case 'system_event':
        return (
          <div>
            <Text strong>System Event</Text>
            <br />
            <Text type="secondary">
              {data.description}
            </Text>
            <br />
            <Text type="secondary" style={{ fontSize: '12px' }}>
              Duration: {data.duration}
            </Text>
          </div>
        );
      
      default:
        return <Text>Unknown activity</Text>;
    }
  };

  return (
    <Card 
      title={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Space>
            <Title level={5} style={{ margin: 0 }}>
              Live Activity Feed
            </Title>
            <Badge 
              status={isLive ? 'processing' : 'default'} 
              text={isLive ? 'Live' : 'Paused'}
            />
          </Space>
          <Space>
            <Button
              type="text"
              size="small"
              icon={isLive ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
              onClick={() => setIsLive(!isLive)}
            >
              {isLive ? 'Pause' : 'Resume'}
            </Button>
            <Button
              type="text"
              size="small"
              icon={<SyncOutlined />}
              onClick={loadInitialActivities}
            >
              Refresh
            </Button>
          </Space>
        </div>
      }
      style={{ height: '600px' }}
    >
      <div style={{ height: '500px', overflowY: 'auto' }}>
        <Timeline>
          {activities.map((activity, index) => (
            <Timeline.Item
              key={activity.id}
              dot={
                <Avatar 
                  size="small" 
                  icon={getActivityIcon(activity.type)}
                  style={{ backgroundColor: getActivityColor(activity.type) }}
                />
              }
            >
              <Card 
                size="small" 
                style={{ 
                  marginBottom: '8px',
                  borderLeft: `4px solid ${getActivityColor(activity.type)}`
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ flex: 1 }}>
                    {renderActivityContent(activity)}
                  </div>
                  <div style={{ textAlign: 'right', marginLeft: '16px' }}>
                    <Space direction="vertical" size="small">
                      <Text type="secondary" style={{ fontSize: '12px' }}>
                        {formatTimestamp(activity.timestamp)}
                      </Text>
                      <Tag 
                        color={getPriorityColor(activity.priority)} 
                        size="small"
                      >
                        {activity.priority.toUpperCase()}
                      </Tag>
                    </Space>
                  </div>
                </div>
              </Card>
            </Timeline.Item>
          ))}
        </Timeline>
      </div>
    </Card>
  );
};

export default ActivityFeed;
