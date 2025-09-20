import React, { useState, useEffect } from 'react';
import {
  Card,
  Table,
  Tag,
  Button,
  Space,
  Modal,
  Form,
  Input,
  Select,
  Row,
  Col,
  Statistic,
  Alert,
  Tabs,
  Timeline,
  Descriptions,
  Badge,
  Tooltip,
  Progress,
  Divider
} from 'antd';
import {
  ExclamationCircleOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  UserOutlined,
  EyeOutlined,
  EditOutlined,
  AlertOutlined,
  WarningOutlined,
  InfoCircleOutlined,
  CloseCircleOutlined
} from '@ant-design/icons';
import { anomalyDetectionApi } from '../services/anomalyDetectionApi';

const { TabPane } = Tabs;
const { Option } = Select;
const { TextArea } = Input;

const AnomalyDetection = () => {
  const [anomalies, setAnomalies] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [metrics, setMetrics] = useState({});
  const [loading, setLoading] = useState(false);
  const [selectedAnomaly, setSelectedAnomaly] = useState(null);
  const [explainModalVisible, setExplainModalVisible] = useState(false);
  const [taskModalVisible, setTaskModalVisible] = useState(false);
  const [feedbackModalVisible, setFeedbackModalVisible] = useState(false);
  const [explanation, setExplanation] = useState({});
  const [form] = Form.useForm();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [anomaliesRes, tasksRes, metricsRes] = await Promise.all([
        anomalyDetectionApi.getAnomalies(),
        anomalyDetectionApi.getTasks(),
        anomalyDetectionApi.getMetrics()
      ]);
      
      setAnomalies(anomaliesRes.anomalies || []);
      setTasks(tasksRes.tasks || []);
      setMetrics(metricsRes || {});
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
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

  const getSeverityIcon = (severity) => {
    const icons = {
      critical: <CloseCircleOutlined />,
      high: <ExclamationCircleOutlined />,
      medium: <WarningOutlined />,
      low: <InfoCircleOutlined />
    };
    return icons[severity] || <InfoCircleOutlined />;
  };

  const getStatusColor = (status) => {
    const colors = {
      open: 'red',
      assigned: 'blue',
      in_progress: 'orange',
      completed: 'green',
      cancelled: 'gray'
    };
    return colors[status] || 'default';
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

  const handleExplainAnomaly = async (anomalyId) => {
    try {
      const explanation = await anomalyDetectionApi.explainAnomaly(anomalyId);
      setExplanation(explanation);
      setExplainModalVisible(true);
    } catch (error) {
      console.error('Error explaining anomaly:', error);
    }
  };

  const handleAssignTask = async (taskId, assignedTo) => {
    try {
      await anomalyDetectionApi.assignTask(taskId, assignedTo);
      loadData();
    } catch (error) {
      console.error('Error assigning task:', error);
    }
  };

  const handleUpdateTaskStatus = async (taskId, status, notes) => {
    try {
      await anomalyDetectionApi.updateTaskStatus(taskId, status, notes);
      loadData();
    } catch (error) {
      console.error('Error updating task status:', error);
    }
  };

  const handleAddFeedback = async (values) => {
    try {
      await anomalyDetectionApi.addFeedback(values);
      setFeedbackModalVisible(false);
      form.resetFields();
      loadData();
    } catch (error) {
      console.error('Error adding feedback:', error);
    }
  };

  const anomalyColumns = [
    {
      title: 'Anomaly ID',
      dataIndex: 'anomaly_id',
      key: 'anomaly_id',
      width: 150,
      render: (text) => <code>{text}</code>
    },
    {
      title: 'Detector',
      dataIndex: 'detector',
      key: 'detector',
      width: 120
    },
    {
      title: 'Class',
      dataIndex: 'anomaly_class',
      key: 'anomaly_class',
      width: 120,
      render: (text) => <Tag color="blue">{text}</Tag>
    },
    {
      title: 'Severity',
      dataIndex: 'severity',
      key: 'severity',
      width: 100,
      render: (severity) => (
        <Tag color={getSeverityColor(severity)} icon={getSeverityIcon(severity)}>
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
      title: 'Expected Impact',
      key: 'expected_impact',
      width: 120,
      render: (_, record) => (
        <div>
          <div>${record.expected_impact?.dollars?.toFixed(0) || 0}</div>
          <div style={{ fontSize: '12px', color: '#666' }}>
            {record.expected_impact?.patient_risk_level || 'low'} risk
          </div>
        </div>
      )
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status) => (
        <Tag color={getStatusColor(status)}>
          {status.toUpperCase()}
        </Tag>
      )
    },
    {
      title: 'Created',
      dataIndex: 'created_ts',
      key: 'created_ts',
      width: 120,
      render: (text) => new Date(text).toLocaleString()
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 150,
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => handleExplainAnomaly(record.anomaly_id)}
          >
            Explain
          </Button>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => {
              setSelectedAnomaly(record);
              setFeedbackModalVisible(true);
            }}
          >
            Feedback
          </Button>
        </Space>
      )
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
        <Tag color={getStatusColor(status)}>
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
    },
    {
      title: 'Description',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 150,
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            size="small"
            onClick={() => {
              const assignedTo = prompt('Assign to (user ID):');
              if (assignedTo) {
                handleAssignTask(record.task_id, assignedTo);
              }
            }}
          >
            Assign
          </Button>
          <Button
            type="link"
            size="small"
            onClick={() => {
              const status = prompt('New status (pending/assigned/in_progress/completed/cancelled):');
              const notes = prompt('Resolution notes (optional):');
              if (status) {
                handleUpdateTaskStatus(record.task_id, status, notes);
              }
            }}
          >
            Update
          </Button>
        </Space>
      )
    }
  ];

  return (
    <div style={{ padding: '24px' }}>
      <h2>Anomaly Detection & Response</h2>
      
      {/* Metrics Overview */}
      <Row gutter={16} style={{ marginBottom: '24px' }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="Total Anomalies"
              value={metrics.detection_metrics?.total_anomalies || 0}
              prefix={<AlertOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Active Tasks"
              value={metrics.task_metrics?.active_tasks || 0}
              prefix={<ClockCircleOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Overdue Tasks"
              value={metrics.task_metrics?.overdue_tasks || 0}
              prefix={<ExclamationCircleOutlined />}
              valueStyle={{ color: '#ff4d4f' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="SLA Compliance"
              value={metrics.task_metrics?.sla_compliance || 0}
              suffix="%"
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
      </Row>

      <Tabs defaultActiveKey="anomalies">
        <TabPane tab="Anomalies" key="anomalies">
          <Card>
            <Table
              columns={anomalyColumns}
              dataSource={anomalies}
              loading={loading}
              rowKey="anomaly_id"
              pagination={{ pageSize: 20 }}
              scroll={{ x: 1200 }}
            />
          </Card>
        </TabPane>
        
        <TabPane tab="Tasks" key="tasks">
          <Card>
            <Table
              columns={taskColumns}
              dataSource={tasks}
              loading={loading}
              rowKey="task_id"
              pagination={{ pageSize: 20 }}
              scroll={{ x: 1200 }}
            />
          </Card>
        </TabPane>
        
        <TabPane tab="Metrics" key="metrics">
          <Row gutter={16}>
            <Col span={12}>
              <Card title="Detection Performance" size="small">
                <Descriptions column={1} size="small">
                  <Descriptions.Item label="Precision@10">
                    {metrics.detection_metrics?.detection_performance?.precision_at_10?.toFixed(3) || 'N/A'}
                  </Descriptions.Item>
                  <Descriptions.Item label="Recall@10">
                    {metrics.detection_metrics?.detection_performance?.recall_at_10?.toFixed(3) || 'N/A'}
                  </Descriptions.Item>
                  <Descriptions.Item label="False Positive Rate">
                    {metrics.detection_metrics?.detection_performance?.false_positive_rate?.toFixed(3) || 'N/A'}
                  </Descriptions.Item>
                  <Descriptions.Item label="Avg Detection Time">
                    {metrics.detection_metrics?.detection_performance?.time_to_detect_median_minutes?.toFixed(1) || 'N/A'} min
                  </Descriptions.Item>
                </Descriptions>
              </Card>
            </Col>
            <Col span={12}>
              <Card title="Task Performance" size="small">
                <Descriptions column={1} size="small">
                  <Descriptions.Item label="Avg Resolution Time">
                    {metrics.task_metrics?.avg_resolution_time_hours?.toFixed(1) || 'N/A'} hours
                  </Descriptions.Item>
                  <Descriptions.Item label="Tasks by Priority">
                    <div>
                      {Object.entries(metrics.task_metrics?.tasks_by_priority || {}).map(([priority, count]) => (
                        <Tag key={priority} color={getPriorityColor(priority)}>
                          {priority}: {count}
                        </Tag>
                      ))}
                    </div>
                  </Descriptions.Item>
                </Descriptions>
              </Card>
            </Col>
          </Row>
        </TabPane>
      </Tabs>

      {/* Explanation Modal */}
      <Modal
        title="Anomaly Explanation"
        visible={explainModalVisible}
        onCancel={() => setExplainModalVisible(false)}
        footer={null}
        width={800}
      >
        {explanation.why_fired && (
          <div>
            <h4>Why This Anomaly Fired</h4>
            <Descriptions column={2} size="small">
              <Descriptions.Item label="Detector Type">
                {explanation.why_fired.detector_type}
              </Descriptions.Item>
              <Descriptions.Item label="Description">
                {explanation.why_fired.description}
              </Descriptions.Item>
              <Descriptions.Item label="ARS Score">
                <Badge count={explanation.ars} style={{ backgroundColor: '#1890ff' }} />
              </Descriptions.Item>
              <Descriptions.Item label="Severity">
                <Tag color={getSeverityColor(explanation.severity)}>
                  {explanation.severity.toUpperCase()}
                </Tag>
              </Descriptions.Item>
            </Descriptions>
            
            <Divider />
            
            <h4>Input Features</h4>
            <pre style={{ background: '#f5f5f5', padding: '12px', borderRadius: '4px' }}>
              {JSON.stringify(explanation.why_fired.input_features, null, 2)}
            </pre>
            
            <h4>Top Contributing Features</h4>
            <Timeline>
              {explanation.why_fired.top_contributors?.map((contributor, index) => (
                <Timeline.Item key={index}>
                  <strong>{contributor.feature}</strong>: {contributor.contribution.toFixed(3)}
                </Timeline.Item>
              ))}
            </Timeline>
          </div>
        )}
      </Modal>

      {/* Feedback Modal */}
      <Modal
        title="Add Feedback"
        visible={feedbackModalVisible}
        onCancel={() => setFeedbackModalVisible(false)}
        onOk={() => form.submit()}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleAddFeedback}
        >
          <Form.Item
            name="anomaly_id"
            label="Anomaly ID"
            initialValue={selectedAnomaly?.anomaly_id}
          >
            <Input disabled />
          </Form.Item>
          
          <Form.Item
            name="resolution_type"
            label="Resolution Type"
            rules={[{ required: true }]}
          >
            <Select>
              <Option value="true_positive">True Positive</Option>
              <Option value="false_positive">False Positive</Option>
              <Option value="unknown">Unknown</Option>
            </Select>
          </Form.Item>
          
          <Form.Item
            name="resolution_result"
            label="Resolution Result"
            rules={[{ required: true }]}
          >
            <Select>
              <Option value="resolved">Resolved</Option>
              <Option value="dismissed">Dismissed</Option>
              <Option value="escalated">Escalated</Option>
            </Select>
          </Form.Item>
          
          <Form.Item
            name="notes"
            label="Notes"
          >
            <TextArea rows={3} />
          </Form.Item>
          
          <Form.Item
            name="resolved_by"
            label="Resolved By"
          >
            <Input />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default AnomalyDetection;
