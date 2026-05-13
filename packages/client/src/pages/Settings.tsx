import { useState, useEffect } from 'react';
import {
  Card,
  Form,
  Input,
  Button,
  Select,
  Divider,
  List,
  Modal,
  Space,
  message,
  Popconfirm,
  type FormProps,
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import type { IModelConfig, ITopicConfig, ICategory, IAppConfig } from '@ai-news/shared';
import { api } from '../api/client';

function ModelSettings() {
  const [form] = Form.useForm<IModelConfig>();
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    api.get<IAppConfig>('/api/settings').then((config) => {
      form.setFieldsValue(config.model);
    });
  }, [form]);

  const onFinish: FormProps<IModelConfig>['onFinish'] = async (values) => {
    setLoading(true);
    try {
      await api.put('/api/settings/model', values);
      message.success('模型配置已更新');
    } catch {
      message.error('更新失败');
    } finally {
      setLoading(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      const values = form.getFieldsValue();
      const result = await api.post<{ success: boolean; message: string }>('/api/settings/test-model', values);
      if (result.success) {
        message.success(result.message);
      } else {
        message.warning(result.message);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '测试连接失败，请检查配置';
      message.error(msg);
    } finally {
      setTesting(false);
    }
  };

  return (
    <Card title="模型配置" style={{ marginBottom: 16 }}>
      <Form form={form} layout="vertical" onFinish={onFinish} initialValues={{ provider: 'deepseek', baseURL: 'https://api.deepseek.com/v1', modelName: 'deepseek-v4-pro', apiKey: '' }}>
        <Form.Item name="provider" label="Provider">
          <Input />
        </Form.Item>
        <Form.Item name="apiKey" label="API Key">
          <Input.Password placeholder="sk-..." />
        </Form.Item>
        <Form.Item name="baseURL" label="Base URL">
          <Input />
        </Form.Item>
        <Form.Item name="modelName" label="Model Name">
          <Input />
        </Form.Item>
        <Form.Item>
          <Space>
            <Button type="primary" htmlType="submit" loading={loading}>
              保存
            </Button>
            <Button loading={testing} onClick={handleTest}>
              测试连接
            </Button>
          </Space>
        </Form.Item>
      </Form>
    </Card>
  );
}

function TopicManager() {
  const [topics, setTopics] = useState<ITopicConfig[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<ITopicConfig | null>(null);
  const [form] = Form.useForm<{ id: string; name: string }>();

  const fetchTopics = async () => {
    const data = await api.get<ITopicConfig[]>('/api/settings/topics');
    setTopics(data);
  };

  useEffect(() => {
    fetchTopics();
  }, []);

  const openCreate = () => {
    setEditingTopic(null);
    form.resetFields();
    setModalOpen(true);
  };

  const openEdit = (topic: ITopicConfig) => {
    setEditingTopic(topic);
    form.setFieldsValue({ id: topic.id, name: topic.name });
    setModalOpen(true);
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    try {
      if (editingTopic) {
        await api.put(`/api/settings/topics/${editingTopic.id}`, values);
        message.success('主题已更新');
      } else {
        await api.post('/api/settings/topics', { ...values, categories: [] });
        message.success('主题已创建');
      }
      setModalOpen(false);
      fetchTopics();
    } catch {
      message.error('操作失败');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.del(`/api/settings/topics/${id}`);
      message.success('主题已删除');
      fetchTopics();
    } catch {
      message.error('删除失败');
    }
  };

  return (
    <Card
      title="主题管理"
      extra={<Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>新增主题</Button>}
    >
      <List
        dataSource={topics}
        renderItem={(topic) => (
          <List.Item
            actions={[
              <Button key="edit" type="text" icon={<EditOutlined />} onClick={() => openEdit(topic)} />,
              <Popconfirm key="delete" title="确定删除此主题？" onConfirm={() => handleDelete(topic.id)}>
                <Button type="text" danger icon={<DeleteOutlined />} />
              </Popconfirm>,
            ]}
          >
            <List.Item.Meta
              title={topic.name}
              description={`${topic.categories.length} 个分类 · ID: ${topic.id}`}
            />
          </List.Item>
        )}
      />

      <Modal
        title={editingTopic ? '编辑主题' : '新增主题'}
        open={modalOpen}
        onOk={handleSave}
        onCancel={() => setModalOpen(false)}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item name="id" label="ID" rules={[{ required: true, message: '请输入 ID' }]}>
            <Input disabled={!!editingTopic} placeholder="ai-dev" />
          </Form.Item>
          <Form.Item name="name" label="名称" rules={[{ required: true, message: '请输入名称' }]}>
            <Input placeholder="AI 开发" />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}

export default function Settings() {
  return (
    <div>
      <h2 style={{ fontSize: 24, fontWeight: 'bold', marginBottom: 24 }}>设置</h2>
      <ModelSettings />
      <TopicManager />
    </div>
  );
}
