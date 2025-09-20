import React, { useState } from 'react'
import { Card, Row, Col, Button, Table, Tag, Space, Modal, Form, Input, Select, Switch, message, Progress, Badge } from 'antd'
import { 
  PlusOutlined, 
  DatabaseOutlined, 
  ApiOutlined, 
  CloudOutlined, 
  EditOutlined, 
  DeleteOutlined,
  PlayCircleOutlined,
  PauseCircleOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  SyncOutlined
} from '@ant-design/icons'
import { mockData } from '../services/mockData'

const { Option } = Select

// Use consistent mock data
const mockConnectors = mockData.connectors.map(connector => ({
  ...connector,
  icon: connector.icon === 'ApiOutlined' ? <ApiOutlined /> : 
        connector.icon === 'DatabaseOutlined' ? <DatabaseOutlined /> : 
        connector.icon === 'CloudOutlined' ? <CloudOutlined /> : <DatabaseOutlined />
}))

const connectorTypes = [
  { value: 'fhir', label: 'FHIR REST API', description: 'Healthcare interoperability standard' },
  { value: 'hl7', label: 'HL7 v2 (MLLP)', description: 'Legacy hospital systems' },
  { value: 'sftp', label: 'SFTP/EDI', description: 'Claims and financial data' },
  { value: 'mqtt', label: 'MQTT/IoT', description: 'Device telemetry data' },
  { value: 'pacs', label: 'PACS/LIS', description: 'Imaging and lab systems' },
  { value: 'erp', label: 'HR/ERP', description: 'Enterprise resource planning' }
]

const columns = [
  {
    title: 'Name',
    dataIndex: 'name',
    key: 'name',
    render: (text, record) => (
      <Space>
        {record.icon}
        {text}
      </Space>
    )
  },
  {
    title: 'Type',
    dataIndex: 'type',
    key: 'type'
  },
  {
    title: 'Status',
    dataIndex: 'status',
    key: 'status',
    render: (status) => (
      <Tag color={status === 'Connected' ? 'green' : 'red'}>
        {status}
      </Tag>
    )
  },
  {
    title: 'Health',
    dataIndex: 'health',
    key: 'health',
    render: (health) => {
      const colors = {
        'healthy': 'green',
        'warning': 'orange',
        'error': 'red'
      }
      const icons = {
        'healthy': <CheckCircleOutlined />,
        'warning': <ExclamationCircleOutlined />,
        'error': <ExclamationCircleOutlined />
      }
      return (
        <Tag color={colors[health]} icon={icons[health]}>
          {health.toUpperCase()}
        </Tag>
      )
    }
  },
  {
    title: 'Last Sync',
    dataIndex: 'lastSync',
    key: 'lastSync'
  },
  {
    title: 'Records',
    dataIndex: 'records',
    key: 'records'
  },
  {
    title: 'Actions',
    key: 'actions',
    render: (_, record) => (
      <Space>
        <Button 
          type="link" 
          icon={record.status === 'Connected' ? <PauseCircleOutlined /> : <PlayCircleOutlined />} 
          size="small"
        >
          {record.status === 'Connected' ? 'Pause' : 'Start'}
        </Button>
        <Button type="link" icon={<SyncOutlined />} size="small">
          Sync
        </Button>
        <Button type="link" icon={<EditOutlined />} size="small">
          Edit
        </Button>
        <Button type="link" icon={<DeleteOutlined />} size="small" danger>
          Delete
        </Button>
      </Space>
    )
  }
]

