import { Empty } from 'antd';

interface EmptyStateProps {
  message?: string;
}

export default function EmptyState({ message = '没有找到相关新闻' }: EmptyStateProps) {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '64px 0' }}>
      <Empty description={message} />
    </div>
  );
}
