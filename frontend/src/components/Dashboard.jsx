import React, { useState, useEffect } from 'react'
import { Layout, Menu, Card, Row, Col, Statistic, Progress, Table, Button, Space, Avatar, Dropdown, message, Spin } from 'antd'
import { 
  DashboardOutlined, 
  BarChartOutlined, 
  PieChartOutlined, 
  LineChartOutlined,
  DatabaseOutlined,
  SettingOutlined,
  UserOutlined,
  LogoutOutlined,
  BellOutlined,
  SearchOutlined,
  MenuOutlined,
  MedicineBoxOutlined
} from '@ant-design/icons'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts'
import Analytics from './Analytics'
import DataSources from './DataSources'
import Reports from './Reports'
import HealthcareDashboard from './HealthcareDashboard'
import ConnectorManagement from './ConnectorManagement'
import DataConsistencyIndicator from './DataConsistencyIndicator'
import AnomalyDetection from './AnomalyDetection'
import NotificationCenter from './NotificationCenter'
import ActivityFeed from './ActivityFeed'
import HealthcareChat from './HealthcareChat'
import MockDataDashboard from './MockDataDashboard'
import OntologyBuilder from './OntologyBuilder'
import DecisionSupport from './DecisionSupport'
import PerformanceMonitor from './PerformanceMonitor'
import DataQualityMonitor from './DataQualityMonitor'
import FunctionalDashboard from './FunctionalDashboard'
import PalantirWorkshop from './PalantirWorkshop'
import InteractiveObjects from './InteractiveObjects'
import { mockData } from '../services/mockData'
import healthcareApi from '../services/healthcareApi'

const { Header, Sider, Content } = Layout

// Use consistent mock data
const mockKPIs = mockData.kpis.business
const mockChartData = mockData.chartData.revenueUsers
const mockPieData = mockData.chartData.deviceUsage
const mockTableData = mockData.patients.map(patient => ({
  key: patient.id,
  name: patient.name,
  age: patient.age,
  address: `Room ${patient.room}`,
  status: patient.status === 'Ready' ? 'Active' : 'Pending'
}))

const columns = [
  { title: 'Name', dataIndex: 'name', key: 'name' },
  { title: 'Age', dataIndex: 'age', key: 'age' },
  { title: 'Address', dataIndex: 'address', key: 'address' },
  { title: 'Status', dataIndex: 'status', key: 'status' }
]

