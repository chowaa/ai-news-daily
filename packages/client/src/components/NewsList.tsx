import { Spin } from 'antd';
import { useNews } from '../hooks/useNews';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll';
import NewsCard from './NewsCard';
import LoadingSkeleton from './LoadingSkeleton';
import EmptyState from './EmptyState';
import ErrorState from './ErrorState';

export default function NewsList() {
  const { items, loading, pagination, error, selectItem, fetchNews, loadMore, currentTopicId, currentCategoryId, date, search } = useNews();

  const hasMore = pagination ? pagination.page < pagination.totalPages : false;
  const { sentinelRef } = useInfiniteScroll(loadMore, hasMore, loading === 'loadingMore');

  if (loading === 'loading') {
    return <LoadingSkeleton />;
  }

  if (loading === 'error' && items.length === 0) {
    return (
      <ErrorState
        message={error?.message ?? '加载失败'}
        onRetry={() => fetchNews({ topicId: currentTopicId, categoryId: currentCategoryId, date, search, page: 1 })}
      />
    );
  }

  if (loading === 'success' && items.length === 0) {
    return <EmptyState />;
  }

  return (
    <div>
      {items.map((item) => (
        <NewsCard key={item.id} item={item} onClick={() => selectItem(item)} />
      ))}
      {hasMore && (
        <div ref={sentinelRef} style={{ display: 'flex', justifyContent: 'center', padding: '16px 0' }}>
          {loading === 'loadingMore' && <Spin />}
        </div>
      )}
      {!hasMore && items.length > 0 && (
        <div style={{ textAlign: 'center', color: '#999', padding: '16px 0' }}>已加载全部新闻</div>
      )}
    </div>
  );
}
