import React, { useState } from 'react'
import { Card, Row, Col, Button, Table, Tag, Space, Modal, Form, Input, Select, DatePicker, message } from 'antd'
import { DownloadOutlined, PlusOutlined, EyeOutlined, EditOutlined, DeleteOutlined, FileTextOutlined } from '@ant-design/icons'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, AreaChart, Area } from 'recharts'

const { Option } = Select
const { RangePicker } = DatePicker

// Mock reports data
const mockReports = [
  {
    key: '1',
    name: 'Monthly Sales Report',
    type: 'Sales',
    status: 'Completed',
    created: '2024-01-15',
    lastRun: '2024-01-15 10:30',
    records: '12,543',
    size: '2.4 MB'
  },
  {
    key: '2',
    name: 'Customer Analytics',
    type: 'Analytics',
    status: 'Running',
    created: '2024-01-14',
    lastRun: '2024-01-15 09:15',
    records: '8,432',
    size: '1.8 MB'
  },
  {
    key: '3',
    name: 'Revenue Summary',
    type: 'Financial',
    status: 'Completed',
    created: '2024-01-13',
    lastRun: '2024-01-14 16:45',
    records: '5,231',
    size: '1.2 MB'
  },
  {
    key: '4',
    name: 'User Engagement',
    type: 'Analytics',
    status: 'Failed',
    created: '2024-01-12',
    lastRun: '2024-01-13 14:20',
    records: '0',
    size: '0 MB'
  }
]

const columns = [
  {
    title: 'Report Name',
    dataIndex: 'name',
    key: 'name',
    render: (text, record) => (
      <Space>
        <FileTextOutlined />
        {text}
      </Space>
    )
  },
  {
    title: 'Type',
    dataIndex: 'type',
    key: 'type',
    render: (type) => {
      const colors = {
        'Sales': 'blue',
        'Analytics': 'green',
        'Financial': 'orange',
        'Marketing': 'purple'
      }
      return <Tag color={colors[type]}>{type}</Tag>
    }
  },
  {
    title: 'Status',
    dataIndex: 'status',
    key: 'status',
    render: (status) => {
      const colors = {
        'Completed': 'green',
        'Running': 'blue',
        'Failed': 'red',
        'Pending': 'orange'
      }
      return <Tag color={colors[status]}>{status}</Tag>
    }
  },
  {
    title: 'Records',
    dataIndex: 'records',
    key: 'records'
  },
  {
    title: 'Size',
    dataIndex: 'size',
    key: 'size'
  },
  {
    title: 'Last Run',
    dataIndex: 'lastRun',
    key: 'lastRun'
  },
  {
    title: 'Actions',
    key: 'actions',
    render: (_, record) => (
      <Space>
        <Button type="link" icon={<EyeOutlined />} size="small">
          View
        </Button>
        <Button type="link" icon={<DownloadOutlined />} size="small">
          Download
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

// Mock chart data for report previews
const reportChartData = [
  { name: 'Q1', sales: 4000, revenue: 2400, profit: 1200 },
  { name: 'Q2', sales: 3000, revenue: 1398, profit: 800 },
  { name: 'Q3', sales: 2000, revenue: 9800, profit: 4000 },
  { name: 'Q4', sales: 2780, revenue: 3908, profit: 1800 }
]

function Reports() {
  const [isModalVisible, setIsModalVisible] = useState(false)
  const [form] = Form.useForm()

  const handleCreateReport = () => {
    setIsModalVisible(true)
  }

  const handleModalOk = () => {
    form.validateFields().then(values => {
      console.log('New report:', values)
      message.success('Report created successfully!')
      setIsModalVisible(false)
      form.resetFields()
    })
  }

  const handleModalCancel = () => {
    setIsModalVisible(false)
    form.resetFields()
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ margin: 0 }}>Reports</h1>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreateReport}>
          Create Report
        </Button>
      </div>

      {/* Quick Stats */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={6}>
          <Card>
            <div style={{ textAlign: 'center' }}>
              <FileTextOutlined style={{ fontSize: 24, color: '#1890ff', marginBottom: 8 }} />
              <div style={{ fontSize: 24, fontWeight: 'bold' }}>12</div>
              <div style={{ color: '#666' }}>Total Reports</div>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={6}>
          <Card>
            <div style={{ textAlign: 'center' }}>
              <Tag color="green" style={{ fontSize: 24, marginBottom: 8 }}>8</Tag>
              <div style={{ fontSize: 24, fontWeight: 'bold' }}>Completed</div>
              <div style={{ color: '#666' }}>This Month</div>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={6}>
          <Card>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 24, fontWeight: 'bold' }}>26,206</div>
              <div style={{ color: '#666' }}>Total Records</div>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={6}>
          <Card>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 24, fontWeight: 'bold' }}>5.4 MB</div>
              <div style={{ color: '#666' }}>Total Size</div>
            </div>
          </Card>
        </Col>
      </Row>

      {/* Report Preview Charts */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} lg={12}>
          <Card title="Sales Trend" extra={<Button type="link">View Full Report</Button>}>
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={reportChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Area type="monotone" dataKey="sales" stackId="1" stroke="#8884d8" fill="#8884d8" />
              </AreaChart>
            </ResponsiveContainer>
          </Card>
        </Col>
        
        <Col xs={24} lg={12}>
          <Card title="Revenue vs Profit" extra={<Button type="link">View Full Report</Button>}>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={reportChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="revenue" fill="#1890ff" />
                <Bar dataKey="profit" fill="#52c41a" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>

      {/* Reports Table */}
      <Card title="All Reports" extra={<Button icon={<DownloadOutlined />}>Export All</Button>}>
        <Table 
          columns={columns} 
          dataSource={mockReports}
          pagination={{ pageSize: 10 }}
        />
      </Card>

      {/* Create Report Modal */}
      <Modal
        title="Create New Report"
        open={isModalVisible}
        onOk={handleModalOk}
        onCancel={handleModalCancel}
        width={600}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="Report Name"
            rules={[{ required: true, message: 'Please enter a report name' }]}
          >
            <Input placeholder="e.g., Monthly Sales Report" />
          </Form.Item>
          
          <Form.Item
            name="type"
            label="Report Type"
            rules={[{ required: true, message: 'Please select a type' }]}
          >
            <Select placeholder="Select report type">
              <Option value="sales">Sales</Option>
              <Option value="analytics">Analytics</Option>
              <Option value="financial">Financial</Option>
              <Option value="marketing">Marketing</Option>
            </Select>
          </Form.Item>
          
          <Form.Item
            name="dateRange"
            label="Date Range"
            rules={[{ required: true, message: 'Please select a date range' }]}
          >
            <RangePicker style={{ width: '100%' }} />
          </Form.Item>
          
          <Form.Item
            name="dataSource"
            label="Data Source"
            rules={[{ required: true, message: 'Please select a data source' }]}
          >
            <Select placeholder="Select data source">
              <Option value="sales_db">Sales Database</Option>
              <Option value="customer_csv">Customer CSV</Option>
              <Option value="marketing_api">Marketing API</Option>
            </Select>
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

export default Reports