// Main Dashboard Content Component
function DashboardContent() {
  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 600 }}>Dashboard</h1>
        <p style={{ margin: '8px 0 0 0', color: '#666' }}>Welcome back! Here's what's happening with your business.</p>
      </div>

      {/* KPI Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {mockKPIs.map((kpi, index) => (
          <Col xs={24} sm={12} lg={6} key={index}>
            <Card>
              <Statistic
                title={kpi.title}
                value={kpi.value}
                prefix={kpi.prefix}
                suffix={kpi.suffix}
                valueStyle={{ color: kpi.color }}
              />
            </Card>
          </Col>
        ))}
      </Row>

      {/* Charts Row */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} lg={16}>
          <Card title="Revenue & Users Trend" extra={<Button type="link">View Details</Button>}>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={mockChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="revenue" stroke="#1890ff" strokeWidth={2} />
                <Line type="monotone" dataKey="users" stroke="#52c41a" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </Card>
        </Col>
        
        <Col xs={24} lg={8}>
          <Card title="Device Usage">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={mockPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {mockPieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>

      {/* Data Table */}
      <Card title="Recent Activity" extra={<Button type="primary">Export</Button>}>
        <Table 
          columns={columns} 
          dataSource={mockTableData} 
          pagination={{ pageSize: 5 }}
          size="small"
        />
      </Card>
    </div>
  )
}

function Dashboard() {
  const [collapsed, setCollapsed] = useState(false)
  const [selectedKey, setSelectedKey] = useState('dashboard')
  const [loading, setLoading] = useState(false)
  const [apiStatus, setApiStatus] = useState(null)
  const [dashboardData, setDashboardData] = useState(null)

  const menuItems = [
    { key: 'dashboard', icon: <DashboardOutlined />, label: 'Dashboard' },
    { key: 'workshop', icon: <NodeIndexOutlined />, label: 'Workshop' },
    { key: 'interactive-objects', icon: <NodeIndexOutlined />, label: 'Interactive Objects' },
    { key: 'functional', icon: <RobotOutlined />, label: 'Functional System' },
    { key: 'healthcare', icon: <MedicineBoxOutlined />, label: 'Healthcare Ops' },
    { key: 'anomaly-detection', icon: <BellOutlined />, label: 'Anomaly Detection' },
    { key: 'ontology-builder', icon: <NodeIndexOutlined />, label: 'Ontology Builder' },
    { key: 'decision-support', icon: <BulbOutlined />, label: 'Decision Support' },
    { key: 'performance-monitor', icon: <DashboardOutlined />, label: 'Performance Monitor' },
    { key: 'data-quality', icon: <CheckCircleOutlined />, label: 'Data Quality' },
    { key: 'mock-data', icon: <DatabaseOutlined />, label: 'Mock Data Demo' },
    { key: 'activity-feed', icon: <LineChartOutlined />, label: 'Activity Feed' },
    { key: 'chat', icon: <UserOutlined />, label: 'Team Chat' },
    { key: 'connectors', icon: <DatabaseOutlined />, label: 'Connectors' },
    { key: 'analytics', icon: <BarChartOutlined />, label: 'Analytics' },
    { key: 'reports', icon: <PieChartOutlined />, label: 'Reports' },
    { key: 'data', icon: <DatabaseOutlined />, label: 'Data Sources' },
    { key: 'settings', icon: <SettingOutlined />, label: 'Settings' }
  ]

  const userMenuItems = [
    { key: 'profile', icon: <UserOutlined />, label: 'Profile' },
    { key: 'settings', icon: <SettingOutlined />, label: 'Settings' },
    { type: 'divider' },
    { key: 'logout', icon: <LogoutOutlined />, label: 'Logout', danger: true }
  ]

  // Initialize healthcare services on component mount
  useEffect(() => {
    initializeHealthcareServices()
  }, [])

  const initializeHealthcareServices = async () => {
    try {
      setLoading(true)
      
      // Check API status
      const status = await healthcareApi.getHealthStatus()
      setApiStatus(status)
      
      // Initialize services if not already initialized
      if (status.overall_status !== 'healthy') {
        await healthcareApi.initializeServices()
        message.success('Healthcare services initialized successfully')
      }
      
      // Load dashboard data
      const data = await healthcareApi.getDashboardData()
      setDashboardData(data)
      
    } catch (error) {
      console.error('Failed to initialize healthcare services:', error)
      message.error('Failed to initialize healthcare services. Using mock data.')
      setApiStatus({ overall_status: 'degraded', message: 'Using mock data' })
    } finally {
      setLoading(false)
    }
  }

  const handleDataIngestion = async () => {
    try {
      setLoading(true)
      const result = await healthcareApi.ingestData()
      message.success('Data ingestion completed successfully')
      
      // Refresh dashboard data
      const data = await healthcareApi.getDashboardData()
      setDashboardData(data)
      
    } catch (error) {
      console.error('Data ingestion failed:', error)
      message.error('Data ingestion failed')
    } finally {
      setLoading(false)
    }
  }

  const renderContent = () => {
    if (loading) {
      return (
        <div style={{ textAlign: 'center', padding: '50px' }}>
          <Spin size="large" />
          <p style={{ marginTop: '16px' }}>Loading healthcare data...</p>
        </div>
      )
    }

    switch (selectedKey) {
      case 'dashboard':
        return <DashboardContent dashboardData={dashboardData} />
      case 'workshop':
        return <PalantirWorkshop />
      case 'interactive-objects':
        return <InteractiveObjects />
      case 'functional':
        return <FunctionalDashboard />
      case 'healthcare':
        return <HealthcareDashboard dashboardData={dashboardData} />
      case 'anomaly-detection':
        return <AnomalyDetection />
      case 'ontology-builder':
        return <OntologyBuilder />
      case 'decision-support':
        return <DecisionSupport />
      case 'performance-monitor':
        return <PerformanceMonitor />
      case 'data-quality':
        return <DataQualityMonitor />
      case 'mock-data':
        return <MockDataDashboard />
      case 'activity-feed':
        return <ActivityFeed />
      case 'chat':
        return <HealthcareChat />
      case 'connectors':
        return <ConnectorManagement />
      case 'analytics':
        return <Analytics />
      case 'reports':
        return <Reports />
      case 'data':
        return <DataSources />
      default:
        return <DashboardContent dashboardData={dashboardData} />
    }
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider 
        trigger={null} 
        collapsible 
        collapsed={collapsed}
        style={{ background: '#001529' }}
      >
        <div style={{ 
          height: 32, 
          margin: 16, 
          background: 'rgba(255, 255, 255, 0.3)',
          borderRadius: 6,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontWeight: 'bold'
        }}>
          {collapsed ? 'B44' : 'Base44'}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={({ key }) => setSelectedKey(key)}
        />
      </Sider>
      
      <Layout>
        <Header style={{ 
          padding: '0 24px', 
          background: '#fff', 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
        }}>
          <Button
            type="text"
            icon={collapsed ? <MenuOutlined /> : <MenuOutlined />}
            onClick={() => setCollapsed(!collapsed)}
            style={{ fontSize: '16px', width: 64, height: 64 }}
          />
          
          <Space>
            <DataConsistencyIndicator />
            <Button 
              onClick={handleDataIngestion}
              loading={loading}
              type="primary"
              size="small"
            >
              Sync Data
            </Button>
            <Button icon={<SearchOutlined />} type="text" />
            <NotificationCenter />
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
              <Space style={{ cursor: 'pointer' }}>
                <Avatar icon={<UserOutlined />} />
                <span>Admin User</span>
              </Space>
            </Dropdown>
          </Space>
        </Header>
        
        <Content style={{ margin: '24px 16px', padding: 24, background: '#f0f2f5', minHeight: 280 }}>
          {renderContent()}
        </Content>
      </Layout>
    </Layout>
  )
}

export default Dashboard