import React, { useState, useEffect, useRef } from 'react';
import { 
  Card, 
  Row, 
  Col, 
  Button, 
  Space, 
  Input, 
  Select, 
  Table, 
  Tag, 
  Progress, 
  Drawer, 
  Tabs, 
  Form, 
  InputNumber,
  Switch,
  Slider,
  Timeline,
  Badge,
  Tooltip,
  Modal,
  message,
  Spin,
  Empty,
  Divider
} from 'antd';
import { 
  PlayCircleOutlined, 
  PauseCircleOutlined, 
  ReloadOutlined, 
  SettingOutlined,
  SearchOutlined,
  FilterOutlined,
  DownloadOutlined,
  UploadOutlined,
  EyeOutlined,
  EditOutlined,
  DeleteOutlined,
  PlusOutlined,
  MinusOutlined,
  ExpandOutlined,
  CompressOutlined,
  DragOutlined,
  LinkOutlined,
  NodeIndexOutlined,
  ThunderboltOutlined,
  DatabaseOutlined,
  RobotOutlined,
  AlertOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined
} from '@ant-design/icons';
import { D3Graph } from './D3Graph';
import { ObjectPanelView } from './ObjectPanelView';
import { MetricCard } from './MetricCard';
import { MapWidget } from './MapWidget';

const { TabPane } = Tabs;
const { Option } = Select;
const { Search } = Input;

