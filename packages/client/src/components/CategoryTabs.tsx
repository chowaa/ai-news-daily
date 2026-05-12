import { Tabs } from 'antd';
import { useNews } from '../hooks/useNews';
import { useEffect } from 'react';

export default function CategoryTabs() {
  const {
    currentTopicId,
    currentCategoryId,
    categories,
    setCategory,
    fetchCategories,
  } = useNews();

  useEffect(() => {
    fetchCategories(currentTopicId);
  }, [currentTopicId, fetchCategories]);

  const items = categories.map((cat) => ({
    key: cat.id,
    label: cat.name,
  }));

  return (
    <Tabs
      activeKey={currentCategoryId}
      onChange={setCategory}
      items={items}
      style={{ marginBottom: 16 }}
    />
  );
}
