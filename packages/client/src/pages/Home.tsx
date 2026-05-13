import { useEffect, useCallback, useState } from 'react';
import { Row, Col, Space, Button, Select, message } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import { useNews } from '../hooks/useNews';
import SearchBar from '../components/SearchBar';
import TimeFilter from '../components/TimeFilter';
import CategoryTabs from '../components/CategoryTabs';
import NewsList from '../components/NewsList';
import NewsDetail from '../components/NewsDetail';

export default function Home() {
  const {
    currentTopicId,
    currentCategoryId,
    date,
    search,
    page,
    topics,
    setTopic,
    fetchNews,
    fetchTopics,
    refreshNews,
  } = useNews();

  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchTopics();
  }, [fetchTopics]);

  const doFetch = useCallback(() => {
    fetchNews({ topicId: currentTopicId, categoryId: currentCategoryId, date, search, page });
  }, [currentTopicId, currentCategoryId, date, search, page, fetchNews]);

  useEffect(() => {
    if (currentCategoryId) {
      doFetch();
    }
  }, [currentTopicId, currentCategoryId, date, search]);

  const handleRefresh = async () => {
    setRefreshing(true);
    message.loading({ content: '正在获取最新新闻...', key: 'refresh', duration: 0 });
    try {
      await refreshNews();
      message.success({ content: '刷新成功', key: 'refresh' });
    } catch {
      message.error({ content: '刷新失败，请稍后重试', key: 'refresh' });
    } finally {
      setRefreshing(false);
    }
  };

  const handleTopicChange = (value: string) => {
    setTopic(value);
  };

  return (
    <div>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }} align="middle">
        <Col xs={24} sm={6}>
          <Select
            value={currentTopicId}
            onChange={handleTopicChange}
            options={topics.map((t) => ({ value: t.id, label: t.name }))}
            style={{ width: '100%' }}
            placeholder="选择主题"
          />
        </Col>
        <Col xs={24} sm={8}>
          <SearchBar />
        </Col>
        <Col xs={24} sm={6}>
          <TimeFilter />
        </Col>
        <Col xs={24} sm={4} style={{ textAlign: 'right' }}>
          <Button icon={<ReloadOutlined />} onClick={handleRefresh} loading={refreshing}>
            刷新
          </Button>
        </Col>
      </Row>

      <CategoryTabs />

      <NewsList />

      <NewsDetail />
    </div>
  );
}
