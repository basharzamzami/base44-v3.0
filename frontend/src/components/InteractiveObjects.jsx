import React, { useState, useEffect, useCallback } from 'react';
import {
  Card,
  Table,
  Button,
  Input,
  Select,
  Space,
  Tag,
  Modal,
  Form,
  message,
  Tabs,
  Row,
  Col,
  Statistic,
  Progress,
  Timeline,
  Tooltip,
  Dropdown,
  Badge,
  Drawer,
  List,
  Avatar,
  Divider,
  Typography,
  Alert,
  Spin,
  Empty
} from 'antd';
import {
  PlusOutlined,
  SearchOutlined,
  FilterOutlined,
  ReloadOutlined,
  EditOutlined,
  DeleteOutlined,
  LinkOutlined,
  ShareAltOutlined,
  DownloadOutlined,
  PlayCircleOutlined,
  PauseCircleOutlined,
  MoreOutlined,
  EyeOutlined,
  HistoryOutlined,
  BarChartOutlined,
  NodeIndexOutlined,
  SettingOutlined,
  InfoCircleOutlined
} from '@ant-design/icons';
import interactiveObjectsApi from '../services/interactiveObjectsApi';

const { Search } = Input;
const { Option } = Select;
const { TabPane } = Tabs;
const { Title, Text } = Typography;

