import React, { useState, useEffect } from 'react';
import {
  Badge,
  Dropdown,
  List,
  Avatar,
  Button,
  Space,
  Tag,
  Typography,
  Divider,
  Tooltip,
  Modal,
  Card,
  Timeline,
  Alert
} from 'antd';
import {
  BellOutlined,
  ExclamationCircleOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  DollarOutlined,
  MedicineBoxOutlined,
  SettingOutlined,
  UserOutlined,
  RobotOutlined,
  SecurityScanOutlined,
  DatabaseOutlined,
  AlertOutlined,
  CloseOutlined
} from '@ant-design/icons';
import { mockAnomalyDataGenerator } from '../services/mockAnomalyData';

const { Text, Title } = Typography;

const NotificationCenter = () => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [visible, setVisible] = useState(false);
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [groupBy, setGroupBy] = useState('none');
  const [sortBy, setSortBy] = useState('timestamp');
  const [realTimeEnabled, setRealTimeEnabled] = useState(true);
  const [notificationSettings, setNotificationSettings] = useState({});

  useEffect(() => {
    loadNotifications();
    // Start generating new notifications periodically
    const interval = setInterval(() => {
      generateNewNotification();
    }, 45000); // New notification every 45 seconds

    return () => clearInterval(interval);
  }, []);

  const loadNotifications = () => {
    const mockData = mockAnomalyDataGenerator.getAllMockData();
    setNotifications(mockData.notifications);
    setUnreadCount(mockData.notifications.filter(n => !n.read).length);
  };

  const generateNewNotification = () => {
    const newNotifications = mockAnomalyDataGenerator.generateNotifications().slice(0, 1);
    if (newNotifications.length > 0) {
      setNotifications(prev => [newNotifications[0], ...prev]);
      setUnreadCount(prev => prev + 1);
    }
  };

  const markAsRead = (notificationId) => {
    setNotifications(prev => 
      prev.map(notif => 
        notif.id === notificationId ? { ...notif, read: true } : notif
      )
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const markAllAsRead = () => {
    setNotifications(prev => 
      prev.map(notif => ({ ...notif, read: true }))
    );
    setUnreadCount(0);
  };

  const dismissNotification = (notificationId) => {
    setNotifications(prev => 
      prev.filter(notif => notif.id !== notificationId)
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const getNotificationIcon = (type, category) => {
    const iconMap = {
      critical_alert: <ExclamationCircleOutlined style={{ color: '#ff4d4f' }} />,
      financial_alert: <DollarOutlined style={{ color: '#52c41a' }} />,
      operational_alert: <MedicineBoxOutlined style={{ color: '#1890ff' }} />,
      supply_alert: <DatabaseOutlined style={{ color: '#faad14' }} />,
      security_alert: <SecurityScanOutlined style={{ color: '#ff4d4f' }} />,
      system_alert: <SettingOutlined style={{ color: '#722ed1' }} />,
      task_assigned: <UserOutlined style={{ color: '#1890ff' }} />,
      sla_warning: <ClockCircleOutlined style={{ color: '#faad14' }} />,
      auto_remediation: <RobotOutlined style={{ color: '#52c41a' }} />,
      model_update: <AlertOutlined style={{ color: '#722ed1' }} />
    };
    return iconMap[type] || <BellOutlined />;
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

  const getCategoryColor = (category) => {
    const colors = {
      clinical_safety: '#ff4d4f',
      rcm_billing: '#52c41a',
      patient_flow: '#1890ff',
      supply_chain: '#faad14',
      security: '#ff4d4f',
      integration: '#722ed1',
      task_management: '#1890ff',
      ml_ops: '#722ed1'
    };
    return colors[category] || '#8c8c8c';
  };

  const formatTimestamp = (timestamp) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffMs = now - time;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  const notificationItems = notifications.map(notification => ({
    key: notification.id,
    label: (
      <div 
        style={{ 
          padding: '8px 0',
          borderBottom: '1px solid #f0f0f0',
          backgroundColor: notification.read ? '#fff' : '#f6ffed'
        }}
        onClick={() => markAsRead(notification.id)}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
          <Avatar 
            size="small" 
            icon={getNotificationIcon(notification.type, notification.category)}
            style={{ 
              backgroundColor: getCategoryColor(notification.category),
              flexShrink: 0,
              marginTop: '2px'
            }}
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Text strong={!notification.read} style={{ fontSize: '14px' }}>
                {notification.title}
              </Text>
              <Space>
                <Text type="secondary" style={{ fontSize: '12px' }}>
                  {formatTimestamp(notification.timestamp)}
                </Text>
                <Button
                  type="text"
                  size="small"
                  icon={<CloseOutlined />}
                  onClick={(e) => {
                    e.stopPropagation();
                    dismissNotification(notification.id);
                  }}
                />
              </Space>
            </div>
            <Text type="secondary" style={{ fontSize: '13px', display: 'block', marginTop: '4px' }}>
              {notification.message}
            </Text>
            <div style={{ marginTop: '8px' }}>
              <Space size="small">
                <Tag 
                  color={getPriorityColor(notification.priority)} 
                  size="small"
                >
                  {notification.priority.toUpperCase()}
                </Tag>
                <Tag 
                  color={getCategoryColor(notification.category)} 
                  size="small"
                >
                  {notification.category.replace('_', ' ').toUpperCase()}
                </Tag>
                {notification.action_required && (
                  <Tag color="red" size="small">
                    ACTION REQUIRED
                  </Tag>
                )}
              </Space>
            </div>
          </div>
        </div>
      </div>
    )
  }));

  const notificationContent = (
    <div style={{ width: '400px', maxHeight: '500px' }}>
      <div style={{ 
        padding: '12px 16px', 
        borderBottom: '1px solid #f0f0f0',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <Title level={5} style={{ margin: 0 }}>
          Notifications ({unreadCount} unread)
        </Title>
        <Space>
          <Button 
            type="link" 
            size="small" 
            onClick={markAllAsRead}
            disabled={unreadCount === 0}
          >
            Mark all read
          </Button>
          <Button 
            type="link" 
            size="small" 
            onClick={() => setVisible(true)}
          >
            View all
          </Button>
        </Space>
      </div>
      
      <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
        {notifications.length === 0 ? (
          <div style={{ 
            textAlign: 'center', 
            padding: '40px 20px',
            color: '#8c8c8c'
          }}>
            <BellOutlined style={{ fontSize: '24px', marginBottom: '8px' }} />
            <div>No notifications</div>
          </div>
        ) : (
          <List
            dataSource={notifications.slice(0, 10)}
            renderItem={(notification) => (
              <List.Item
                key={notification.id}
                style={{ 
                  padding: '12px 16px',
                  borderBottom: '1px solid #f0f0f0',
                  backgroundColor: notification.read ? '#fff' : '#f6ffed',
                  cursor: 'pointer'
                }}
                onClick={() => markAsRead(notification.id)}
              >
                <List.Item.Meta
                  avatar={
                    <Avatar 
                      size="small" 
                      icon={getNotificationIcon(notification.type, notification.category)}
                      style={{ backgroundColor: getCategoryColor(notification.category) }}
                    />
                  }
                  title={
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <Text strong={!notification.read} style={{ fontSize: '14px' }}>
                        {notification.title}
                      </Text>
                      <Text type="secondary" style={{ fontSize: '12px' }}>
                        {formatTimestamp(notification.timestamp)}
                      </Text>
                    </div>
                  }
                  description={
                    <div>
                      <Text type="secondary" style={{ fontSize: '13px', display: 'block', marginBottom: '8px' }}>
                        {notification.message}
                      </Text>
                      <Space size="small">
                        <Tag 
                          color={getPriorityColor(notification.priority)} 
                          size="small"
                        >
                          {notification.priority.toUpperCase()}
                        </Tag>
                        {notification.action_required && (
                          <Tag color="red" size="small">
                            ACTION REQUIRED
                          </Tag>
                        )}
                      </Space>
                    </div>
                  }
                />
              </List.Item>
            )}
          />
        )}
      </div>
    </div>
  );

  return (
    <>
      <Dropdown
        overlay={notificationContent}
        trigger={['click']}
        placement="bottomRight"
      >
        <Badge count={unreadCount} size="small">
          <Button 
            type="text" 
            icon={<BellOutlined />} 
            style={{ fontSize: '16px' }}
          />
        </Badge>
      </Dropdown>

      <Modal
        title="All Notifications"
        visible={visible}
        onCancel={() => setVisible(false)}
        footer={null}
        width={800}
        style={{ top: 20 }}
      >
        <div style={{ maxHeight: '600px', overflowY: 'auto' }}>
          <Timeline>
            {notifications.map((notification, index) => (
              <Timeline.Item
                key={notification.id}
                dot={
                  <Avatar 
                    size="small" 
                    icon={getNotificationIcon(notification.type, notification.category)}
                    style={{ backgroundColor: getCategoryColor(notification.category) }}
                  />
                }
              >
                <Card 
                  size="small" 
                  style={{ 
                    marginBottom: '16px',
                    backgroundColor: notification.read ? '#fff' : '#f6ffed'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1 }}>
                      <Title level={5} style={{ margin: '0 0 8px 0' }}>
                        {notification.title}
                      </Title>
                      <Text type="secondary" style={{ display: 'block', marginBottom: '12px' }}>
                        {notification.message}
                      </Text>
                      <Space wrap>
                        <Tag color={getPriorityColor(notification.priority)}>
                          {notification.priority.toUpperCase()}
                        </Tag>
                        <Tag color={getCategoryColor(notification.category)}>
                          {notification.category.replace('_', ' ').toUpperCase()}
                        </Tag>
                        {notification.action_required && (
                          <Tag color="red">ACTION REQUIRED</Tag>
                        )}
                        <Text type="secondary" style={{ fontSize: '12px' }}>
                          {formatTimestamp(notification.timestamp)}
                        </Text>
                      </Space>
                    </div>
                    <Space>
                      {!notification.read && (
                        <Button 
                          type="link" 
                          size="small"
                          onClick={() => markAsRead(notification.id)}
                        >
                          Mark read
                        </Button>
                      )}
                      <Button 
                        type="link" 
                        size="small"
                        danger
                        onClick={() => dismissNotification(notification.id)}
                      >
                        Dismiss
                      </Button>
                    </Space>
                  </div>
                </Card>
              </Timeline.Item>
            ))}
          </Timeline>
        </div>
      </Modal>
    </>
  );
};

export default NotificationCenter;
