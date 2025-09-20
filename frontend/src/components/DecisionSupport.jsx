import React, { useState, useEffect } from 'react';
import {
  Card,
  Row,
  Col,
  Button,
  Input,
  Select,
  Table,
  Tag,
  Space,
  Typography,
  Progress,
  Alert,
  Timeline,
  Modal,
  Form,
  Tabs,
  Badge,
  Tooltip,
  Statistic,
  Divider
} from 'antd';
import {
  BulbOutlined,
  ThunderboltOutlined,
  WarningOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  UserOutlined,
  SettingOutlined,
  PlayCircleOutlined,
  PauseCircleOutlined,
  ReloadOutlined,
  ExportOutlined,
  HistoryOutlined
} from '@ant-design/icons';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { TabPane } = Tabs;

const DecisionSupport = () => {
  const [currentContext, setCurrentContext] = useState({});
  const [decisionAnalysis, setDecisionAnalysis] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [decisionHistory, setDecisionHistory] = useState([]);
  const [selectedScenario, setSelectedScenario] = useState(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [form] = Form.useForm();
  const [mlModels, setMlModels] = useState([]);
  const [modelPerformance, setModelPerformance] = useState({});
  const [confidenceThresholds, setConfidenceThresholds] = useState({});
  const [outcomeTracking, setOutcomeTracking] = useState([]);
  const [learningMode, setLearningMode] = useState(false);

  // Mock decision scenarios
  const mockScenarios = [
    {
      id: 'sepsis_risk',
      name: 'Sepsis Risk Assessment',
      description: 'Evaluate patient sepsis risk based on vital signs and lab results',
      context: {
        patient_id: 'P001',
        heart_rate: 145,
        temperature: 101.2,
        blood_pressure: '95/60',
        respiratory_rate: 28,
        oxygen_saturation: 88,
        white_blood_cells: 18000,
        lactate: 4.2,
        last_antibiotic: '2024-01-15T08:00:00Z'
      },
      urgency: 'critical',
      category: 'clinical_safety'
    },
    {
      id: 'bed_management',
      name: 'Bed Management Crisis',
      description: 'Optimize bed allocation during high occupancy period',
      context: {
        total_beds: 200,
        occupied_beds: 195,
        available_beds: 5,
        ed_patients_waiting: 12,
        expected_discharges: 8,
        incoming_transfers: 3,
        or_schedule: 15
      },
      urgency: 'high',
      category: 'operational'
    },
    {
      id: 'denial_appeal',
      name: 'Claims Denial Appeal',
      description: 'Prioritize and prepare appeals for denied claims',
      context: {
        total_denials: 45,
        denial_amount: 125000,
        top_denial_reasons: ['medical_necessity', 'coding_error', 'prior_authorization'],
        appeal_success_rate: 0.68,
        average_appeal_time: 14,
        high_value_claims: 8
      },
      urgency: 'medium',
      category: 'financial'
    },
    {
      id: 'supply_shortage',
      name: 'Critical Supply Shortage',
      description: 'Manage surgical glove shortage with 2.1 days remaining',
      context: {
        sku: 'GLOVES_SURGICAL_MED',
        current_inventory: 150,
        daily_usage: 75,
        reorder_point: 300,
        lead_time_days: 14,
        emergency_supplier_available: true,
        cost_per_unit: 2.50
      },
      urgency: 'high',
      category: 'supply_chain'
    }
  ];

  useEffect(() => {
    // Load decision history
    setDecisionHistory([
      {
        id: 1,
        scenario: 'Sepsis Risk Assessment',
        timestamp: '2024-01-15T14:30:00Z',
        decision: 'Immediate intervention required',
        confidence: 0.92,
        outcome: 'Patient stabilized',
        user: 'Dr. Martinez'
      },
      {
        id: 2,
        scenario: 'Bed Management Crisis',
        timestamp: '2024-01-15T13:45:00Z',
        decision: 'Activate surge protocol',
        confidence: 0.85,
        outcome: 'Bed availability increased by 15%',
        user: 'Tom Wilson'
      },
      {
        id: 3,
        scenario: 'Claims Denial Appeal',
        timestamp: '2024-01-15T12:20:00Z',
        decision: 'Prioritize high-value claims',
        confidence: 0.78,
        outcome: 'Appeals submitted for $45K',
        user: 'Jennifer Lee'
      }
    ]);
  }, []);

  const handleAnalyzeScenario = (scenario) => {
    setSelectedScenario(scenario);
    setCurrentContext(scenario.context);
    setIsAnalyzing(true);
    
    // Simulate analysis delay
    setTimeout(() => {
      const analysis = generateDecisionAnalysis(scenario);
      setDecisionAnalysis(analysis);
      setIsAnalyzing(false);
    }, 2000);
  };

  const generateDecisionAnalysis = (scenario) => {
    const analyses = {
      sepsis_risk: {
        decisions: [
          {
            id: 'immediate_intervention',
            title: 'Immediate Sepsis Intervention',
            description: 'Patient shows clear signs of sepsis requiring immediate treatment',
            confidence: 0.92,
            urgency: 'critical',
            actions: [
              'Administer broad-spectrum antibiotics within 1 hour',
              'Obtain blood cultures before antibiotics',
              'Start IV fluids and vasopressors if needed',
              'Notify ICU team for potential transfer'
            ],
            expectedOutcome: 'Patient stabilization within 4-6 hours',
            riskFactors: ['High lactate', 'Low blood pressure', 'Tachycardia', 'Fever'],
            successProbability: 0.85
          },
          {
            id: 'monitor_closely',
            title: 'Close Monitoring Protocol',
            description: 'Continue monitoring with increased frequency',
            confidence: 0.65,
            urgency: 'high',
            actions: [
              'Vital signs every 15 minutes',
              'Repeat labs in 2 hours',
              'Consider antibiotic therapy',
              'Notify attending physician'
            ],
            expectedOutcome: 'Early detection of deterioration',
            riskFactors: ['Elevated WBC', 'Fever', 'Tachycardia'],
            successProbability: 0.70
          }
        ],
        recommendations: [
          {
            priority: 1,
            action: 'Immediate Sepsis Intervention',
            rationale: 'Patient meets 3+ SIRS criteria with organ dysfunction',
            impact: 'High - Life-saving intervention',
            effort: 'Medium - Requires immediate team coordination'
          },
          {
            priority: 2,
            action: 'Document Sepsis Protocol',
            rationale: 'Ensure proper documentation for quality metrics',
            impact: 'Medium - Compliance and quality',
            effort: 'Low - Standard documentation'
          }
        ],
        riskAssessment: {
          overallRisk: 'Critical',
          riskScore: 8.5,
          factors: [
            { factor: 'Lactate Level', score: 9, weight: 0.3 },
            { factor: 'Blood Pressure', score: 8, weight: 0.25 },
            { factor: 'Heart Rate', score: 7, weight: 0.2 },
            { factor: 'Temperature', score: 6, weight: 0.15 },
            { factor: 'WBC Count', score: 7, weight: 0.1 }
          ]
        }
      },
      bed_management: {
        decisions: [
          {
            id: 'surge_protocol',
            title: 'Activate Surge Protocol',
            description: 'Implement emergency bed management procedures',
            confidence: 0.88,
            urgency: 'high',
            actions: [
              'Open 15 additional beds in overflow areas',
              'Activate discharge coordination team',
              'Implement early discharge protocols',
              'Notify OR to delay non-urgent cases'
            ],
            expectedOutcome: 'Bed availability increased by 20% within 4 hours',
            riskFactors: ['High occupancy', 'ED boarding', 'Limited staff'],
            successProbability: 0.80
          }
        ],
        recommendations: [
          {
            priority: 1,
            action: 'Activate Surge Protocol',
            rationale: 'Current occupancy exceeds safe thresholds',
            impact: 'High - Prevents patient safety issues',
            effort: 'High - Requires multiple department coordination'
          }
        ],
        riskAssessment: {
          overallRisk: 'High',
          riskScore: 7.2,
          factors: [
            { factor: 'Occupancy Rate', score: 9, weight: 0.4 },
            { factor: 'ED Boarding', score: 8, weight: 0.3 },
            { factor: 'Staff Availability', score: 6, weight: 0.2 },
            { factor: 'Discharge Rate', score: 5, weight: 0.1 }
          ]
        }
      }
    };

    return analyses[scenario.id] || analyses.sepsis_risk;
  };

  const getUrgencyColor = (urgency) => {
    const colors = {
      critical: 'red',
      high: 'orange',
      medium: 'blue',
      low: 'green'
    };
    return colors[urgency] || 'default';
  };

  const getConfidenceColor = (confidence) => {
    if (confidence >= 0.8) return 'green';
    if (confidence >= 0.6) return 'orange';
    return 'red';
  };

  const decisionColumns = [
    {
      title: 'Decision',
      dataIndex: 'title',
      key: 'title',
      render: (text, record) => (
        <div>
          <Text strong>{text}</Text>
          <br />
          <Text type="secondary">{record.description}</Text>
        </div>
      )
    },
    {
      title: 'Confidence',
      dataIndex: 'confidence',
      key: 'confidence',
      width: 120,
      render: (confidence) => (
        <Space>
          <Progress
            type="circle"
            size={40}
            percent={confidence * 100}
            strokeColor={getConfidenceColor(confidence)}
          />
          <Text>{Math.round(confidence * 100)}%</Text>
        </Space>
      )
    },
    {
      title: 'Urgency',
      dataIndex: 'urgency',
      key: 'urgency',
      width: 100,
      render: (urgency) => (
        <Tag color={getUrgencyColor(urgency)}>
          {urgency.toUpperCase()}
        </Tag>
      )
    },
    {
      title: 'Success Probability',
      dataIndex: 'successProbability',
      key: 'successProbability',
      width: 120,
      render: (prob) => `${Math.round(prob * 100)}%`
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 100,
      render: (_, record) => (
        <Button type="primary" size="small">
          Execute
        </Button>
      )
    }
  ];

  const recommendationColumns = [
    {
      title: 'Priority',
      dataIndex: 'priority',
      key: 'priority',
      width: 80,
      render: (priority) => <Badge count={priority} color="blue" />
    },
    {
      title: 'Action',
      dataIndex: 'action',
      key: 'action',
      render: (text) => <Text strong>{text}</Text>
    },
    {
      title: 'Rationale',
      dataIndex: 'rationale',
      key: 'rationale',
      ellipsis: true
    },
    {
      title: 'Impact',
      dataIndex: 'impact',
      key: 'impact',
      width: 120,
      render: (impact) => <Tag color="blue">{impact}</Tag>
    },
    {
      title: 'Effort',
      dataIndex: 'effort',
      key: 'effort',
      width: 120,
      render: (effort) => <Tag color="orange">{effort}</Tag>
    }
  ];

  return (
    <div style={{ padding: '24px' }}>
      <Row gutter={[16, 16]}>
        {/* Header */}
        <Col span={24}>
          <Card>
            <Row justify="space-between" align="middle">
              <Col>
                <Space>
                  <Title level={3} style={{ margin: 0 }}>
                    Decision Support Engine
                  </Title>
                  <Tag color="blue">AI-Powered</Tag>
                  {isAnalyzing && <Badge status="processing" text="Analyzing..." />}
                </Space>
              </Col>
              <Col>
                <Space>
                  <Button icon={<HistoryOutlined />}>
                    History
                  </Button>
                  <Button icon={<ExportOutlined />}>
                    Export
                  </Button>
                  <Button icon={<SettingOutlined />}>
                    Settings
                  </Button>
                </Space>
              </Col>
            </Row>
          </Card>
        </Col>

        {/* Scenario Selection */}
        <Col span={24}>
          <Card title="Select Scenario">
            <Row gutter={16}>
              {mockScenarios.map(scenario => (
                <Col span={6} key={scenario.id}>
                  <Card
                    size="small"
                    hoverable
                    style={{ 
                      border: selectedScenario?.id === scenario.id ? '2px solid #1890ff' : '1px solid #f0f0f0',
                      cursor: 'pointer'
                    }}
                    onClick={() => handleAnalyzeScenario(scenario)}
                  >
                    <Space direction="vertical" style={{ width: '100%' }}>
                      <Text strong>{scenario.name}</Text>
                      <Text type="secondary" style={{ fontSize: '12px' }}>
                        {scenario.description}
                      </Text>
                      <Space>
                        <Tag color={getUrgencyColor(scenario.urgency)}>
                          {scenario.urgency.toUpperCase()}
                        </Tag>
                        <Tag color="blue">{scenario.category}</Tag>
                      </Space>
                    </Space>
                  </Card>
                </Col>
              ))}
            </Row>
          </Card>
        </Col>

        {/* Analysis Results */}
        {decisionAnalysis && (
          <>
            <Col span={24}>
              <Card title="Decision Analysis">
                <Tabs defaultActiveKey="decisions">
                  <TabPane tab="Decisions" key="decisions">
                    <Table
                      columns={decisionColumns}
                      dataSource={decisionAnalysis.decisions}
                      rowKey="id"
                      pagination={false}
                    />
                  </TabPane>
                  <TabPane tab="Recommendations" key="recommendations">
                    <Table
                      columns={recommendationColumns}
                      dataSource={decisionAnalysis.recommendations}
                      rowKey="priority"
                      pagination={false}
                    />
                  </TabPane>
                  <TabPane tab="Risk Assessment" key="risk">
                    <Row gutter={16}>
                      <Col span={12}>
                        <Card size="small">
                          <Statistic
                            title="Overall Risk Score"
                            value={decisionAnalysis.riskAssessment.riskScore}
                            precision={1}
                            valueStyle={{ 
                              color: decisionAnalysis.riskAssessment.overallRisk === 'Critical' ? '#ff4d4f' : 
                                     decisionAnalysis.riskAssessment.overallRisk === 'High' ? '#faad14' : '#52c41a'
                            }}
                          />
                          <Tag color={getUrgencyColor(decisionAnalysis.riskAssessment.overallRisk.toLowerCase())}>
                            {decisionAnalysis.riskAssessment.overallRisk}
                          </Tag>
                        </Card>
                      </Col>
                      <Col span={12}>
                        <Card size="small" title="Risk Factors">
                          {decisionAnalysis.riskAssessment.factors.map((factor, index) => (
                            <div key={index} style={{ marginBottom: '8px' }}>
                              <Row justify="space-between">
                                <Col>
                                  <Text>{factor.factor}</Text>
                                </Col>
                                <Col>
                                  <Text strong>{factor.score}/10</Text>
                                </Col>
                              </Row>
                              <Progress
                                percent={factor.score * 10}
                                size="small"
                                strokeColor={factor.score >= 8 ? '#ff4d4f' : factor.score >= 6 ? '#faad14' : '#52c41a'}
                              />
                            </div>
                          ))}
                        </Card>
                      </Col>
                    </Row>
                  </TabPane>
                </Tabs>
              </Card>
            </Col>

            {/* Context Information */}
            <Col span={24}>
              <Card title="Current Context">
                <Row gutter={16}>
                  {Object.entries(currentContext).map(([key, value]) => (
                    <Col span={6} key={key}>
                      <Card size="small">
                        <Text type="secondary">{key.replace(/_/g, ' ').toUpperCase()}</Text>
                        <br />
                        <Text strong>{value}</Text>
                      </Card>
                    </Col>
                  ))}
                </Row>
              </Card>
            </Col>
          </>
        )}

        {/* Decision History */}
        <Col span={24}>
          <Card title="Decision History">
            <Table
              dataSource={decisionHistory}
              columns={[
                { title: 'Scenario', dataIndex: 'scenario', key: 'scenario' },
                { title: 'Decision', dataIndex: 'decision', key: 'decision' },
                { title: 'Confidence', dataIndex: 'confidence', key: 'confidence', render: (conf) => `${Math.round(conf * 100)}%` },
                { title: 'Outcome', dataIndex: 'outcome', key: 'outcome' },
                { title: 'User', dataIndex: 'user', key: 'user' },
                { title: 'Timestamp', dataIndex: 'timestamp', key: 'timestamp', render: (text) => new Date(text).toLocaleString() }
              ]}
              rowKey="id"
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default DecisionSupport;