const InteractiveObjects = () => {
  // State management
  const [objects, setObjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedObject, setSelectedObject] = useState(null);
  const [selectedObjects, setSelectedObjects] = useState([]);
  const [filters, setFilters] = useState({
    type: '',
    status: '',
    search: ''
  });
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0
  });
  const [systemMetrics, setSystemMetrics] = useState(null);
  const [objectHistory, setObjectHistory] = useState([]);
  const [objectMetrics, setObjectMetrics] = useState(null);
  const [relatedObjects, setRelatedObjects] = useState([]);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalType, setModalType] = useState('create');
  const [form] = Form.useForm();

  // Load objects on component mount
  useEffect(() => {
    loadObjects();
    loadSystemMetrics();
  }, []);

  // Load objects with current filters and pagination
  const loadObjects = useCallback(async () => {
    setLoading(true);
    try {
      const response = await interactiveObjectsApi.getObjects({
        type: filters.type || undefined,
        status: filters.status || undefined,
        limit: pagination.pageSize,
        offset: (pagination.current - 1) * pagination.pageSize
      });
      
      setObjects(response.objects || []);
      setPagination(prev => ({
        ...prev,
        total: response.total_count || 0
      }));
    } catch (error) {
      message.error('Failed to load objects');
      console.error('Error loading objects:', error);
    } finally {
      setLoading(false);
    }
  }, [filters, pagination.current, pagination.pageSize]);

  // Load system metrics
  const loadSystemMetrics = async () => {
    try {
      const response = await interactiveObjectsApi.getSystemMetrics();
      setSystemMetrics(response.metrics);
    } catch (error) {
      console.error('Error loading system metrics:', error);
    }
  };

  // Load object details
  const loadObjectDetails = async (objectId) => {
    try {
      const [objectResponse, historyResponse, metricsResponse, relatedResponse] = await Promise.all([
        interactiveObjectsApi.getObject(objectId),
        interactiveObjectsApi.getObjectHistory(objectId),
        interactiveObjectsApi.getObjectMetrics(objectId),
        interactiveObjectsApi.getRelatedObjects(objectId)
      ]);

      setSelectedObject(objectResponse.object);
      setObjectHistory(historyResponse.history || []);
      setObjectMetrics(metricsResponse.metrics);
      setRelatedObjects(relatedResponse.objects || []);
    } catch (error) {
      message.error('Failed to load object details');
      console.error('Error loading object details:', error);
    }
  };

  // Handle search
  const handleSearch = (value) => {
    setFilters(prev => ({ ...prev, search: value }));
    setPagination(prev => ({ ...prev, current: 1 }));
  };

  // Handle filter changes
  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, current: 1 }));
  };

  // Handle table row selection
  const handleRowSelection = {
    selectedRowKeys: selectedObjects,
    onChange: setSelectedObjects,
    getCheckboxProps: (record) => ({
      disabled: record.status === 'deleted'
    })
  };

  // Handle object actions
  const handleObjectAction = async (action, objectId, params = {}) => {
    try {
      const response = await interactiveObjectsApi.executeObjectAction(objectId, action, params);
      message.success(response.result.message || 'Action completed successfully');
      
      // Reload data
      await loadObjects();
      if (selectedObject && selectedObject.id === objectId) {
        await loadObjectDetails(objectId);
      }
    } catch (error) {
      message.error('Failed to execute action');
      console.error('Error executing action:', error);
    }
  };

  // Handle object creation/update
  const handleSubmit = async (values) => {
    try {
      if (modalType === 'create') {
        await interactiveObjectsApi.createObject(values);
        message.success('Object created successfully');
      } else {
        await interactiveObjectsApi.updateObject(selectedObject.id, values);
        message.success('Object updated successfully');
      }
      
      setModalVisible(false);
      form.resetFields();
      await loadObjects();
    } catch (error) {
      message.error('Failed to save object');
      console.error('Error saving object:', error);
    }
  };

  // Handle object deletion
  const handleDelete = async (objectId) => {
    Modal.confirm({
      title: 'Delete Object',
      content: 'Are you sure you want to delete this object? This action cannot be undone.',
      onOk: async () => {
        try {
          await interactiveObjectsApi.deleteObject(objectId);
          message.success('Object deleted successfully');
          await loadObjects();
        } catch (error) {
          message.error('Failed to delete object');
          console.error('Error deleting object:', error);
        }
      }
    });
  };

  // Table columns
  const columns = [
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      render: (text, record) => (
        <Space>
          <Text strong>{text}</Text>
          <Tag color={getStatusColor(record.status)}>{record.status}</Tag>
        </Space>
      )
    },
    {
      title: 'Type',
      dataIndex: 'type',
      key: 'type',
      render: (type) => <Tag color="blue">{type}</Tag>
    },
    {
      title: 'Description',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true
    },
    {
      title: 'Created',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (date) => new Date(date).toLocaleDateString()
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Space>
          <Tooltip title="View Details">
            <Button
              type="text"
              icon={<EyeOutlined />}
              onClick={() => {
                loadObjectDetails(record.id);
                setDrawerVisible(true);
              }}
            />
          </Tooltip>
          <Tooltip title="Edit">
            <Button
              type="text"
              icon={<EditOutlined />}
              onClick={() => {
                setSelectedObject(record);
                setModalType('edit');
                form.setFieldsValue(record);
                setModalVisible(true);
              }}
            />
          </Tooltip>
          <Dropdown
            menu={{
              items: [
                {
                  key: 'start_workflow',
                  label: 'Start Workflow',
                  icon: <PlayCircleOutlined />,
                  onClick: () => handleObjectAction('start_workflow', record.id)
                },
                {
                  key: 'export',
                  label: 'Export',
                  icon: <DownloadOutlined />,
                  onClick: () => handleObjectAction('export', record.id)
                },
                {
                  key: 'share',
                  label: 'Share',
                  icon: <ShareAltOutlined />,
                  onClick: () => handleObjectAction('share', record.id)
                },
                {
                  key: 'delete',
                  label: 'Delete',
                  icon: <DeleteOutlined />,
                  danger: true,
                  onClick: () => handleDelete(record.id)
                }
              ]
            }}
          >
            <Button type="text" icon={<MoreOutlined />} />
          </Dropdown>
        </Space>
      )
    }
  ];

  // Get status color
  const getStatusColor = (status) => {
    const colors = {
      active: 'green',
      pending: 'orange',
      completed: 'blue',
      error: 'red',
      deleted: 'gray'
    };
    return colors[status] || 'default';
  };

  // Render object details drawer
  const renderObjectDetails = () => (
    <Drawer
      title={selectedObject?.name}
      placement="right"
      width={600}
      open={drawerVisible}
      onClose={() => setDrawerVisible(false)}
      extra={
        <Space>
          <Button
            icon={<EditOutlined />}
            onClick={() => {
              setModalType('edit');
              form.setFieldsValue(selectedObject);
              setModalVisible(true);
            }}
          >
            Edit
          </Button>
          <Button
            icon={<ShareAltOutlined />}
            onClick={() => handleObjectAction('share', selectedObject.id)}
          >
            Share
          </Button>
        </Space>
      }
    >
      {selectedObject && (
        <Tabs defaultActiveKey="overview">
          <TabPane tab="Overview" key="overview">
            <Space direction="vertical" style={{ width: '100%' }}>
              <Card size="small">
                <Statistic
                  title="Status"
                  value={selectedObject.status}
                  valueStyle={{ color: getStatusColor(selectedObject.status) === 'green' ? '#3f8600' : '#cf1322' }}
                />
              </Card>
              
              <Card size="small" title="Properties">
                <List
                  dataSource={Object.entries(selectedObject.properties || {})}
                  renderItem={([key, value]) => (
                    <List.Item>
                      <Text strong>{key}:</Text> {String(value)}
                    </List.Item>
                  )}
                />
              </Card>
            </Space>
          </TabPane>

          <TabPane tab="History" key="history">
            <Timeline
              items={objectHistory.map((item, index) => ({
                key: index,
                children: (
                  <Space direction="vertical" size="small">
                    <Text strong>{item.title}</Text>
                    <Text type="secondary">{item.description}</Text>
                    <Text type="secondary" style={{ fontSize: '12px' }}>
                      {new Date(item.timestamp).toLocaleString()} by {item.user}
                    </Text>
                  </Space>
                )
              }))}
            />
          </TabPane>

          <TabPane tab="Metrics" key="metrics">
            {objectMetrics && (
              <Space direction="vertical" style={{ width: '100%' }}>
                <Card size="small">
                  <Statistic
                    title="Score"
                    value={objectMetrics.score}
                    precision={1}
                    suffix="/100"
                  />
                </Card>
                
                <Card size="small" title="Performance">
                  <Progress
                    percent={objectMetrics.score}
                    status={objectMetrics.score > 80 ? 'success' : objectMetrics.score > 60 ? 'normal' : 'exception'}
                  />
                </Card>
              </Space>
            )}
          </TabPane>

          <TabPane tab="Relationships" key="relationships">
            <List
              dataSource={relatedObjects}
              renderItem={(obj) => (
                <List.Item
                  actions={[
                    <Button
                      type="link"
                      onClick={() => {
                        loadObjectDetails(obj.id);
                      }}
                    >
                      View
                    </Button>
                  ]}
                >
                  <List.Item.Meta
                    title={obj.name}
                    description={obj.description}
                    avatar={<Avatar>{obj.type[0].toUpperCase()}</Avatar>}
                  />
                </List.Item>
              )}
            />
          </TabPane>
        </Tabs>
      )}
    </Drawer>
  );

  // Render create/edit modal
  const renderModal = () => (
    <Modal
      title={modalType === 'create' ? 'Create Object' : 'Edit Object'}
      open={modalVisible}
      onCancel={() => {
        setModalVisible(false);
        form.resetFields();
      }}
      onOk={() => form.submit()}
      width={600}
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
      >
        <Form.Item
          name="type"
          label="Type"
          rules={[{ required: true, message: 'Please select a type' }]}
        >
          <Select placeholder="Select object type">
            <Option value="patient">Patient</Option>
            <Option value="claim">Claim</Option>
            <Option value="device">Device</Option>
            <Option value="alert">Alert</Option>
            <Option value="workflow">Workflow</Option>
            <Option value="model">Model</Option>
          </Select>
        </Form.Item>

        <Form.Item
          name="name"
          label="Name"
          rules={[{ required: true, message: 'Please enter a name' }]}
        >
          <Input placeholder="Enter object name" />
        </Form.Item>

        <Form.Item
          name="description"
          label="Description"
        >
          <Input.TextArea placeholder="Enter description" rows={3} />
        </Form.Item>

        <Form.Item
          name="status"
          label="Status"
        >
          <Select placeholder="Select status">
            <Option value="active">Active</Option>
            <Option value="pending">Pending</Option>
            <Option value="completed">Completed</Option>
            <Option value="error">Error</Option>
          </Select>
        </Form.Item>
      </Form>
    </Modal>
  );

  return (
    <div style={{ padding: '24px' }}>
      <Card>
        <Space direction="vertical" style={{ width: '100%' }}>
          {/* Header */}
          <Row justify="space-between" align="middle">
            <Col>
              <Title level={3}>Interactive Objects</Title>
              <Text type="secondary">
                Manage and interact with all system objects
              </Text>
            </Col>
            <Col>
              <Space>
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={() => {
                    setModalType('create');
                    setSelectedObject(null);
                    form.resetFields();
                    setModalVisible(true);
                  }}
                >
                  Create Object
                </Button>
                <Button
                  icon={<ReloadOutlined />}
                  onClick={loadObjects}
                  loading={loading}
                >
                  Refresh
                </Button>
              </Space>
            </Col>
          </Row>

          {/* System Metrics */}
          {systemMetrics && (
            <Row gutter={16}>
              <Col span={6}>
                <Card size="small">
                  <Statistic
                    title="Total Objects"
                    value={systemMetrics.total_objects}
                    prefix={<NodeIndexOutlined />}
                  />
                </Card>
              </Col>
              <Col span={6}>
                <Card size="small">
                  <Statistic
                    title="Relationships"
                    value={systemMetrics.total_relationships}
                    prefix={<LinkOutlined />}
                  />
                </Card>
              </Col>
              <Col span={6}>
                <Card size="small">
                  <Statistic
                    title="Active Objects"
                    value={systemMetrics.status_counts?.active || 0}
                    valueStyle={{ color: '#3f8600' }}
                  />
                </Card>
              </Col>
              <Col span={6}>
                <Card size="small">
                  <Statistic
                    title="Pending Objects"
                    value={systemMetrics.status_counts?.pending || 0}
                    valueStyle={{ color: '#faad14' }}
                  />
                </Card>
              </Col>
            </Row>
          )}

          {/* Filters */}
          <Row gutter={16}>
            <Col span={8}>
              <Search
                placeholder="Search objects..."
                onSearch={handleSearch}
                style={{ width: '100%' }}
                prefix={<SearchOutlined />}
              />
            </Col>
            <Col span={4}>
              <Select
                placeholder="Type"
                style={{ width: '100%' }}
                value={filters.type}
                onChange={(value) => handleFilterChange('type', value)}
                allowClear
              >
                <Option value="patient">Patient</Option>
                <Option value="claim">Claim</Option>
                <Option value="device">Device</Option>
                <Option value="alert">Alert</Option>
                <Option value="workflow">Workflow</Option>
                <Option value="model">Model</Option>
              </Select>
            </Col>
            <Col span={4}>
              <Select
                placeholder="Status"
                style={{ width: '100%' }}
                value={filters.status}
                onChange={(value) => handleFilterChange('status', value)}
                allowClear
              >
                <Option value="active">Active</Option>
                <Option value="pending">Pending</Option>
                <Option value="completed">Completed</Option>
                <Option value="error">Error</Option>
              </Select>
            </Col>
            <Col span={4}>
              <Button
                icon={<FilterOutlined />}
                onClick={() => {
                  setFilters({ type: '', status: '', search: '' });
                  setPagination(prev => ({ ...prev, current: 1 }));
                }}
              >
                Clear Filters
              </Button>
            </Col>
          </Row>

          {/* Objects Table */}
          <Table
            columns={columns}
            dataSource={objects}
            rowKey="id"
            loading={loading}
            pagination={{
              current: pagination.current,
              pageSize: pagination.pageSize,
              total: pagination.total,
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total, range) =>
                `${range[0]}-${range[1]} of ${total} objects`,
              onChange: (page, pageSize) => {
                setPagination(prev => ({
                  ...prev,
                  current: page,
                  pageSize: pageSize || prev.pageSize
                }));
              }
            }}
            rowSelection={handleRowSelection}
            scroll={{ x: 800 }}
          />

          {/* Selected Objects Actions */}
          {selectedObjects.length > 0 && (
            <Alert
              message={`${selectedObjects.length} objects selected`}
              description={
                <Space>
                  <Button
                    size="small"
                    onClick={() => {
                      selectedObjects.forEach(id => {
                        handleObjectAction('start_workflow', id);
                      });
                    }}
                  >
                    Start Workflow
                  </Button>
                  <Button
                    size="small"
                    onClick={() => {
                      selectedObjects.forEach(id => {
                        handleObjectAction('export', id);
                      });
                    }}
                  >
                    Export
                  </Button>
                  <Button
                    size="small"
                    danger
                    onClick={() => {
                      Modal.confirm({
                        title: 'Delete Selected Objects',
                        content: `Are you sure you want to delete ${selectedObjects.length} objects?`,
                        onOk: async () => {
                          for (const id of selectedObjects) {
                            await interactiveObjectsApi.deleteObject(id);
                          }
                          message.success('Objects deleted successfully');
                          await loadObjects();
                          setSelectedObjects([]);
                        }
                      });
                    }}
                  >
                    Delete
                  </Button>
                </Space>
              }
              type="info"
              showIcon
              closable
              onClose={() => setSelectedObjects([])}
            />
          )}
        </Space>
      </Card>

      {/* Modals and Drawers */}
      {renderObjectDetails()}
      {renderModal()}
    </div>
  );
};

export default InteractiveObjects;
