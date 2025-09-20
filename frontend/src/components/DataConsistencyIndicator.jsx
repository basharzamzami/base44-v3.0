import React, { useState, useEffect } from 'react'
import { Card, Alert, Button, Space, Tag, Progress } from 'antd'
import { CheckCircleOutlined, ExclamationCircleOutlined, ReloadOutlined } from '@ant-design/icons'
import { runDataConsistencyTest } from '../utils/dataConsistencyTest'

function DataConsistencyIndicator() {
  const [testResults, setTestResults] = useState(null)
  const [isRunning, setIsRunning] = useState(false)

  const runTest = async () => {
    setIsRunning(true)
    // Simulate async test
    setTimeout(() => {
      const results = runDataConsistencyTest()
      setTestResults(results)
      setIsRunning(false)
    }, 1000)
  }

  useEffect(() => {
    runTest()
  }, [])

  if (!testResults) {
    return (
      <Card size="small" title="Data Consistency" loading>
        Running consistency tests...
      </Card>
    )
  }

  const successRate = (testResults.passed / (testResults.passed + testResults.failed)) * 100

  return (
    <Card 
      size="small" 
      title="Data Consistency" 
      extra={
        <Button 
          icon={<ReloadOutlined />} 
          size="small" 
          loading={isRunning}
          onClick={runTest}
        >
          Refresh
        </Button>
      }
    >
      <div style={{ marginBottom: 12 }}>
        <Progress 
          percent={successRate} 
          size="small" 
          status={successRate === 100 ? 'success' : 'active'}
        />
        <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>
          {testResults.passed} passed, {testResults.failed} failed
        </div>
      </div>

      {testResults.failed > 0 && (
        <Alert
          message={`${testResults.failed} consistency issues found`}
          type="warning"
          size="small"
          showIcon
          style={{ marginBottom: 8 }}
        />
      )}

      {testResults.tests.slice(0, 3).map((test, index) => (
        <div key={index} style={{ fontSize: 11, marginBottom: 4 }}>
          <Tag 
            color={test.status === 'PASS' ? 'green' : 'red'} 
            icon={test.status === 'PASS' ? <CheckCircleOutlined /> : <ExclamationCircleOutlined />}
            size="small"
          >
            {test.status}
          </Tag>
          <span style={{ marginLeft: 4 }}>{test.test}</span>
        </div>
      ))}

      {testResults.tests.length > 3 && (
        <div style={{ fontSize: 11, color: '#666' }}>
          +{testResults.tests.length - 3} more tests
        </div>
      )}
    </Card>
  )
}

export default DataConsistencyIndicator
