import React, { useState } from 'react'
import { Card, Row, Col, Button, Table, Tag, Space, Modal, Form, Input, Select, Upload, message } from 'antd'
import { PlusOutlined, DatabaseOutlined, FileTextOutlined, ApiOutlined, CloudOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'

const { Option } = Select

// Mock data sources
const mockDataSources = [
  {
    key: '1',
    name: 'Sales Database',
    type: 'PostgreSQL',
    status: 'Connected',
    lastSync: '2 minutes ago',
    records: '125,430',
    icon: <DatabaseOutlined />
  },
  {
    key: '2',
    name: 'Customer CSV',
    type: 'CSV File',
    status: 'Connected',
    lastSync: '1 hour ago',
    records: '8,432',
    icon: <FileTextOutlined />
  },
  {
    key: '3',
    name: 'Marketing API',
    type: 'REST API',
    status: 'Connected',
    lastSync: '5 minutes ago',
    records: '45,231',
    icon: <ApiOutlined />
  },
  {
    key: '4',
    name: 'Cloud Storage',
    type: 'AWS S3',
    status: 'Disconnected',
    lastSync: '2 days ago',
    records: '0',
    icon: <CloudOutlined />
  }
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

function DataSources() {
  const [isModalVisible, setIsModalVisible] = useState(false)
  const [form] = Form.useForm()

  const handleAddSource = () => {
    setIsModalVisible(true)
  }

  const handleModalOk = () => {
    form.validateFields().then(values => {
      console.log('New data source:', values)
      message.success('Data source added successfully!')
      setIsModalVisible(false)
      form.resetFields()
    })
  }

  const handleModalCancel = () => {
    setIsModalVisible(false)
    form.resetFields()
  }

  const handleFileUpload = (info) => {
    if (info.file.status === 'done') {
      message.success(`${info.file.name} file uploaded successfully`)
    } else if (info.file.status === 'error') {
      message.error(`${info.file.name} file upload failed`)
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ margin: 0 }}>Data Sources</h1>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAddSource}>
          Add Data Source
        </Button>
      </div>

      {/* Quick Stats */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={8}>
          <Card>
            <div style={{ textAlign: 'center' }}>
              <DatabaseOutlined style={{ fontSize: 24, color: '#1890ff', marginBottom: 8 }} />
              <div style={{ fontSize: 24, fontWeight: 'bold' }}>4</div>
              <div style={{ color: '#666' }}>Total Sources</div>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <div style={{ textAlign: 'center' }}>
              <Tag color="green" style={{ fontSize: 24, marginBottom: 8 }}>3</Tag>
              <div style={{ fontSize: 24, fontWeight: 'bold' }}>Connected</div>
              <div style={{ color: '#666' }}>Active Sources</div>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 24, fontWeight: 'bold' }}>178,093</div>
              <div style={{ color: '#666' }}>Total Records</div>
            </div>
          </Card>
        </Col>
      </Row>

      {/* Data Sources Table */}
      <Card>
        <Table 
          columns={columns} 
          dataSource={mockDataSources}
          pagination={false}
        />
      </Card>

      {/* Add Data Source Modal */}
      <Modal
        title="Add New Data Source"
        open={isModalVisible}
        onOk={handleModalOk}
        onCancel={handleModalCancel}
        width={600}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="Data Source Name"
            rules={[{ required: true, message: 'Please enter a name' }]}
          >
            <Input placeholder="e.g., Sales Database" />
          </Form.Item>
          
          <Form.Item
            name="type"
            label="Data Source Type"
            rules={[{ required: true, message: 'Please select a type' }]}
          >
            <Select placeholder="Select data source type">
              <Option value="postgresql">PostgreSQL Database</Option>
              <Option value="mysql">MySQL Database</Option>
              <Option value="csv">CSV File</Option>
              <Option value="api">REST API</Option>
              <Option value="s3">AWS S3</Option>
              <Option value="mongodb">MongoDB</Option>
            </Select>
          </Form.Item>
          
          <Form.Item
            name="connectionString"
            label="Connection String"
            rules={[{ required: true, message: 'Please enter connection details' }]}
          >
            <Input placeholder="e.g., postgresql://user:pass@host:port/db" />
          </Form.Item>
          
          <Form.Item
            name="description"
            label="Description"
          >
            <Input.TextArea rows={3} placeholder="Optional description" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default DataSources
