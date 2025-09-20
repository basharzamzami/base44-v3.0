import React from 'react'
import { Card, Row, Col, Statistic, Table, Progress, Tag } from 'antd'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, AreaChart, Area } from 'recharts'
import { mockData } from '../services/mockData'

// Use consistent mock data
const analyticsData = mockData.dailyMetrics.map(day => ({
  name: day.name,
  revenue: day.revenue,
  users: day.users,
  sessions: day.sessions,
  bounce: day.bounce
}))

const topPagesData = [
  { key: '1', page: '/dashboard', views: 12543, unique: 8943, bounce: '32%' },
  { key: '2', page: '/analytics', views: 9876, unique: 6543, bounce: '28%' },
  { key: '3', page: '/reports', views: 7654, unique: 5432, bounce: '45%' },
  { key: '4', page: '/settings', views: 5432, unique: 4321, bounce: '38%' }
]

const columns = [
  { title: 'Page', dataIndex: 'page', key: 'page' },
  { title: 'Views', dataIndex: 'views', key: 'views' },
  { title: 'Unique Visitors', dataIndex: 'unique', key: 'unique' },
  { 
    title: 'Bounce Rate', 
    dataIndex: 'bounce', 
    key: 'bounce',
    render: (bounce) => <Tag color={parseInt(bounce) < 40 ? 'green' : 'orange'}>{bounce}</Tag>
  }
]

function Analytics() {
  return (
    <div>
      <h1 style={{ marginBottom: 24 }}>Analytics</h1>
      
      {/* Key Metrics */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Total Page Views"
              value={112,893}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Unique Visitors"
              value={45,231}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Avg. Session Duration"
              value="4m 32s"
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Bounce Rate"
              value={38.5}
              suffix="%"
              valueStyle={{ color: '#f5222d' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Charts */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} lg={12}>
          <Card title="Traffic Overview">
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={analyticsData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Area type="monotone" dataKey="users" stackId="1" stroke="#8884d8" fill="#8884d8" />
                <Area type="monotone" dataKey="sessions" stackId="1" stroke="#82ca9d" fill="#82ca9d" />
              </AreaChart>
            </ResponsiveContainer>
          </Card>
        </Col>
        
        <Col xs={24} lg={12}>
          <Card title="Revenue vs Bounce Rate">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analyticsData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis yAxisId="left" />
                <YAxis yAxisId="right" orientation="right" />
                <Tooltip />
                <Bar yAxisId="left" dataKey="revenue" fill="#1890ff" />
                <Line yAxisId="right" type="monotone" dataKey="bounce" stroke="#f5222d" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>

      {/* Top Pages Table */}
      <Card title="Top Pages">
        <Table 
          columns={columns} 
          dataSource={topPagesData} 
          pagination={false}
        />
      </Card>
    </div>
  )
}

export default Analytics
