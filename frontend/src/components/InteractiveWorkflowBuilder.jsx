import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Card, 
  Button, 
  Space, 
  Modal, 
  Form, 
  Input, 
  Select, 
  Switch, 
  InputNumber,
  Tabs,
  Timeline,
  Tag,
  Tooltip,
  message,
  Drawer,
  List,
  Badge,
  Divider,
  Row,
  Col,
  Typography
} from 'antd';
import { 
  PlayCircleOutlined, 
  PauseCircleOutlined, 
  SaveOutlined, 
  PlusOutlined,
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  SettingOutlined,
  ThunderboltOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  NodeIndexOutlined,
  LinkOutlined,
  DragOutlined
} from '@ant-design/icons';
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';

const { Title, Text } = Typography;
const { Option } = Select;
const { TextArea } = Input;

// Workflow Step Component
const WorkflowStep = ({ 
  step, 
  index, 
  isSelected, 
  onSelect, 
  onEdit, 
  onDelete, 
  onMove,
  isDragging,
  connectDragSource,
  connectDropTarget
}) => {
  const [{ isOver }, drop] = useDrop({
    accept: 'workflow-step',
    drop: (item) => {
      if (item.index !== index) {
        onMove(item.index, index);
      }
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
    }),
  });

  const [{ isDragging: isDraggingItem }, drag] = useDrag({
    type: 'workflow-step',
    item: { index, step },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  });

  const stepRef = useRef(null);
  const dragDropRef = connectDragSource(connectDropTarget(stepRef));

  const getStepIcon = (type) => {
    switch (type) {
      case 'automated': return <ThunderboltOutlined />;
      case 'human': return <CheckCircleOutlined />;
      case 'condition': return <ExclamationCircleOutlined />;
      case 'delay': return <ClockCircleOutlined />;
      default: return <NodeIndexOutlined />;
    }
  };

  const getStepColor = (status) => {
    switch (status) {
      case 'completed': return 'green';
      case 'running': return 'blue';
      case 'failed': return 'red';
      case 'pending': return 'orange';
      default: return 'default';
    }
  };

  return (
    <div
      ref={dragDropRef}
      className={`workflow-step ${isSelected ? 'selected' : ''} ${isDragging ? 'dragging' : ''} ${isOver ? 'drop-target' : ''}`}
      onClick={() => onSelect(step)}
      style={{
        opacity: isDragging ? 0.5 : 1,
        border: isOver ? '2px dashed #1890ff' : '1px solid #d9d9d9',
        background: isSelected ? '#e6f7ff' : '#fff',
        borderRadius: '6px',
        padding: '12px',
        margin: '8px 0',
        cursor: 'pointer',
        transition: 'all 0.2s'
      }}
    >
      <Row justify="space-between" align="middle">
        <Col>
          <Space>
            <Badge count={index + 1} style={{ backgroundColor: '#1890ff' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {getStepIcon(step.type)}
              <div>
                <div style={{ fontWeight: 'bold' }}>{step.name}</div>
                <div style={{ fontSize: '12px', color: '#666' }}>
                  {step.type} • {step.description}
                </div>
              </div>
            </div>
          </Space>
        </Col>
        <Col>
          <Space>
            <Tag color={getStepColor(step.status)}>
              {step.status || 'pending'}
            </Tag>
            <Button 
              size="small" 
              icon={<EditOutlined />}
              onClick={(e) => {
                e.stopPropagation();
                onEdit(step);
              }}
            />
            <Button 
              size="small" 
              danger 
              icon={<DeleteOutlined />}
              onClick={(e) => {
                e.stopPropagation();
                onDelete(step);
              }}
            />
            <div style={{ cursor: 'grab' }}>
              <DragOutlined />
            </div>
          </Space>
        </Col>
      </Row>
    </div>
  );
};

// Main Workflow Builder Component
const InteractiveWorkflowBuilder = ({ 
  workflow, 
  onSave, 
  onRun, 
  onStop,
  isRunning = false,
  onStepAdd,
  onStepEdit,
  onStepDelete,
  onStepMove
}) => {
  const [selectedStep, setSelectedStep] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [stepForm] = Form.useForm();
  const [workflowForm] = Form.useForm();
  const [activeTab, setActiveTab] = useState('design');
  const [workflowSteps, setWorkflowSteps] = useState(workflow?.steps || []);
  const [workflowStatus, setWorkflowStatus] = useState(workflow?.status || 'draft');

  // Initialize workflow data
  useEffect(() => {
    if (workflow) {
      setWorkflowSteps(workflow.steps || []);
      setWorkflowStatus(workflow.status || 'draft');
      workflowForm.setFieldsValue({
        name: workflow.name,
        description: workflow.description,
        category: workflow.category,
        priority: workflow.priority
      });
    }
  }, [workflow, workflowForm]);

  // Handle step selection
  const handleStepSelect = (step) => {
    setSelectedStep(step);
    setActiveTab('properties');
  };

  // Handle step editing
  const handleStepEdit = (step) => {
    setSelectedStep(step);
    stepForm.setFieldsValue(step);
    setEditModalVisible(true);
  };

  // Handle step deletion
  const handleStepDelete = (stepToDelete) => {
    const newSteps = workflowSteps.filter(step => step.id !== stepToDelete.id);
    setWorkflowSteps(newSteps);
    onStepDelete && onStepDelete(stepToDelete);
    
    if (selectedStep?.id === stepToDelete.id) {
      setSelectedStep(null);
    }
  };

  // Handle step movement
  const handleStepMove = (fromIndex, toIndex) => {
    const newSteps = [...workflowSteps];
    const [movedStep] = newSteps.splice(fromIndex, 1);
    newSteps.splice(toIndex, 0, movedStep);
    setWorkflowSteps(newSteps);
    onStepMove && onStepMove(fromIndex, toIndex);
  };

  // Handle adding new step
  const handleAddStep = () => {
    const newStep = {
      id: `step_${Date.now()}`,
      name: 'New Step',
      type: 'automated',
      description: 'Step description',
      status: 'pending',
      config: {},
      position: workflowSteps.length
    };
    
    setSelectedStep(newStep);
    stepForm.setFieldsValue(newStep);
    setEditModalVisible(true);
  };

  // Handle step form submission
  const handleStepFormSubmit = (values) => {
    if (selectedStep) {
      const updatedStep = { ...selectedStep, ...values };
      
      if (selectedStep.id.startsWith('step_')) {
        // New step
        const newSteps = [...workflowSteps, updatedStep];
        setWorkflowSteps(newSteps);
        onStepAdd && onStepAdd(updatedStep);
      } else {
        // Existing step
        const newSteps = workflowSteps.map(step => 
          step.id === selectedStep.id ? updatedStep : step
        );
        setWorkflowSteps(newSteps);
        onStepEdit && onStepEdit(updatedStep);
      }
      
      setSelectedStep(updatedStep);
    }
    
    setEditModalVisible(false);
    message.success('Step saved successfully');
  };

  // Handle workflow form submission
  const handleWorkflowFormSubmit = (values) => {
    const workflowData = {
      ...workflow,
      ...values,
      steps: workflowSteps,
      status: workflowStatus
    };
    
    onSave && onSave(workflowData);
    message.success('Workflow saved successfully');
  };

  // Handle workflow execution
  const handleRunWorkflow = () => {
    if (workflowSteps.length === 0) {
      message.warning('Please add at least one step to the workflow');
      return;
    }
    
    setWorkflowStatus('running');
    onRun && onRun({ ...workflow, steps: workflowSteps });
    message.success('Workflow started');
  };

  const handleStopWorkflow = () => {
    setWorkflowStatus('stopped');
    onStop && onStop(workflow);
    message.info('Workflow stopped');
  };

  // Get step type options
  const getStepTypeOptions = () => [
    { value: 'automated', label: 'Automated', icon: <ThunderboltOutlined /> },
    { value: 'human', label: 'Human Task', icon: <CheckCircleOutlined /> },
    { value: 'condition', label: 'Condition', icon: <ExclamationCircleOutlined /> },
    { value: 'delay', label: 'Delay', icon: <ClockCircleOutlined /> },
    { value: 'notification', label: 'Notification', icon: <EyeOutlined /> }
  ];

  // Render step properties
  const renderStepProperties = () => {
    if (!selectedStep) {
      return (
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <Text type="secondary">Select a step to view properties</Text>
        </div>
      );
    }

    return (
      <Form
        form={stepForm}
        layout="vertical"
        onFinish={handleStepFormSubmit}
      >
        <Form.Item label="Step Name" name="name" rules={[{ required: true }]}>
          <Input placeholder="Enter step name" />
        </Form.Item>
        
        <Form.Item label="Step Type" name="type" rules={[{ required: true }]}>
          <Select placeholder="Select step type">
            {getStepTypeOptions().map(option => (
              <Option key={option.value} value={option.value}>
                <Space>
                  {option.icon}
                  {option.label}
                </Space>
              </Option>
            ))}
          </Select>
        </Form.Item>
        
        <Form.Item label="Description" name="description">
          <TextArea rows={3} placeholder="Enter step description" />
        </Form.Item>
        
        <Form.Item label="Status" name="status">
          <Select>
            <Option value="pending">Pending</Option>
            <Option value="running">Running</Option>
            <Option value="completed">Completed</Option>
            <Option value="failed">Failed</Option>
          </Select>
        </Form.Item>
        
        <Form.Item label="Priority" name="priority">
          <Select>
            <Option value="low">Low</Option>
            <Option value="medium">Medium</Option>
            <Option value="high">High</Option>
            <Option value="critical">Critical</Option>
          </Select>
        </Form.Item>
        
        <Form.Item label="Timeout (minutes)" name="timeout">
          <InputNumber min={1} max={1440} placeholder="Enter timeout in minutes" />
        </Form.Item>
        
        <Form.Item label="Retry Count" name="retryCount">
          <InputNumber min={0} max={10} placeholder="Enter retry count" />
        </Form.Item>
        
        <Form.Item label="Auto Retry" name="autoRetry" valuePropName="checked">
          <Switch />
        </Form.Item>
        
        <Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">
              Save Step
            </Button>
            <Button onClick={() => setEditModalVisible(false)}>
              Cancel
            </Button>
          </Space>
        </Form.Item>
      </Form>
    );
  };

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="interactive-workflow-builder">
        {/* Header */}
        <Card 
          title={
            <Space>
              <NodeIndexOutlined />
              <span>Workflow Builder</span>
              <Tag color={workflowStatus === 'running' ? 'blue' : 'default'}>
                {workflowStatus}
              </Tag>
            </Space>
          }
          extra={
            <Space>
              <Button 
                icon={<SaveOutlined />}
                onClick={() => handleWorkflowFormSubmit(workflowForm.getFieldsValue())}
              >
                Save
              </Button>
              {workflowStatus === 'running' ? (
                <Button 
                  danger 
                  icon={<PauseCircleOutlined />}
                  onClick={handleStopWorkflow}
                >
                  Stop
                </Button>
              ) : (
                <Button 
                  type="primary" 
                  icon={<PlayCircleOutlined />}
                  onClick={handleRunWorkflow}
                >
                  Run
                </Button>
              )}
            </Space>
          }
        >
          <Form
            form={workflowForm}
            layout="inline"
            onFinish={handleWorkflowFormSubmit}
          >
            <Form.Item label="Name" name="name" rules={[{ required: true }]}>
              <Input placeholder="Workflow name" style={{ width: 200 }} />
            </Form.Item>
            
            <Form.Item label="Description" name="description">
              <Input placeholder="Workflow description" style={{ width: 300 }} />
            </Form.Item>
            
            <Form.Item label="Category" name="category">
              <Select placeholder="Select category" style={{ width: 150 }}>
                <Option value="rcm">RCM</Option>
                <Option value="clinical">Clinical</Option>
                <Option value="operational">Operational</Option>
                <Option value="compliance">Compliance</Option>
              </Select>
            </Form.Item>
            
            <Form.Item label="Priority" name="priority">
              <Select placeholder="Select priority" style={{ width: 120 }}>
                <Option value="low">Low</Option>
                <Option value="medium">Medium</Option>
                <Option value="high">High</Option>
                <Option value="critical">Critical</Option>
              </Select>
            </Form.Item>
          </Form>
        </Card>

        {/* Main Content */}
        <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
          {/* Workflow Steps */}
          <Col span={16}>
            <Card 
              title="Workflow Steps" 
              extra={
                <Button 
                  type="primary" 
                  icon={<PlusOutlined />}
                  onClick={handleAddStep}
                >
                  Add Step
                </Button>
              }
            >
              <div className="workflow-steps-container" style={{ minHeight: 400 }}>
                {workflowSteps.length === 0 ? (
                  <div style={{ 
                    textAlign: 'center', 
                    padding: '40px',
                    color: '#999'
                  }}>
                    <NodeIndexOutlined style={{ fontSize: '48px', marginBottom: '16px' }} />
                    <div>No steps added yet</div>
                    <div style={{ fontSize: '12px', marginTop: '8px' }}>
                      Click "Add Step" to get started
                    </div>
                  </div>
                ) : (
                  workflowSteps.map((step, index) => (
                    <WorkflowStep
                      key={step.id}
                      step={step}
                      index={index}
                      isSelected={selectedStep?.id === step.id}
                      onSelect={handleStepSelect}
                      onEdit={handleStepEdit}
                      onDelete={handleStepDelete}
                      onMove={handleStepMove}
                    />
                  ))
                )}
              </div>
            </Card>
          </Col>

          {/* Properties Panel */}
          <Col span={8}>
            <Card title="Properties" size="small">
              <Tabs 
                activeKey={activeTab} 
                onChange={setActiveTab}
                size="small"
              >
                <TabPane tab="Step" key="properties">
                  {renderStepProperties()}
                </TabPane>
                
                <TabPane tab="Execution" key="execution">
                  <div>
                    <Title level={5}>Execution History</Title>
                    <Timeline size="small">
                      {workflowSteps.map((step, index) => (
                        <Timeline.Item
                          key={step.id}
                          color={
                            step.status === 'completed' ? 'green' :
                            step.status === 'failed' ? 'red' :
                            step.status === 'running' ? 'blue' : 'gray'
                          }
                        >
                          <div>
                            <Text strong>{step.name}</Text>
                            <br />
                            <Text type="secondary" style={{ fontSize: '12px' }}>
                              {step.status} • {new Date().toLocaleTimeString()}
                            </Text>
                          </div>
                        </Timeline.Item>
                      ))}
                    </Timeline>
                  </div>
                </TabPane>
                
                <TabPane tab="Settings" key="settings">
                  <div>
                    <Title level={5}>Workflow Settings</Title>
                    <Space direction="vertical" style={{ width: '100%' }}>
                      <div>
                        <Text strong>Auto Start:</Text>
                        <Switch style={{ marginLeft: 8 }} />
                      </div>
                      <div>
                        <Text strong>Parallel Execution:</Text>
                        <Switch style={{ marginLeft: 8 }} />
                      </div>
                      <div>
                        <Text strong>Error Handling:</Text>
                        <Select defaultValue="stop" style={{ width: 100, marginLeft: 8 }}>
                          <Option value="stop">Stop</Option>
                          <Option value="continue">Continue</Option>
                          <Option value="retry">Retry</Option>
                        </Select>
                      </div>
                    </Space>
                  </div>
                </TabPane>
              </Tabs>
            </Card>
          </Col>
        </Row>

        {/* Step Edit Modal */}
        <Modal
          title="Edit Step"
          visible={editModalVisible}
          onCancel={() => setEditModalVisible(false)}
          footer={null}
          width={600}
        >
          {renderStepProperties()}
        </Modal>
      </div>
    </DndProvider>
  );
};

export default InteractiveWorkflowBuilder;