const PalantirWorkshop = () => {
  // Core state
  const [selectedObjects, setSelectedObjects] = useState([]);
  const [activePanel, setActivePanel] = useState(null);
  const [workspaceLayout, setWorkspaceLayout] = useState('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({});
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  // Data state
  const [objects, setObjects] = useState([]);
  const [relationships, setRelationships] = useState([]);
  const [workflows, setWorkflows] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [metrics, setMetrics] = useState({});
  
  // UI state
  const [loading, setLoading] = useState(false);
  const [selectedTab, setSelectedTab] = useState('objects');
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalType, setModalType] = useState('');

  // Refs
  const canvasRef = useRef(null);
  const graphRef = useRef(null);

  // Load initial data
  useEffect(() => {
    loadWorkspaceData();
    loadRealTimeUpdates();
  }, []);

  const loadWorkspaceData = async () => {
    setLoading(true);
    try {
      // Load objects (patients, claims, devices, etc.)
      const objectsResponse = await fetch('/api/functional/data/objects');
      const objectsData = await objectsResponse.json();
      setObjects(objectsData.objects || []);

      // Load relationships
      const relationshipsResponse = await fetch('/api/functional/data/relationships');
      const relationshipsData = await relationshipsResponse.json();
      setRelationships(relationshipsData.relationships || []);

      // Load workflows
      const workflowsResponse = await fetch('/api/functional/workflows');
      const workflowsData = await workflowsResponse.json();
      setWorkflows(workflowsData.workflows || []);

      // Load alerts
      const alertsResponse = await fetch('/api/functional/anomalies?limit=50');
      const alertsData = await alertsResponse.json();
      setAlerts(alertsData.anomalies || []);

      // Load metrics
      const metricsResponse = await fetch('/api/functional/metrics');
      const metricsData = await metricsResponse.json();
      setMetrics(metricsData.metrics || {});

    } catch (error) {
      console.error('Error loading workspace data:', error);
      message.error('Failed to load workspace data');
    } finally {
      setLoading(false);
    }
  };

  const loadRealTimeUpdates = () => {
    // WebSocket connection for real-time updates
    const ws = new WebSocket('ws://localhost:8765');
    
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      if (data.type === 'object_updated') {
        updateObject(data.object);
      } else if (data.type === 'anomaly_detected') {
        addNewAlert(data.anomaly);
      } else if (data.type === 'workflow_updated') {
        updateWorkflow(data.workflow);
      }
    };

    return () => ws.close();
  };

  const updateObject = (updatedObject) => {
    setObjects(prev => 
      prev.map(obj => 
        obj.id === updatedObject.id ? { ...obj, ...updatedObject } : obj
      )
    );
  };

  const addNewAlert = (newAlert) => {
    setAlerts(prev => [newAlert, ...prev]);
    message.warning(`New anomaly detected: ${newAlert.anomaly_class}`);
  };

  const updateWorkflow = (updatedWorkflow) => {
    setWorkflows(prev => 
      prev.map(wf => 
        wf.workflow_id === updatedWorkflow.workflow_id ? { ...wf, ...updatedWorkflow } : wf
      )
    );
  };

  // Object selection and interaction
  const handleObjectSelect = (object) => {
    setSelectedObjects(prev => {
      if (prev.find(obj => obj.id === object.id)) {
        return prev.filter(obj => obj.id !== object.id);
      } else {
        return [...prev, object];
      }
    });
  };

  const handleObjectDoubleClick = (object) => {
    setActivePanel(object);
    setDrawerVisible(true);
  };

  const handleObjectAction = async (action, object) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/functional/objects/${object.id}/actions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, object })
      });
      
      const result = await response.json();
      
      if (result.success) {
        message.success(`Action ${action} completed successfully`);
        loadWorkspaceData();
      } else {
        message.error(`Action ${action} failed: ${result.error}`);
      }
    } catch (error) {
      message.error(`Error executing action: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Workflow operations
  const startWorkflow = async (workflowName, context = {}) => {
    setLoading(true);
    try {
      const response = await fetch('/api/functional/workflows/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          workflow_name: workflowName,
          context: { ...context, selected_objects: selectedObjects }
        })
      });
      
      const result = await response.json();
      
      if (result.success) {
        message.success(`Workflow ${workflowName} started`);
        loadWorkspaceData();
      } else {
        message.error(`Failed to start workflow: ${result.error}`);
      }
    } catch (error) {
      message.error(`Error starting workflow: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Search and filtering
  const handleSearch = (value) => {
    setSearchQuery(value);
    // Implement search logic
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  // Layout management
  const toggleLayout = () => {
    setWorkspaceLayout(prev => prev === 'grid' ? 'graph' : 'grid');
  };

  const toggleFullscreen = () => {
    setIsFullscreen(prev => !prev);
  };

  // Object columns for table view
  const objectColumns = [
    {
      title: 'Type',
      dataIndex: 'type',
      key: 'type',
      render: (type) => (
        <Tag color={
          type === 'patient' ? 'blue' :
          type === 'claim' ? 'green' :
          type === 'device' ? 'orange' :
          type === 'alert' ? 'red' : 'default'
        }>
          {type}
        </Tag>
      ),
    },
    {
      title: 'Name/ID',
      dataIndex: 'name',
      key: 'name',
      render: (name, record) => (
        <Button 
          type="link" 
          onClick={() => handleObjectDoubleClick(record)}
          style={{ padding: 0 }}
        >
          {name || record.id}
        </Button>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={
          status === 'active' ? 'green' :
          status === 'pending' ? 'orange' :
          status === 'error' ? 'red' : 'default'
        }>
          {status}
        </Tag>
      ),
    },
    {
      title: 'Last Updated',
      dataIndex: 'updated_at',
      key: 'updated_at',
      render: (date) => new Date(date).toLocaleString(),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Space>
          <Tooltip title="View Details">
            <Button 
              size="small" 
              icon={<EyeOutlined />}
              onClick={() => handleObjectDoubleClick(record)}
            />
          </Tooltip>
          <Tooltip title="Edit">
            <Button 
              size="small" 
              icon={<EditOutlined />}
              onClick={() => handleObjectAction('edit', record)}
            />
          </Tooltip>
          <Tooltip title="Delete">
            <Button 
              size="small" 
              danger 
              icon={<DeleteOutlined />}
              onClick={() => handleObjectAction('delete', record)}
            />
          </Tooltip>
        </Space>
      ),
    },
  ];

  // Workflow columns
  const workflowColumns = [
    {
      title: 'Workflow',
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
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Space>
          <Button 
            size="small" 
            icon={<PlayCircleOutlined />}
            onClick={() => startWorkflow(record.workflow_name)}
          >
            Restart
          </Button>
          <Button 
            size="small" 
            icon={<EyeOutlined />}
            onClick={() => setActivePanel(record)}
          >
            View
          </Button>
        </Space>
      ),
    },
  ];

  // Alert columns
  const alertColumns = [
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
      title: 'Type',
      dataIndex: 'anomaly_class',
      key: 'anomaly_class',
    },
    {
      title: 'ARS Score',
      dataIndex: 'ars',
      key: 'ars',
      render: (ars) => (
        <Badge 
          count={ars.toFixed(1)} 
          style={{ backgroundColor: ars > 80 ? '#ff4d4f' : ars > 60 ? '#faad14' : '#52c41a' }}
        />
      ),
    },
    {
      title: 'Detector',
      dataIndex: 'detector',
      key: 'detector',
    },
    {
      title: 'Created',
      dataIndex: 'created_ts',
      key: 'created_ts',
      render: (date) => new Date(date).toLocaleString(),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Space>
          <Button 
            size="small" 
            icon={<EyeOutlined />}
            onClick={() => setActivePanel(record)}
          >
            Investigate
          </Button>
          <Button 
            size="small" 
            icon={<CheckCircleOutlined />}
            onClick={() => handleObjectAction('resolve', record)}
          >
            Resolve
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div className={`palantir-workshop ${isFullscreen ? 'fullscreen' : ''}`}>
      {/* Top Navigation */}
      <div className="workshop-header">
        <Row justify="space-between" align="middle">
          <Col>
            <Space>
              <h2>Workshop</h2>
              <Badge count={selectedObjects.length} showZero>
                <Tag color="blue">Selected: {selectedObjects.length}</Tag>
              </Badge>
            </Space>
          </Col>
          <Col>
            <Space>
              <Search
                placeholder="Search objects, workflows, alerts..."
                onSearch={handleSearch}
                style={{ width: 300 }}
                prefix={<SearchOutlined />}
              />
              <Button 
                icon={<FilterOutlined />}
                onClick={() => setModalVisible(true)}
              >
                Filters
              </Button>
              <Button 
                icon={workspaceLayout === 'grid' ? <NodeIndexOutlined /> : <DatabaseOutlined />}
                onClick={toggleLayout}
              >
                {workspaceLayout === 'grid' ? 'Graph View' : 'Table View'}
              </Button>
              <Button 
                icon={isFullscreen ? <CompressOutlined /> : <ExpandOutlined />}
                onClick={toggleFullscreen}
              >
                {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              </Button>
            </Space>
          </Col>
        </Row>
      </div>

      {/* Main Workspace */}
      <div className="workshop-content">
        <Row gutter={[16, 16]}>
          {/* Left Sidebar - Object Browser */}
          <Col span={6}>
            <Card 
              title="Object Browser" 
              size="small"
              extra={
                <Button 
                  size="small" 
                  icon={<PlusOutlined />}
                  onClick={() => setModalType('create_object')}
                />
              }
            >
              <Tabs 
                activeKey={selectedTab} 
                onChange={setSelectedTab}
                size="small"
              >
                <TabPane tab="Objects" key="objects">
                  <Table
                    columns={objectColumns}
                    dataSource={objects}
                    rowKey="id"
                    size="small"
                    pagination={false}
                    scroll={{ y: 400 }}
                    rowSelection={{
                      selectedRowKeys: selectedObjects.map(obj => obj.id),
                      onChange: (selectedRowKeys) => {
                        const selected = objects.filter(obj => selectedRowKeys.includes(obj.id));
                        setSelectedObjects(selected);
                      }
                    }}
                  />
                </TabPane>
                <TabPane tab="Workflows" key="workflows">
                  <Table
                    columns={workflowColumns}
                    dataSource={workflows}
                    rowKey="workflow_id"
                    size="small"
                    pagination={false}
                    scroll={{ y: 400 }}
                  />
                </TabPane>
                <TabPane tab="Alerts" key="alerts">
                  <Table
                    columns={alertColumns}
                    dataSource={alerts}
                    rowKey="anomaly_id"
                    size="small"
                    pagination={false}
                    scroll={{ y: 400 }}
                  />
                </TabPane>
              </Tabs>
            </Card>
          </Col>

          {/* Main Canvas */}
          <Col span={12}>
            <Card 
              title="Workspace Canvas" 
              size="small"
              extra={
                <Space>
                  <Button 
                    size="small" 
                    icon={<ThunderboltOutlined />}
                    onClick={() => startWorkflow('rcm_denial_appeal')}
                  >
                    Quick Workflow
                  </Button>
                  <Button 
                    size="small" 
                    icon={<ReloadOutlined />}
                    onClick={loadWorkspaceData}
                    loading={loading}
                  >
                    Refresh
                  </Button>
                </Space>
              }
            >
              {workspaceLayout === 'grid' ? (
                <div className="object-grid">
                  {objects.map(obj => (
                    <Card
                      key={obj.id}
                      size="small"
                      className={`object-card ${selectedObjects.find(s => s.id === obj.id) ? 'selected' : ''}`}
                      onClick={() => handleObjectSelect(obj)}
                      onDoubleClick={() => handleObjectDoubleClick(obj)}
                      hoverable
                    >
                      <div className="object-header">
                        <Tag color={
                          obj.type === 'patient' ? 'blue' :
                          obj.type === 'claim' ? 'green' :
                          obj.type === 'device' ? 'orange' :
                          obj.type === 'alert' ? 'red' : 'default'
                        }>
                          {obj.type}
                        </Tag>
                        <Button 
                          size="small" 
                          type="text" 
                          icon={<EyeOutlined />}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleObjectDoubleClick(obj);
                          }}
                        />
                      </div>
                      <div className="object-content">
                        <h4>{obj.name || obj.id}</h4>
                        <p>{obj.description || 'No description'}</p>
                        <div className="object-meta">
                          <Tag size="small">{obj.status}</Tag>
                          <span className="object-date">
                            {new Date(obj.updated_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="graph-canvas" ref={canvasRef}>
                  <D3Graph
                    ref={graphRef}
                    data={{ nodes: objects, links: relationships }}
                    onNodeClick={handleObjectSelect}
                    onNodeDoubleClick={handleObjectDoubleClick}
                    selectedNodes={selectedObjects}
                  />
                </div>
              )}
            </Card>
          </Col>

          {/* Right Sidebar - Actions & Properties */}
          <Col span={6}>
            <Card title="Actions & Properties" size="small">
              {selectedObjects.length > 0 ? (
                <div>
                  <h4>Selected Objects ({selectedObjects.length})</h4>
                  <Space direction="vertical" style={{ width: '100%' }}>
                    <Button 
                      block 
                      icon={<ThunderboltOutlined />}
                      onClick={() => startWorkflow('rcm_denial_appeal')}
                    >
                      Start RCM Workflow
                    </Button>
                    <Button 
                      block 
                      icon={<AlertOutlined />}
                      onClick={() => startWorkflow('patient_safety_alert')}
                    >
                      Start Safety Workflow
                    </Button>
                    <Button 
                      block 
                      icon={<DatabaseOutlined />}
                      onClick={() => startWorkflow('supply_reorder')}
                    >
                      Start Supply Workflow
                    </Button>
                    <Divider />
                    <Button 
                      block 
                      icon={<LinkOutlined />}
                      onClick={() => setModalType('create_relationship')}
                    >
                      Create Relationship
                    </Button>
                    <Button 
                      block 
                      icon={<DownloadOutlined />}
                      onClick={() => handleObjectAction('export', selectedObjects)}
                    >
                      Export Selected
                    </Button>
                  </Space>
                </div>
              ) : (
                <Empty 
                  description="Select objects to see actions"
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                />
              )}
            </Card>
          </Col>
        </Row>
      </div>

      {/* Object Panel Drawer */}
      <Drawer
        title={activePanel ? `${activePanel.type} - ${activePanel.name || activePanel.id}` : 'Object Details'}
        placement="right"
        width={600}
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      >
        {activePanel && (
          <ObjectPanelView
            object={activePanel}
            onAction={handleObjectAction}
            onClose={() => setDrawerVisible(false)}
          />
        )}
      </Drawer>

      {/* Modal for various operations */}
      <Modal
        title={modalType === 'create_object' ? 'Create Object' : 
               modalType === 'create_relationship' ? 'Create Relationship' : 'Filters'}
        visible={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
      >
        {modalType === 'create_object' && (
          <Form layout="vertical">
            <Form.Item label="Object Type">
              <Select placeholder="Select type">
                <Option value="patient">Patient</Option>
                <Option value="claim">Claim</Option>
                <Option value="device">Device</Option>
                <Option value="alert">Alert</Option>
              </Select>
            </Form.Item>
            <Form.Item label="Name">
              <Input placeholder="Object name" />
            </Form.Item>
            <Form.Item label="Description">
              <Input.TextArea placeholder="Object description" />
            </Form.Item>
            <Form.Item>
              <Button type="primary" block>
                Create Object
              </Button>
            </Form.Item>
          </Form>
        )}
        
        {modalType === 'create_relationship' && (
          <Form layout="vertical">
            <Form.Item label="Source Object">
              <Select placeholder="Select source object">
                {selectedObjects.map(obj => (
                  <Option key={obj.id} value={obj.id}>
                    {obj.name || obj.id}
                  </Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item label="Target Object">
              <Select placeholder="Select target object">
                {objects.map(obj => (
                  <Option key={obj.id} value={obj.id}>
                    {obj.name || obj.id}
                  </Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item label="Relationship Type">
              <Select placeholder="Select relationship type">
                <Option value="related_to">Related To</Option>
                <Option value="depends_on">Depends On</Option>
                <Option value="causes">Causes</Option>
                <Option value="prevents">Prevents</Option>
              </Select>
            </Form.Item>
            <Form.Item>
              <Button type="primary" block>
                Create Relationship
              </Button>
            </Form.Item>
          </Form>
        )}
        
        {modalType === 'filters' && (
          <Form layout="vertical">
            <Form.Item label="Object Type">
              <Select 
                placeholder="Filter by type"
                allowClear
                onChange={(value) => handleFilterChange('type', value)}
              >
                <Option value="patient">Patient</Option>
                <Option value="claim">Claim</Option>
                <Option value="device">Device</Option>
                <Option value="alert">Alert</Option>
              </Select>
            </Form.Item>
            <Form.Item label="Status">
              <Select 
                placeholder="Filter by status"
                allowClear
                onChange={(value) => handleFilterChange('status', value)}
              >
                <Option value="active">Active</Option>
                <Option value="pending">Pending</Option>
                <Option value="error">Error</Option>
              </Select>
            </Form.Item>
            <Form.Item label="Date Range">
              <Input.Group compact>
                <Input 
                  style={{ width: '50%' }} 
                  placeholder="Start date" 
                  type="date"
                />
                <Input 
                  style={{ width: '50%' }} 
                  placeholder="End date" 
                  type="date"
                />
              </Input.Group>
            </Form.Item>
            <Form.Item>
              <Button type="primary" block>
                Apply Filters
              </Button>
            </Form.Item>
          </Form>
        )}
      </Modal>

      {/* Loading overlay */}
      {loading && (
        <div className="loading-overlay">
          <Spin size="large" />
        </div>
      )}
    </div>
  );
};

export default PalantirWorkshop;
