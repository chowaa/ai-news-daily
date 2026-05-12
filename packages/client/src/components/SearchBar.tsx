import { Input } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { useNews } from '../hooks/useNews';
import { useEffect, useState } from 'react';

export default function SearchBar() {
  const { search, setSearch } = useNews();
  const [value, setValue] = useState(search);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (value !== search) {
        setSearch(value);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [value, search, setSearch]);

  return (
    <Input
      placeholder="搜索新闻..."
      prefix={<SearchOutlined />}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      allowClear
      style={{ width: '100%', maxWidth: 400 }}
    />
  );
}
