import { Drawer, Tag, Typography, Space } from 'antd';
import { ClockCircleOutlined, LinkOutlined } from '@ant-design/icons';
import { useNews } from '../hooks/useNews';

const { Paragraph, Text } = Typography;

export default function NewsDetail() {
  const { selectedItem, detailOpen, clearSelection } = useNews();

  if (!selectedItem) return null;

  return (
    <Drawer
      title={selectedItem.title}
      open={detailOpen}
      onClose={clearSelection}
      width={640}
      placement="right"
    >
      <Space wrap size="small" style={{ marginBottom: 16 }}>
        <Tag color="blue">{selectedItem.source}</Tag>
        <Text type="secondary">
          <ClockCircleOutlined style={{ marginRight: 4 }} />
          {new Date(selectedItem.publishedAt).toLocaleString('zh-CN')}
        </Text>
      </Space>

      <Paragraph style={{ color: '#666', marginBottom: 16, fontStyle: 'italic' }}>
        {selectedItem.summary}
      </Paragraph>

      <Paragraph>{selectedItem.content}</Paragraph>

      {selectedItem.url && (
        <a
          href={selectedItem.url}
          target="_blank"
          rel="noopener noreferrer"
          style={{ display: 'inline-block', marginTop: 16 }}
        >
          <LinkOutlined style={{ marginRight: 4 }} />
          查看原文
        </a>
      )}
    </Drawer>
  );
}
