import { DatePicker, Button, Space } from 'antd';
import dayjs from 'dayjs';
import { useNews } from '../hooks/useNews';

export default function TimeFilter() {
  const { date, setDate } = useNews();
  const today = dayjs().format('YYYY-MM-DD');
  const yesterday = dayjs().subtract(1, 'day').format('YYYY-MM-DD');

  return (
    <Space>
      <Button
        size="small"
        type={date === today ? 'primary' : 'default'}
        onClick={() => setDate(today)}
      >
        今天
      </Button>
      <Button
        size="small"
        type={date === yesterday ? 'primary' : 'default'}
        onClick={() => setDate(yesterday)}
      >
        昨天
      </Button>
      <DatePicker
        size="small"
        value={dayjs(date)}
        onChange={(d) => d && setDate(d.format('YYYY-MM-DD'))}
        allowClear={false}
      />
    </Space>
  );
}
