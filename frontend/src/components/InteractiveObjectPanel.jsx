import React, { useState, useEffect, useRef } from 'react';
import { 
  Card, 
  Button, 
  Space, 
  Tabs, 
  Table, 
  Tag, 
  Timeline, 
  Progress, 
  Statistic, 
  Row, 
  Col, 
  Divider, 
  List, 
  Avatar, 
  Badge, 
  Tooltip, 
  Modal, 
  Form, 
  Input, 
  Select, 
  Switch, 
  InputNumber,
  message,
  Drawer,
  Typography,
  Alert,
  Empty
} from 'antd';
import { 
  EyeOutlined, 
  EditOutlined, 
  DeleteOutlined, 
  LinkOutlined, 
  ThunderboltOutlined,
  AlertOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
  UserOutlined,
  DatabaseOutlined,
  NodeIndexOutlined,
  SettingOutlined,
  DownloadOutlined,
  ShareAltOutlined,
  PlusOutlined,
  MinusOutlined,
  ExpandOutlined,
  CompressOutlined
} from '@ant-design/icons';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { TextArea } = Input;

const InteractiveObjectPanel = ({ 
  object, 
  onClose, 
  onAction, 
  onEdit,
  onDelete,
  onLink,
  isFullscreen = false,
  onToggleFullscreen
}) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [isEditing, setIsEditing] = useState(false);
  const [editForm] = Form.useForm();
  const [relatedObjects, setRelatedObjects] = useState([]);
  const [objectHistory, setObjectHistory] = useState([]);
  const [objectMetrics, setObjectMetrics] = useState({});
  const [loading, setLoading] = useState(false);

  // Load object data
  useEffect(() => {
    if (object) {
      loadObjectData();
      editForm.setFieldsValue(object);
    }
  }, [object]);

  const loadObjectData = async () => {
    setLoading(true);
    try {
      // Load related objects
      const relatedResponse = await fetch(`/api/functional/objects/${object.id}/related`);
      const relatedData = await relatedResponse.json();
      setRelatedObjects(relatedData.objects || []);

      // Load object history
      const historyResponse = await fetch(`/api/functional/objects/${object.id}/history`);
      const historyData = await historyResponse.json();
      setObjectHistory(historyData.history || []);

      // Load object metrics
      const metricsResponse = await fetch(`/api/functional/objects/${object.id}/metrics`);
      const metricsData = await metricsResponse.json();
      setObjectMetrics(metricsData.metrics || {});

    } catch (error) {
      console.error('Error loading object data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Handle object actions
  const handleAction = async (action, params = {}) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/functional/objects/${object.id}/actions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, params })
      });
      
      const result = await response.json();
      
      if (result.success) {
        message.success(`Action ${action} completed successfully`);
        onAction && onAction(action, object, result);
        loadObjectData(); // Refresh data
      } else {
        message.error(`Action ${action} failed: ${result.error}`);
      }
    } catch (error) {
      message.error(`Error executing action: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Handle object editing
  const handleEdit = async (values) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/functional/objects/${object.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values)
      });
      
      const result = await response.json();
      
      if (result.success) {
        message.success('Object updated successfully');
        setIsEditing(false);
        onEdit && onEdit({ ...object, ...values });
      } else {
        message.error(`Update failed: ${result.error}`);
      }
    } catch (error) {
      message.error(`Error updating object: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Handle object deletion
  const handleDelete = () => {
    Modal.confirm({
      title: 'Delete Object',
      content: `Are you sure you want to delete ${object.name || object.id}?`,
      okText: 'Delete',
      okType: 'danger',
      cancelText: 'Cancel',
      onOk: async () => {
        setLoading(true);
        try {
          const response = await fetch(`/api/functional/objects/${object.id}`, {
            method: 'DELETE'
          });
          
          const result = await response.json();
          
          if (result.success) {
            message.success('Object deleted successfully');
            onDelete && onDelete(object);
            onClose && onClose();
          } else {
            message.error(`Delete failed: ${result.error}`);
          }
        } catch (error) {
          message.error(`Error deleting object: ${error.message}`);
        } finally {
          setLoading(false);
        }
      }
    });
  };

  // Get object type color
  const getObjectTypeColor = (type) => {
    const colors = {
      patient: 'blue',
      claim: 'green',
      device: 'orange',
      alert: 'red',
      workflow: 'purple',
      model: 'cyan',
      user: 'magenta'
    };
    return colors[type] || 'default';
  };

  // Get status color
  const getStatusColor = (status) => {
    const colors = {
      active: 'green',
      pending: 'orange',
      error: 'red',
      completed: 'blue',
      failed: 'red',
      running: 'blue'
    };
    return colors[status] || 'default';
  };

  // Render object overview
  const renderOverview = () => (
    <div>
      <Row gutter={[16, 16]}>
        <Col span={24}>
          <Card size="small" title="Basic Information">
            <Row gutter={[16, 8]}>
              <Col span={8}>
                <Text strong>ID:</Text>
                <br />
                <Text code>{object.id}</Text>
              </Col>
              <Col span={8}>
                <Text strong>Type:</Text>
                <br />
                <Tag color={getObjectTypeColor(object.type)}>
                  {object.type}
                </Tag>
              </Col>
              <Col span={8}>
                <Text strong>Status:</Text>
                <br />
                <Tag color={getStatusColor(object.status)}>
                  {object.status}
                </Tag>
              </Col>
              <Col span={24}>
                <Text strong>Name:</Text>
                <br />
                <Text>{object.name || 'N/A'}</Text>
              </Col>
              <Col span={24}>
                <Text strong>Description:</Text>
                <br />
                <Paragraph>{object.description || 'No description available'}</Paragraph>
              </Col>
            </Row>
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col span={12}>
          <Card size="small" title="Metrics">
            <Row gutter={[8, 8]}>
              <Col span={12}>
                <Statistic 
                  title="Score" 
                  value={objectMetrics.score || 0} 
                  precision={2}
                />
              </Col>
              <Col span={12}>
                <Statistic 
                  title="Priority" 
                  value={objectMetrics.priority || 'N/A'} 
                />
              </Col>
              <Col span={12}>
                <Statistic 
                  title="Last Updated" 
                  value={objectMetrics.lastUpdated || 'N/A'} 
                />
              </Col>
              <Col span={12}>
                <Statistic 
                  title="Related Objects" 
                  value={relatedObjects.length} 
                />
              </Col>
            </Row>
          </Card>
        </Col>
        <Col span={12}>
          <Card size="small" title="Quick Actions">
            <Space direction="vertical" style={{ width: '100%' }}>
              <Button 
                block 
                icon={<ThunderboltOutlined />}
                onClick={() => handleAction('start_workflow')}
                loading={loading}
              >
                Start Workflow
              </Button>
              <Button 
                block 
                icon={<LinkOutlined />}
                onClick={() => handleAction('create_relationship')}
                loading={loading}
              >
                Create Relationship
              </Button>
              <Button 
                block 
                icon={<DownloadOutlined />}
                onClick={() => handleAction('export')}
                loading={loading}
              >
                Export Data
              </Button>
              <Button 
                block 
                icon={<ShareAltOutlined />}
                onClick={() => handleAction('share')}
                loading={loading}
              >
                Share Object
              </Button>
            </Space>
          </Card>
        </Col>
      </Row>
    </div>
  );

  // Render object properties
  const renderProperties = () => (
    <div>
      {isEditing ? (
        <Form
          form={editForm}
          layout="vertical"
          onFinish={handleEdit}
        >
          <Form.Item label="Name" name="name" rules={[{ required: true }]}>
            <Input placeholder="Object name" />
          </Form.Item>
          
          <Form.Item label="Description" name="description">
            <TextArea rows={3} placeholder="Object description" />
          </Form.Item>
          
          <Form.Item label="Type" name="type" rules={[{ required: true }]}>
            <Select placeholder="Select type">
              <Option value="patient">Patient</Option>
              <Option value="claim">Claim</Option>
              <Option value="device">Device</Option>
              <Option value="alert">Alert</Option>
              <Option value="workflow">Workflow</Option>
              <Option value="model">Model</Option>
            </Select>
          </Form.Item>
          
          <Form.Item label="Status" name="status">
            <Select placeholder="Select status">
              <Option value="active">Active</Option>
              <Option value="pending">Pending</Option>
              <Option value="error">Error</Option>
              <Option value="completed">Completed</Option>
              <Option value="failed">Failed</Option>
            </Select>
          </Form.Item>
          
          <Form.Item label="Priority" name="priority">
            <Select placeholder="Select priority">
              <Option value="low">Low</Option>
              <Option value="medium">Medium</Option>
              <Option value="high">High</Option>
              <Option value="critical">Critical</Option>
            </Select>
          </Form.Item>
          
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" loading={loading}>
                Save Changes
              </Button>
              <Button onClick={() => setIsEditing(false)}>
                Cancel
              </Button>
            </Space>
          </Form.Item>
        </Form>
      ) : (
        <div>
          <div style={{ marginBottom: 16, textAlign: 'right' }}>
            <Button 
              icon={<EditOutlined />}
              onClick={() => setIsEditing(true)}
            >
              Edit Properties
            </Button>
          </div>
          
          <Table
            dataSource={Object.entries(object).map(([key, value]) => ({
              key,
              property: key,
              value: typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)
            }))}
            columns={[
              {
                title: 'Property',
                dataIndex: 'property',
                key: 'property',
                width: '30%'
              },
              {
                title: 'Value',
                dataIndex: 'value',
                key: 'value',
                render: (value) => (
                  <Text code style={{ fontSize: '12px' }}>
                    {value}
                  </Text>
                )
              }
            ]}
            pagination={false}
            size="small"
          />
        </div>
      )}
    </div>
  );

  // Render related objects
  const renderRelated = () => (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Button 
          type="primary" 
          icon={<PlusOutlined />}
          onClick={() => handleAction('add_relationship')}
          loading={loading}
        >
          Add Relationship
        </Button>
      </div>
      
      <List
        dataSource={relatedObjects}
        renderItem={(item) => (
          <List.Item
            actions={[
              <Button 
                size="small" 
                icon={<EyeOutlined />}
                onClick={() => onLink && onLink(item)}
              >
                View
              </Button>,
              <Button 
                size="small" 
                danger 
                icon={<MinusOutlined />}
                onClick={() => handleAction('remove_relationship', { targetId: item.id })}
                loading={loading}
              >
                Remove
              </Button>
            ]}
          >
            <List.Item.Meta
              avatar={
                <Avatar 
                  style={{ backgroundColor: getObjectTypeColor(item.type) }}
                  icon={<DatabaseOutlined />}
                />
              }
              title={
                <Space>
                  <Text strong>{item.name || item.id}</Text>
                  <Tag color={getObjectTypeColor(item.type)} size="small">
                    {item.type}
                  </Tag>
                </Space>
              }
              description={
                <Space>
                  <Tag color={getStatusColor(item.status)} size="small">
                    {item.status}
                  </Tag>
                  <Text type="secondary" style={{ fontSize: '12px' }}>
                    {item.description || 'No description'}
                  </Text>
                </Space>
              }
            />
          </List.Item>
        )}
      />
    </div>
  );

  // Render object history
  const renderHistory = () => (
    <div>
      <Timeline>
        {objectHistory.map((event, index) => (
          <Timeline.Item
            key={index}
            color={
              event.type === 'created' ? 'green' :
              event.type === 'updated' ? 'blue' :
              event.type === 'deleted' ? 'red' : 'gray'
            }
            dot={
              event.type === 'created' ? <CheckCircleOutlined /> :
              event.type === 'updated' ? <EditOutlined /> :
              event.type === 'deleted' ? <CloseCircleOutlined /> :
              <ClockCircleOutlined />
            }
          >
            <div>
              <Text strong>{event.title}</Text>
              <br />
              <Text type="secondary" style={{ fontSize: '12px' }}>
                {event.timestamp} • {event.user || 'System'}
              </Text>
              {event.description && (
                <div style={{ marginTop: 4 }}>
                  <Text style={{ fontSize: '12px' }}>
                    {event.description}
                  </Text>
                </div>
              )}
            </div>
          </Timeline.Item>
        ))}
      </Timeline>
    </div>
  );

  // Render object analytics
  const renderAnalytics = () => (
    <div>
      <Row gutter={[16, 16]}>
        <Col span={24}>
          <Card size="small" title="Performance Metrics">
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={objectMetrics.performanceData || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <RechartsTooltip />
                <Line type="monotone" dataKey="value" stroke="#1890ff" />
              </LineChart>
            </ResponsiveContainer>
          </Card>
        </Col>
        <Col span={12}>
          <Card size="small" title="Status Distribution">
            <ResponsiveContainer width="100%" height={150}>
              <PieChart>
                <Pie
                  data={objectMetrics.statusData || []}
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={80}
                  dataKey="value"
                >
                  {(objectMetrics.statusData || []).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <RechartsTooltip />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </Col>
        <Col span={12}>
          <Card size="small" title="Activity Trends">
            <ResponsiveContainer width="100%" height={150}>
              <BarChart data={objectMetrics.activityData || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="period" />
                <YAxis />
                <RechartsTooltip />
                <Bar dataKey="count" fill="#52c41a" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>
    </div>
  );

  if (!object) {
    return (
      <div style={{ textAlign: 'center', padding: '40px' }}>
        <Empty 
          description="No object selected"
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      </div>
    );
  }

  return (
    <div className={`interactive-object-panel ${isFullscreen ? 'fullscreen' : ''}`}>
      {/* Header */}
      <div className="panel-header" style={{ 
        padding: '16px', 
        borderBottom: '1px solid #f0f0f0',
        background: '#fafafa'
      }}>
        <Row justify="space-between" align="middle">
          <Col>
            <Space>
              <Avatar 
                style={{ backgroundColor: getObjectTypeColor(object.type) }}
                icon={<DatabaseOutlined />}
              />
              <div>
                <Title level={4} style={{ margin: 0 }}>
                  {object.name || object.id}
                </Title>
                <Space>
                  <Tag color={getObjectTypeColor(object.type)}>
                    {object.type}
                  </Tag>
                  <Tag color={getStatusColor(object.status)}>
                    {object.status}
                  </Tag>
                </Space>
              </div>
            </Space>
          </Col>
          <Col>
            <Space>
              <Tooltip title="Toggle Fullscreen">
                <Button 
                  size="small" 
                  icon={isFullscreen ? <CompressOutlined /> : <ExpandOutlined />}
                  onClick={() => onToggleFullscreen && onToggleFullscreen()}
                />
              </Tooltip>
              <Tooltip title="Share">
                <Button 
                  size="small" 
                  icon={<ShareAltOutlined />}
                  onClick={() => handleAction('share')}
                />
              </Tooltip>
              <Tooltip title="Export">
                <Button 
                  size="small" 
                  icon={<DownloadOutlined />}
                  onClick={() => handleAction('export')}
                />
              </Tooltip>
              <Tooltip title="Delete">
                <Button 
                  size="small" 
                  danger 
                  icon={<DeleteOutlined />}
                  onClick={handleDelete}
                />
              </Tooltip>
              <Tooltip title="Close">
                <Button 
                  size="small" 
                  icon={<CloseCircleOutlined />}
                  onClick={onClose}
                />
              </Tooltip>
            </Space>
          </Col>
        </Row>
      </div>

      {/* Content */}
      <div className="panel-content" style={{ padding: '16px' }}>
        <Tabs 
          activeKey={activeTab} 
          onChange={setActiveTab}
          items={[
            {
              key: 'overview',
              label: 'Overview',
              children: renderOverview()
            },
            {
              key: 'properties',
              label: 'Properties',
              children: renderProperties()
            },
            {
              key: 'related',
              label: `Related (${relatedObjects.length})`,
              children: renderRelated()
            },
            {
              key: 'history',
              label: 'History',
              children: renderHistory()
            },
            {
              key: 'analytics',
              label: 'Analytics',
              children: renderAnalytics()
            }
          ]}
        />
      </div>

      {/* Loading overlay */}
      {loading && (
        <div className="loading-overlay" style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(255, 255, 255, 0.8)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ marginBottom: 16 }}>Processing...</div>
            <Progress type="circle" percent={50} />
          </div>
        </div>
      )}
    </div>
  );
};

export default InteractiveObjectPanel;
