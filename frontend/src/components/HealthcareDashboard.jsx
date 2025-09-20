import React, { useState, useEffect } from 'react'
import { Card, Row, Col, Statistic, Table, Progress, Alert, Button, Space, Tag, Timeline, Badge } from 'antd'
import { 
  UserOutlined, 
  MedicineBoxOutlined, 
  DollarOutlined, 
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  CheckCircleOutlined,
  SyncOutlined,
  FileTextOutlined
} from '@ant-design/icons'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts'
import { mockData } from '../services/mockData'

// Use consistent mock data
const mockHealthcareKPIs = mockData.kpis.healthcare
const mockDischargeData = mockData.chartData.dischargePredictions
const mockDenialData = mockData.chartData.denialReasons
const mockPatientTableData = mockData.patients.map(patient => ({
  key: patient.id,
  mrn: patient.mrn,
  name: patient.name,
  room: patient.room,
  admission: new Date(patient.admission).toISOString().split('T')[0],
  predicted_los: `${patient.predicted_los} days`,
  discharge_readiness: patient.discharge_readiness,
  status: patient.status,
  priority: patient.priority
}))
const mockWorkflowTasks = mockData.workflowTasks

const columns = [
  { title: 'MRN', dataIndex: 'mrn', key: 'mrn' },
  { title: 'Patient Name', dataIndex: 'name', key: 'name' },
  { title: 'Room', dataIndex: 'room', key: 'room' },
  { title: 'Admission', dataIndex: 'admission', key: 'admission' },
  { title: 'Predicted LOS', dataIndex: 'predicted_los', key: 'predicted_los' },
  { 
    title: 'Discharge Readiness', 
    dataIndex: 'discharge_readiness', 
    key: 'discharge_readiness',
    render: (value) => (
      <Progress 
        percent={value} 
        size="small" 
        status={value >= 80 ? 'success' : value >= 60 ? 'active' : 'exception'}
      />
    )
  },
  { 
    title: 'Status', 
    dataIndex: 'status', 
    key: 'status',
    render: (status) => (
      <Tag color={status === 'Ready' ? 'green' : 'orange'}>{status}</Tag>
    )
  },
  { 
    title: 'Priority', 
    dataIndex: 'priority', 
    key: 'priority',
    render: (priority) => (
      <Tag color={priority === 'high' ? 'red' : priority === 'medium' ? 'orange' : 'green'}>
        {priority.toUpperCase()}
      </Tag>
    )
  }
]

function HealthcareDashboard() {
  const [workflowTasks, setWorkflowTasks] = useState(mockWorkflowTasks)
  const [alerts, setAlerts] = useState([
    { type: 'warning', message: '3 patients overdue for discharge', count: 3 },
    { type: 'error', message: 'High-value denial needs immediate attention', count: 1 },
    { type: 'info', message: 'New FHIR data sync completed', count: 1 }
  ])

  const getTaskIcon = (type) => {
    switch (type) {
      case 'discharge': return <ClockCircleOutlined />
      case 'denial': return <DollarOutlined />
      default: return <FileTextOutlined />
    }
  }

  const getTaskColor = (status) => {
    switch (status) {
      case 'completed': return 'green'
      case 'in_progress': return 'blue'
      case 'pending': return 'orange'
      default: return 'gray'
    }
  }

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 600 }}>Healthcare Operations Dashboard</h1>
        <p style={{ margin: '8px 0 0 0', color: '#666' }}>
          Real-time view of patient flow, discharge readiness, and revenue cycle management
        </p>
      </div>

      {/* Alerts */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {alerts.map((alert, index) => (
          <Col xs={24} sm={8} key={index}>
            <Alert
              message={alert.message}
              type={alert.type}
              showIcon
              action={
                <Button size="small" type="text">
                  View Details
                </Button>
              }
            />
          </Col>
        ))}
      </Row>

      {/* Healthcare KPIs */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {mockHealthcareKPIs.map((kpi, index) => (
          <Col xs={24} sm={12} lg={6} key={index}>
            <Card>
              <Statistic
                title={kpi.title}
                value={kpi.value}
                prefix={kpi.prefix}
                suffix={kpi.suffix}
                valueStyle={{ color: kpi.color }}
              />
              <div style={{ marginTop: 8, fontSize: 12, color: kpi.color }}>
                {kpi.trend} vs last week
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      {/* Charts Row */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} lg={16}>
          <Card title="Discharge Predictions vs Actual" extra={<Button type="link">View Details</Button>}>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={mockDischargeData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="predicted" stroke="#1890ff" strokeWidth={2} name="Predicted" />
                <Line type="monotone" dataKey="actual" stroke="#52c41a" strokeWidth={2} name="Actual" />
                <Line type="monotone" dataKey="target" stroke="#faad14" strokeWidth={2} strokeDasharray="5 5" name="Target" />
              </LineChart>
            </ResponsiveContainer>
          </Card>
        </Col>
        
        <Col xs={24} lg={8}>
          <Card title="Denial Reasons">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={mockDenialData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {mockDenialData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>

      {/* Patient Table and Workflow Tasks */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <Card title="Patient Discharge Status" extra={<Button type="primary">Export</Button>}>
            <Table 
              columns={columns} 
              dataSource={mockPatientTableData} 
              pagination={{ pageSize: 10 }}
              size="small"
            />
          </Card>
        </Col>
        
        <Col xs={24} lg={8}>
          <Card title="Workflow Tasks" extra={<Button type="link">View All</Button>}>
            <Timeline>
              {workflowTasks.slice(0, 5).map((task) => (
                <Timeline.Item
                  key={task.id}
                  dot={getTaskIcon(task.type)}
                  color={getTaskColor(task.status)}
                >
                  <div style={{ fontSize: 12 }}>
                    <div style={{ fontWeight: 'bold' }}>{task.patient}</div>
                    <div style={{ color: '#666' }}>{task.task}</div>
                    <div style={{ marginTop: 4 }}>
                      <Tag color={getTaskColor(task.status)} size="small">
                        {task.status.toUpperCase()}
                      </Tag>
                      <Tag color={task.priority === 'high' ? 'red' : 'orange'} size="small">
                        {task.priority.toUpperCase()}
                      </Tag>
                    </div>
                  </div>
                </Timeline.Item>
              ))}
            </Timeline>
          </Card>
        </Col>
      </Row>
    </div>
  )
}

export default HealthcareDashboard
