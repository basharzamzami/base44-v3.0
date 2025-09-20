import React, { useState, useEffect, useRef } from 'react';
import {
  Card,
  Row,
  Col,
  Button,
  Input,
  Select,
  Modal,
  Form,
  Table,
  Tag,
  Space,
  Typography,
  Divider,
  Tooltip,
  Badge,
  Tree,
  Drawer,
  Tabs,
  Alert,
  Progress,
  Timeline
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  LinkOutlined,
  EyeOutlined,
  CodeOutlined,
  DatabaseOutlined,
  NodeIndexOutlined,
  BranchesOutlined,
  SearchOutlined,
  FilterOutlined,
  ExportOutlined,
  ImportOutlined,
  HistoryOutlined,
  TeamOutlined,
  LockOutlined,
  UnlockOutlined
} from '@ant-design/icons';
import { D3Graph } from './D3Graph';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { TabPane } = Tabs;

const OntologyBuilder = () => {
  const [ontology, setOntology] = useState({});
  const [selectedNode, setSelectedNode] = useState(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isDrawerVisible, setIsDrawerVisible] = useState(false);
  const [editingNode, setEditingNode] = useState(null);
  const [form] = Form.useForm();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [version, setVersion] = useState('1.0.0');
  const [collaborators, setCollaborators] = useState([]);
  const [changeHistory, setChangeHistory] = useState([]);
  const [isLocked, setIsLocked] = useState(false);
  const [realTimeUpdates, setRealTimeUpdates] = useState(true);
  const [conflictResolution, setConflictResolution] = useState(null);
  const [validationErrors, setValidationErrors] = useState([]);
  const [performanceMetrics, setPerformanceMetrics] = useState({});

  // Mock data for demonstration
  const mockOntology = {
    entities: [
      {
        id: 'patient',
        name: 'Patient',
        type: 'entity',
        description: 'Core patient entity with demographic and clinical information',
        dataType: 'object',
        attributes: [
          { name: 'patient_id', type: 'string', required: true, description: 'Unique patient identifier' },
          { name: 'first_name', type: 'string', required: true, description: 'Patient first name' },
          { name: 'last_name', type: 'string', required: true, description: 'Patient last name' },
          { name: 'date_of_birth', type: 'date', required: true, description: 'Patient date of birth' },
          { name: 'gender', type: 'enum', required: true, description: 'Patient gender', values: ['M', 'F', 'Other'] },
          { name: 'mrn', type: 'string', required: true, description: 'Medical Record Number' },
          { name: 'insurance_id', type: 'string', required: false, description: 'Insurance identifier' }
        ],
        sourceMappings: [
          { connectorId: 'epic', sourceField: 'patient.patient_id', confidence: 0.95 },
          { connectorId: 'cerner', sourceField: 'patient.id', confidence: 0.92 },
          { connectorId: 'fhir', sourceField: 'Patient.id', confidence: 0.98 }
        ],
        lineage: [
          { transform: 'patient_normalization', timestamp: '2024-01-15T10:30:00Z', user: 'Dr. Smith' },
          { transform: 'mrn_validation', timestamp: '2024-01-15T10:31:00Z', user: 'Dr. Smith' }
        ],
        version: '1.2.0',
        createdBy: 'Dr. Smith',
        lastModified: '2024-01-15T10:31:00Z',
        status: 'active'
      },
      {
        id: 'encounter',
        name: 'Encounter',
        type: 'entity',
        description: 'Healthcare encounter or visit record',
        dataType: 'object',
        attributes: [
          { name: 'encounter_id', type: 'string', required: true, description: 'Unique encounter identifier' },
          { name: 'patient_id', type: 'string', required: true, description: 'Reference to patient' },
          { name: 'encounter_type', type: 'enum', required: true, description: 'Type of encounter', values: ['inpatient', 'outpatient', 'emergency', 'urgent'] },
          { name: 'admission_date', type: 'datetime', required: true, description: 'Admission date and time' },
          { name: 'discharge_date', type: 'datetime', required: false, description: 'Discharge date and time' },
          { name: 'primary_diagnosis', type: 'string', required: false, description: 'Primary diagnosis code' },
          { name: 'attending_physician', type: 'string', required: false, description: 'Attending physician ID' }
        ],
        sourceMappings: [
          { connectorId: 'epic', sourceField: 'encounter.encounter_id', confidence: 0.94 },
          { connectorId: 'cerner', sourceField: 'visit.id', confidence: 0.89 },
          { connectorId: 'fhir', sourceField: 'Encounter.id', confidence: 0.96 }
        ],
        lineage: [
          { transform: 'encounter_normalization', timestamp: '2024-01-15T10:32:00Z', user: 'Dr. Smith' },
          { transform: 'diagnosis_mapping', timestamp: '2024-01-15T10:33:00Z', user: 'Dr. Smith' }
        ],
        version: '1.1.0',
        createdBy: 'Dr. Smith',
        lastModified: '2024-01-15T10:33:00Z',
        status: 'active'
      },
      {
        id: 'claim',
        name: 'Claim',
        type: 'entity',
        description: 'Healthcare billing claim record',
        dataType: 'object',
        attributes: [
          { name: 'claim_id', type: 'string', required: true, description: 'Unique claim identifier' },
          { name: 'patient_id', type: 'string', required: true, description: 'Reference to patient' },
          { name: 'encounter_id', type: 'string', required: true, description: 'Reference to encounter' },
          { name: 'claim_amount', type: 'decimal', required: true, description: 'Total claim amount' },
          { name: 'payer', type: 'string', required: true, description: 'Insurance payer' },
          { name: 'status', type: 'enum', required: true, description: 'Claim status', values: ['submitted', 'approved', 'denied', 'pending'] },
          { name: 'submission_date', type: 'date', required: true, description: 'Date claim was submitted' }
        ],
        sourceMappings: [
          { connectorId: 'epic', sourceField: 'billing.claim_id', confidence: 0.91 },
          { connectorId: 'cerner', sourceField: 'claim.id', confidence: 0.87 },
          { connectorId: 'fhir', sourceField: 'Claim.id', confidence: 0.93 }
        ],
        lineage: [
          { transform: 'claim_normalization', timestamp: '2024-01-15T10:34:00Z', user: 'Dr. Smith' },
          { transform: 'payer_mapping', timestamp: '2024-01-15T10:35:00Z', user: 'Dr. Smith' }
        ],
        version: '1.0.0',
        createdBy: 'Dr. Smith',
        lastModified: '2024-01-15T10:35:00Z',
        status: 'active'
      }
    ],
    relationships: [
      {
        id: 'patient_encounter',
        from: 'patient',
        to: 'encounter',
        type: 'one_to_many',
        description: 'A patient can have multiple encounters',
        cardinality: '1:N',
        constraints: ['patient_id must exist in patient table']
      },
      {
        id: 'encounter_claim',
        from: 'encounter',
        to: 'claim',
        type: 'one_to_many',
        description: 'An encounter can have multiple claims',
        cardinality: '1:N',
        constraints: ['encounter_id must exist in encounter table']
      },
      {
        id: 'patient_claim',
        from: 'patient',
        to: 'claim',
        type: 'one_to_many',
        description: 'A patient can have multiple claims',
        cardinality: '1:N',
        constraints: ['patient_id must exist in patient table']
      }
    ],
    transforms: [
      {
        id: 'patient_normalization',
        name: 'Patient Data Normalization',
        description: 'Normalizes patient data from various sources',
        inputs: ['epic_patient', 'cerner_patient', 'fhir_patient'],
        outputs: ['patient'],
        logic: `
          // Normalize patient data
          const normalized = {
            patient_id: source.patient_id || source.id,
            first_name: source.first_name || source.given_name,
            last_name: source.last_name || source.family_name,
            date_of_birth: parseDate(source.date_of_birth),
            gender: normalizeGender(source.gender),
            mrn: source.mrn || source.identifier?.find(id => id.type === 'MRN')?.value,
            insurance_id: source.insurance_id || source.identifier?.find(id => id.type === 'insurance')?.value
          };
          return normalized;
        `,
        version: '1.0.0',
        createdBy: 'Dr. Smith',
        lastModified: '2024-01-15T10:30:00Z'
      }
    ]
  };

  useEffect(() => {
    setOntology(mockOntology);
    setChangeHistory([
      { id: 1, action: 'Created', entity: 'Patient', user: 'Dr. Smith', timestamp: '2024-01-15T10:30:00Z' },
      { id: 2, action: 'Updated', entity: 'Patient', user: 'Dr. Smith', timestamp: '2024-01-15T10:31:00Z' },
      { id: 3, action: 'Created', entity: 'Encounter', user: 'Dr. Smith', timestamp: '2024-01-15T10:32:00Z' },
      { id: 4, action: 'Created', entity: 'Claim', user: 'Dr. Smith', timestamp: '2024-01-15T10:34:00Z' }
    ]);
    setCollaborators([
      { id: 1, name: 'Dr. Smith', role: 'Data Architect', status: 'online', avatar: 'DS' },
      { id: 2, name: 'Jane Doe', role: 'Clinical SME', status: 'away', avatar: 'JD' },
      { id: 3, name: 'Mike Chen', role: 'Data Engineer', status: 'online', avatar: 'MC' }
    ]);
  }, []);

  const handleCreateNode = () => {
    setEditingNode(null);
    form.resetFields();
    setIsModalVisible(true);
  };

  const handleEditNode = (node) => {
    setEditingNode(node);
    form.setFieldsValue(node);
    setIsModalVisible(true);
  };

  const handleDeleteNode = (nodeId) => {
    Modal.confirm({
      title: 'Delete Entity',
      content: 'Are you sure you want to delete this entity? This action cannot be undone.',
      onOk: () => {
        setOntology(prev => ({
          ...prev,
          entities: prev.entities.filter(e => e.id !== nodeId)
        }));
      }
    });
  };

  const handleSaveNode = (values) => {
    if (editingNode) {
      // Update existing node
      setOntology(prev => ({
        ...prev,
        entities: prev.entities.map(e => 
          e.id === editingNode.id ? { ...e, ...values, lastModified: new Date().toISOString() } : e
        )
      }));
    } else {
      // Create new node
      const newNode = {
        id: values.name.toLowerCase().replace(/\s+/g, '_'),
        ...values,
        version: '1.0.0',
        createdBy: 'Current User',
        lastModified: new Date().toISOString(),
        status: 'active',
        sourceMappings: [],
        lineage: []
      };
      setOntology(prev => ({
        ...prev,
        entities: [...prev.entities, newNode]
      }));
    }
    setIsModalVisible(false);
  };

  const filteredEntities = ontology.entities?.filter(entity => {
    const matchesSearch = entity.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         entity.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterType === 'all' || entity.type === filterType;
    return matchesSearch && matchesFilter;
  }) || [];

  const entityColumns = [
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      render: (text, record) => (
        <Space>
          <Text strong>{text}</Text>
          <Tag color="blue">{record.type}</Tag>
          {record.status === 'active' ? <Badge status="success" /> : <Badge status="error" />}
        </Space>
      )
    },
    {
      title: 'Description',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true
    },
    {
      title: 'Version',
      dataIndex: 'version',
      key: 'version',
      width: 100
    },
    {
      title: 'Source Mappings',
      dataIndex: 'sourceMappings',
      key: 'sourceMappings',
      width: 150,
      render: (mappings) => (
        <Space>
          {mappings?.length || 0} mappings
          <Tooltip title="View source mappings">
            <Button type="text" size="small" icon={<LinkOutlined />} />
          </Tooltip>
        </Space>
      )
    },
    {
      title: 'Last Modified',
      dataIndex: 'lastModified',
      key: 'lastModified',
      width: 150,
      render: (text) => new Date(text).toLocaleDateString()
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 120,
      render: (_, record) => (
        <Space>
          <Tooltip title="Edit">
            <Button type="text" size="small" icon={<EditOutlined />} onClick={() => handleEditNode(record)} />
          </Tooltip>
          <Tooltip title="View Details">
            <Button type="text" size="small" icon={<EyeOutlined />} onClick={() => setSelectedNode(record)} />
          </Tooltip>
          <Tooltip title="Delete">
            <Button type="text" size="small" icon={<DeleteOutlined />} danger onClick={() => handleDeleteNode(record.id)} />
          </Tooltip>
        </Space>
      )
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
                    Healthcare Ontology Builder
                  </Title>
                  <Tag color="blue">v{version}</Tag>
                  {isLocked ? <LockOutlined style={{ color: '#ff4d4f' }} /> : <UnlockOutlined style={{ color: '#52c41a' }} />}
                </Space>
              </Col>
              <Col>
                <Space>
                  <Button 
                    icon={<TeamOutlined />} 
                    onClick={() => setIsDrawerVisible(true)}
                  >
                    Collaborators ({collaborators.length})
                  </Button>
                  <Button icon={<HistoryOutlined />}>
                    History
                  </Button>
                  <Button icon={<ExportOutlined />}>
                    Export
                  </Button>
                  <Button type="primary" icon={<PlusOutlined />} onClick={handleCreateNode}>
                    Add Entity
                  </Button>
                </Space>
              </Col>
            </Row>
          </Card>
        </Col>

        {/* Search and Filters */}
        <Col span={24}>
          <Card>
            <Row gutter={16}>
              <Col span={12}>
                <Input
                  placeholder="Search entities..."
                  prefix={<SearchOutlined />}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </Col>
              <Col span={6}>
                <Select
                  value={filterType}
                  onChange={setFilterType}
                  style={{ width: '100%' }}
                >
                  <Option value="all">All Types</Option>
                  <Option value="entity">Entities</Option>
                  <Option value="attribute">Attributes</Option>
                  <Option value="relationship">Relationships</Option>
                </Select>
              </Col>
              <Col span={6}>
                <Space>
                  <Button icon={<FilterOutlined />}>
                    Filters
                  </Button>
                  <Button icon={<ImportOutlined />}>
                    Import
                  </Button>
                </Space>
              </Col>
            </Row>
          </Card>
        </Col>

        {/* Main Content */}
        <Col span={16}>
          <Card title="Ontology Graph" extra={<Button icon={<CodeOutlined />}>View Code</Button>}>
            <div style={{ height: '600px', border: '1px solid #f0f0f0', borderRadius: '6px' }}>
              <D3Graph 
                data={ontology}
                onNodeClick={setSelectedNode}
                selectedNode={selectedNode}
              />
            </div>
          </Card>
        </Col>

        <Col span={8}>
          <Card title="Entity List">
            <Table
              columns={entityColumns}
              dataSource={filteredEntities}
              rowKey="id"
              pagination={false}
              size="small"
              scroll={{ y: 400 }}
            />
          </Card>
        </Col>

        {/* Entity Details */}
        {selectedNode && (
          <Col span={24}>
            <Card title={`Entity Details: ${selectedNode.name}`}>
              <Tabs defaultActiveKey="attributes">
                <TabPane tab="Attributes" key="attributes">
                  <Table
                    dataSource={selectedNode.attributes || []}
                    columns={[
                      { title: 'Name', dataIndex: 'name', key: 'name' },
                      { title: 'Type', dataIndex: 'type', key: 'type' },
                      { title: 'Required', dataIndex: 'required', key: 'required', render: (req) => req ? <Tag color="red">Required</Tag> : <Tag>Optional</Tag> },
                      { title: 'Description', dataIndex: 'description', key: 'description' }
                    ]}
                    pagination={false}
                    size="small"
                  />
                </TabPane>
                <TabPane tab="Source Mappings" key="mappings">
                  <Table
                    dataSource={selectedNode.sourceMappings || []}
                    columns={[
                      { title: 'Connector', dataIndex: 'connectorId', key: 'connectorId' },
                      { title: 'Source Field', dataIndex: 'sourceField', key: 'sourceField' },
                      { title: 'Confidence', dataIndex: 'confidence', key: 'confidence', render: (conf) => `${(conf * 100).toFixed(1)}%` }
                    ]}
                    pagination={false}
                    size="small"
                  />
                </TabPane>
                <TabPane tab="Lineage" key="lineage">
                  <Timeline
                    items={selectedNode.lineage?.map(item => ({
                      children: (
                        <div>
                          <Text strong>{item.transform}</Text>
                          <br />
                          <Text type="secondary">{item.user} - {new Date(item.timestamp).toLocaleString()}</Text>
                        </div>
                      )
                    })) || []}
                  />
                </TabPane>
              </Tabs>
            </Card>
          </Col>
        )}
      </Row>

      {/* Create/Edit Entity Modal */}
      <Modal
        title={editingNode ? 'Edit Entity' : 'Create Entity'}
        visible={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        onOk={() => form.submit()}
        width={800}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSaveNode}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="name"
                label="Entity Name"
                rules={[{ required: true, message: 'Please enter entity name' }]}
              >
                <Input placeholder="e.g., Patient, Encounter, Claim" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="type"
                label="Entity Type"
                rules={[{ required: true, message: 'Please select entity type' }]}
              >
                <Select placeholder="Select type">
                  <Option value="entity">Entity</Option>
                  <Option value="attribute">Attribute</Option>
                  <Option value="relationship">Relationship</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="description"
            label="Description"
            rules={[{ required: true, message: 'Please enter description' }]}
          >
            <Input.TextArea rows={3} placeholder="Describe the entity and its purpose" />
          </Form.Item>
          <Form.Item
            name="dataType"
            label="Data Type"
            rules={[{ required: true, message: 'Please select data type' }]}
          >
            <Select placeholder="Select data type">
              <Option value="object">Object</Option>
              <Option value="string">String</Option>
              <Option value="number">Number</Option>
              <Option value="boolean">Boolean</Option>
              <Option value="date">Date</Option>
              <Option value="datetime">DateTime</Option>
              <Option value="enum">Enum</Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>

      {/* Collaborators Drawer */}
      <Drawer
        title="Collaborators"
        visible={isDrawerVisible}
        onClose={() => setIsDrawerVisible(false)}
        width={400}
      >
        <div>
          {collaborators.map(collaborator => (
            <Card key={collaborator.id} size="small" style={{ marginBottom: '8px' }}>
              <Space>
                <Badge status={collaborator.status === 'online' ? 'success' : 'default'} />
                <Avatar>{collaborator.avatar}</Avatar>
                <div>
                  <Text strong>{collaborator.name}</Text>
                  <br />
                  <Text type="secondary">{collaborator.role}</Text>
                </div>
              </Space>
            </Card>
          ))}
        </div>
      </Drawer>
    </div>
  );
};

export default OntologyBuilder;