function ConnectorManagement() {
  const [isModalVisible, setIsModalVisible] = useState(false)
  const [form] = Form.useForm()
  const [connectors, setConnectors] = useState(mockConnectors)

  const handleAddConnector = () => {
    setIsModalVisible(true)
  }

  const handleModalOk = () => {
    form.validateFields().then(values => {
      console.log('New connector:', values)
      message.success('Connector added successfully!')
      setIsModalVisible(false)
      form.resetFields()
    })
  }

  const handleModalCancel = () => {
    setIsModalVisible(false)
    form.resetFields()
  }

  const getConnectorConfigFields = (type) => {
    const configs = {
      'fhir': [
        { name: 'base_url', label: 'Base URL', required: true },
        { name: 'client_id', label: 'Client ID', required: true },
        { name: 'client_secret', label: 'Client Secret', required: true },
        { name: 'version', label: 'FHIR Version', required: false }
      ],
      'hl7': [
        { name: 'host', label: 'Host', required: true },
        { name: 'port', label: 'Port', required: true },
        { name: 'version', label: 'HL7 Version', required: true },
        { name: 'message_types', label: 'Message Types', required: false }
      ],
      'sftp': [
        { name: 'host', label: 'Host', required: true },
        { name: 'username', label: 'Username', required: true },
        { name: 'password', label: 'Password', required: true },
        { name: 'directory', label: 'Directory', required: false }
      ],
      'mqtt': [
        { name: 'broker', label: 'Broker URL', required: true },
        { name: 'port', label: 'Port', required: true },
        { name: 'username', label: 'Username', required: false },
        { name: 'password', label: 'Password', required: false }
      ]
    }
    return configs[type] || []
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ margin: 0 }}>Connector Management</h1>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAddConnector}>
          Add Connector
        </Button>
      </div>

      {/* Quick Stats */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={6}>
          <Card>
            <div style={{ textAlign: 'center' }}>
              <DatabaseOutlined style={{ fontSize: 24, color: '#1890ff', marginBottom: 8 }} />
              <div style={{ fontSize: 24, fontWeight: 'bold' }}>4</div>
              <div style={{ color: '#666' }}>Total Connectors</div>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={6}>
          <Card>
            <div style={{ textAlign: 'center' }}>
              <Badge count={3} color="green">
                <CheckCircleOutlined style={{ fontSize: 24, color: '#52c41a', marginBottom: 8 }} />
              </Badge>
              <div style={{ fontSize: 24, fontWeight: 'bold' }}>3</div>
              <div style={{ color: '#666' }}>Connected</div>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={6}>
          <Card>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 24, fontWeight: 'bold' }}>178,093</div>
              <div style={{ color: '#666' }}>Total Records</div>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={6}>
          <Card>
            <div style={{ textAlign: 'center' }}>
              <SyncOutlined style={{ fontSize: 24, color: '#faad14', marginBottom: 8 }} />
              <div style={{ fontSize: 24, fontWeight: 'bold' }}>2m</div>
              <div style={{ color: '#666' }}>Avg Sync Time</div>
            </div>
          </Card>
        </Col>
      </Row>

      {/* Connectors Table */}
      <Card title="Data Connectors" extra={<Button icon={<SyncOutlined />}>Sync All</Button>}>
        <Table 
          columns={columns} 
          dataSource={connectors}
          pagination={false}
        />
      </Card>

      {/* Add Connector Modal */}
      <Modal
        title="Add New Connector"
        open={isModalVisible}
        onOk={handleModalOk}
        onCancel={handleModalCancel}
        width={600}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="Connector Name"
            rules={[{ required: true, message: 'Please enter a name' }]}
          >
            <Input placeholder="e.g., Epic FHIR Server" />
          </Form.Item>
          
          <Form.Item
            name="type"
            label="Connector Type"
            rules={[{ required: true, message: 'Please select a type' }]}
          >
            <Select placeholder="Select connector type" onChange={() => form.setFieldsValue({ config: {} })}>
              {connectorTypes.map(type => (
                <Option key={type.value} value={type.value}>
                  <div>
                    <div style={{ fontWeight: 'bold' }}>{type.label}</div>
                    <div style={{ fontSize: 12, color: '#666' }}>{type.description}</div>
                  </div>
                </Option>
              ))}
            </Select>
          </Form.Item>
          
          <Form.Item
            name="description"
            label="Description"
          >
            <Input.TextArea rows={3} placeholder="Optional description" />
          </Form.Item>
          
          <Form.Item
            name="enabled"
            label="Enable Connector"
            valuePropName="checked"
            initialValue={true}
          >
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default ConnectorManagement
