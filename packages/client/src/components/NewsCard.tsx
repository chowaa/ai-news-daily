import { Card, Tag, Typography, Space } from 'antd';
import { ClockCircleOutlined, LinkOutlined } from '@ant-design/icons';
import type { INewsItem } from '@ai-news/shared';

const { Text, Paragraph } = Typography;

interface NewsCardProps {
  item: INewsItem;
  onClick: () => void;
}

export default function NewsCard({ item, onClick }: NewsCardProps) {
  return (
    <Card
      hoverable
      onClick={onClick}
      style={{ marginBottom: 12 }}
      title={
        <Text strong style={{ fontSize: 16 }}>
          {item.title}
        </Text>
      }
      extra={
        item.url && (
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
          >
            <LinkOutlined />
          </a>
        )
      }
    >
      <Paragraph ellipsis={{ rows: 2 }} style={{ color: '#666', marginBottom: 8 }}>
        {item.summary}
      </Paragraph>
      <Space wrap size="small">
        <Tag color="blue">{item.source}</Tag>
        <Text type="secondary" style={{ fontSize: 12 }}>
          <ClockCircleOutlined style={{ marginRight: 4 }} />
          {new Date(item.publishedAt).toLocaleString('zh-CN')}
        </Text>
      </Space>
    </Card>
  );
}
