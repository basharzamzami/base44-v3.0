import React, { useState, useEffect, useRef } from 'react';
import {
  Card,
  Input,
  Button,
  List,
  Avatar,
  Typography,
  Space,
  Tag,
  Divider,
  Tooltip,
  Badge,
  Modal,
  Form,
  Select,
  message
} from 'antd';
import {
  SendOutlined,
  UserOutlined,
  RobotOutlined,
  MedicineBoxOutlined,
  DollarOutlined,
  DatabaseOutlined,
  SecurityScanOutlined,
  SettingOutlined,
  BellOutlined,
  TeamOutlined,
  MessageOutlined,
  PhoneOutlined,
  VideoCameraOutlined
} from '@ant-design/icons';
import { mockAnomalyDataGenerator } from '../services/mockAnomalyData';

const { TextArea } = Input;
const { Text, Title } = Typography;
const { Option } = Select;

const HealthcareChat = () => {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [selectedChannel, setSelectedChannel] = useState('general');
  const [isTyping, setIsTyping] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [form] = Form.useForm();
  const messagesEndRef = useRef(null);

  const channels = [
    { key: 'general', name: 'General', icon: <TeamOutlined />, color: '#1890ff' },
    { key: 'clinical', name: 'Clinical Team', icon: <MedicineBoxOutlined />, color: '#ff4d4f' },
    { key: 'financial', name: 'RCM Team', icon: <DollarOutlined />, color: '#52c41a' },
    { key: 'operations', name: 'Operations', icon: <DatabaseOutlined />, color: '#faad14' },
    { key: 'security', name: 'Security', icon: <SecurityScanOutlined />, color: '#722ed1' },
    { key: 'it', name: 'IT Support', icon: <SettingOutlined />, color: '#8c8c8c' }
  ];

  useEffect(() => {
    loadInitialMessages();
    loadOnlineUsers();
    startMockMessageGeneration();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadInitialMessages = () => {
    const mockData = mockAnomalyDataGenerator.getAllMockData();
    const chatMessages = mockData.messages.map((msg, index) => ({
      id: `msg-${index}`,
      sender: msg.sender,
      message: msg.message,
      timestamp: msg.timestamp,
      type: msg.type,
      priority: msg.priority,
      channel: this.getChannelForType(msg.type)
    }));
    setMessages(chatMessages);
  };

  const getChannelForType = (type) => {
    const channelMap = {
      clinical: 'clinical',
      financial: 'financial',
      operational: 'operations',
      supply: 'operations',
      technical: 'it',
      system: 'it'
    };
    return channelMap[type] || 'general';
  };

  const loadOnlineUsers = () => {
    const users = [
      { id: 'dr_martinez', name: 'Dr. Martinez', role: 'Physician', status: 'online', avatar: 'M' },
      { id: 'nurse_sarah', name: 'Sarah Johnson', role: 'Nurse', status: 'online', avatar: 'S' },
      { id: 'coder_jennifer', name: 'Jennifer Lee', role: 'Coder', status: 'online', avatar: 'J' },
      { id: 'bed_manager_tom', name: 'Tom Wilson', role: 'Bed Manager', status: 'away', avatar: 'T' },
      { id: 'supply_maria', name: 'Maria Santos', role: 'Supply Chain', status: 'online', avatar: 'M' },
      { id: 'security_alex', name: 'Alex Chen', role: 'Security', status: 'online', avatar: 'A' },
      { id: 'admin_lisa', name: 'Lisa Park', role: 'Admin', status: 'busy', avatar: 'L' }
    ];
    setOnlineUsers(users);
  };

  const startMockMessageGeneration = () => {
    const interval = setInterval(() => {
      generateMockMessage();
    }, 30000); // New message every 30 seconds

    return () => clearInterval(interval);
  };

  const generateMockMessage = () => {
    const mockMessages = [
      {
        sender: 'Dr. Martinez',
        message: 'Patient Sarah is responding well to the sepsis treatment. Vitals are stabilizing.',
        type: 'clinical',
        priority: 'normal'
      },
      {
        sender: 'Jennifer Lee (Coder)',
        message: 'Duplicate claims issue resolved. Appeal submitted for $24K recovery.',
        type: 'financial',
        priority: 'high'
      },
      {
        sender: 'Tom Wilson (Bed Manager)',
        message: 'ED boarding time down to 3.2 hours. Additional discharge coordinator helped.',
        type: 'operational',
        priority: 'normal'
      },
      {
        sender: 'Maria Santos (Supply Chain)',
        message: 'Emergency gloves order placed. 2-day delivery confirmed.',
        type: 'supply',
        priority: 'high'
      },
      {
        sender: 'Alex Chen (IT)',
        message: 'Epic connector fixed. Latency back to 1.1s. Monitoring continues.',
        type: 'technical',
        priority: 'normal'
      },
      {
        sender: 'System Alert',
        message: 'Auto-remediation applied: Inventory discrepancy corrected automatically.',
        type: 'system',
        priority: 'low'
      }
    ];

    const randomMessage = mockMessages[Math.floor(Math.random() * mockMessages.length)];
    const newMessage = {
      id: `msg-${Date.now()}`,
      sender: randomMessage.sender,
      message: randomMessage.message,
      timestamp: new Date().toISOString(),
      type: randomMessage.type,
      priority: randomMessage.priority,
      channel: getChannelForType(randomMessage.type)
    };

    setMessages(prev => [...prev, newMessage]);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = () => {
    if (!inputValue.trim()) return;

    const newMessage = {
      id: `msg-${Date.now()}`,
      sender: 'You',
      message: inputValue,
      timestamp: new Date().toISOString(),
      type: 'user',
      priority: 'normal',
      channel: selectedChannel
    };

    setMessages(prev => [...prev, newMessage]);
    setInputValue('');

    // Simulate typing indicator
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      generateResponseMessage();
    }, 2000);
  };

  const generateResponseMessage = () => {
    const responses = [
      {
        sender: 'Dr. Martinez',
        message: 'Thanks for the update. I\'ll review the patient chart.',
        type: 'clinical',
        priority: 'normal'
      },
      {
        sender: 'Jennifer Lee (Coder)',
        message: 'I\'ll look into that billing issue right away.',
        type: 'financial',
        priority: 'high'
      },
      {
        sender: 'Tom Wilson (Bed Manager)',
        message: 'I\'m on it. Let me check bed availability.',
        type: 'operational',
        priority: 'normal'
      },
      {
        sender: 'System',
        message: 'Message received and logged in the system.',
        type: 'system',
        priority: 'low'
      }
    ];

    const randomResponse = responses[Math.floor(Math.random() * responses.length)];
    const responseMessage = {
      id: `msg-${Date.now()}`,
      sender: randomResponse.sender,
      message: randomResponse.message,
      timestamp: new Date().toISOString(),
      type: randomResponse.type,
      priority: randomResponse.priority,
      channel: selectedChannel
    };

    setMessages(prev => [...prev, responseMessage]);
  };

  const getSenderIcon = (sender, type) => {
    if (sender === 'You') return <UserOutlined />;
    if (sender.includes('System')) return <RobotOutlined />;
    
    const iconMap = {
      clinical: <MedicineBoxOutlined />,
      financial: <DollarOutlined />,
      operational: <DatabaseOutlined />,
      supply: <DatabaseOutlined />,
      technical: <SettingOutlined />,
      system: <RobotOutlined />
    };
    return iconMap[type] || <UserOutlined />;
  };

  const getSenderColor = (type) => {
    const colors = {
      clinical: '#ff4d4f',
      financial: '#52c41a',
      operational: '#faad14',
      supply: '#faad14',
      technical: '#8c8c8c',
      system: '#722ed1',
      user: '#1890ff'
    };
    return colors[type] || '#8c8c8c';
  };

  const getPriorityColor = (priority) => {
    const colors = {
      critical: '#ff4d4f',
      high: '#fa8c16',
      medium: '#1890ff',
      low: '#52c41a',
      normal: '#8c8c8c'
    };
    return colors[priority] || '#8c8c8c';
  };

  const formatTimestamp = (timestamp) => {
    const time = new Date(timestamp);
    return time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const filteredMessages = messages.filter(msg => msg.channel === selectedChannel);

  const handleCreateChannel = (values) => {
    const newChannel = {
      key: values.name.toLowerCase().replace(/\s+/g, '_'),
      name: values.name,
      icon: <MessageOutlined />,
      color: '#1890ff'
    };
    channels.push(newChannel);
    setModalVisible(false);
    form.resetFields();
    message.success('Channel created successfully');
  };

  return (
    <div style={{ display: 'flex', height: '600px' }}>
      {/* Channel Sidebar */}
      <div style={{ width: '200px', borderRight: '1px solid #f0f0f0', padding: '16px' }}>
        <Title level={5} style={{ marginBottom: '16px' }}>
          Channels
        </Title>
        <div style={{ marginBottom: '16px' }}>
          {channels.map(channel => (
            <div
              key={channel.key}
              style={{
                padding: '8px 12px',
                marginBottom: '4px',
                borderRadius: '6px',
                cursor: 'pointer',
                backgroundColor: selectedChannel === channel.key ? '#e6f7ff' : 'transparent',
                border: selectedChannel === channel.key ? '1px solid #91d5ff' : '1px solid transparent'
              }}
              onClick={() => setSelectedChannel(channel.key)}
            >
              <Space>
                <span style={{ color: channel.color }}>{channel.icon}</span>
                <Text>{channel.name}</Text>
              </Space>
            </div>
          ))}
        </div>

        <Divider />

        <Title level={5} style={{ marginBottom: '16px' }}>
          Online Users ({onlineUsers.filter(u => u.status === 'online').length})
        </Title>
        <div>
          {onlineUsers.map(user => (
            <div key={user.id} style={{ marginBottom: '8px' }}>
              <Space>
                <Badge 
                  status={user.status === 'online' ? 'success' : user.status === 'away' ? 'warning' : 'error'} 
                  dot
                >
                  <Avatar size="small" style={{ backgroundColor: getSenderColor('user') }}>
                    {user.avatar}
                  </Avatar>
                </Badge>
                <div>
                  <Text style={{ fontSize: '12px' }}>{user.name}</Text>
                  <br />
                  <Text type="secondary" style={{ fontSize: '10px' }}>{user.role}</Text>
                </div>
              </Space>
            </div>
          ))}
        </div>

        <Button 
          type="dashed" 
          block 
          style={{ marginTop: '16px' }}
          onClick={() => setModalVisible(true)}
        >
          Create Channel
        </Button>
      </div>

      {/* Chat Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Chat Header */}
        <div style={{ 
          padding: '16px', 
          borderBottom: '1px solid #f0f0f0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <Space>
            <span style={{ color: channels.find(c => c.key === selectedChannel)?.color }}>
              {channels.find(c => c.key === selectedChannel)?.icon}
            </span>
            <Title level={5} style={{ margin: 0 }}>
              {channels.find(c => c.key === selectedChannel)?.name}
            </Title>
          </Space>
          <Space>
            <Button type="text" icon={<PhoneOutlined />} />
            <Button type="text" icon={<VideoCameraOutlined />} />
          </Space>
        </div>

        {/* Messages */}
        <div style={{ 
          flex: 1, 
          padding: '16px', 
          overflowY: 'auto',
          backgroundColor: '#fafafa'
        }}>
          {filteredMessages.map((msg, index) => (
            <div key={msg.id} style={{ marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <Avatar 
                  size="small" 
                  icon={getSenderIcon(msg.sender, msg.type)}
                  style={{ backgroundColor: getSenderColor(msg.type) }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <Text strong style={{ fontSize: '14px' }}>{msg.sender}</Text>
                    <Text type="secondary" style={{ fontSize: '12px' }}>
                      {formatTimestamp(msg.timestamp)}
                    </Text>
                    <Tag 
                      color={getPriorityColor(msg.priority)} 
                      size="small"
                    >
                      {msg.priority.toUpperCase()}
                    </Tag>
                  </div>
                  <div style={{
                    backgroundColor: msg.sender === 'You' ? '#1890ff' : '#fff',
                    color: msg.sender === 'You' ? '#fff' : '#000',
                    padding: '8px 12px',
                    borderRadius: '12px',
                    maxWidth: '70%',
                    wordWrap: 'break-word'
                  }}>
                    {msg.message}
                  </div>
                </div>
              </div>
            </div>
          ))}
          
          {isTyping && (
            <div style={{ marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <Avatar size="small" icon={<RobotOutlined />} style={{ backgroundColor: '#722ed1' }} />
                <div style={{ flex: 1 }}>
                  <Text type="secondary" style={{ fontSize: '12px' }}>System is typing...</Text>
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input */}
        <div style={{ 
          padding: '16px', 
          borderTop: '1px solid #f0f0f0',
          backgroundColor: '#fff'
        }}>
          <Space.Compact style={{ width: '100%' }}>
            <TextArea
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Type a message..."
              autoSize={{ minRows: 1, maxRows: 4 }}
              onPressEnter={(e) => {
                if (!e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
            />
            <Button 
              type="primary" 
              icon={<SendOutlined />}
              onClick={handleSendMessage}
              disabled={!inputValue.trim()}
            >
              Send
            </Button>
          </Space.Compact>
        </div>
      </div>

      {/* Create Channel Modal */}
      <Modal
        title="Create New Channel"
        visible={modalVisible}
        onCancel={() => setModalVisible(false)}
        onOk={() => form.submit()}
      >
        <Form form={form} onFinish={handleCreateChannel}>
          <Form.Item
            name="name"
            label="Channel Name"
            rules={[{ required: true, message: 'Please enter channel name' }]}
          >
            <Input placeholder="Enter channel name" />
          </Form.Item>
          <Form.Item
            name="description"
            label="Description"
          >
            <TextArea placeholder="Enter channel description" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default HealthcareChat;
