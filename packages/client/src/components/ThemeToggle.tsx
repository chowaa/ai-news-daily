import { Button } from 'antd';
import { SunOutlined, MoonOutlined } from '@ant-design/icons';
import { useDarkMode } from '../hooks/useDarkMode';

export default function ThemeToggle() {
  const { mode, toggle } = useDarkMode();

  return (
    <Button
      type="text"
      icon={mode === 'dark' ? <SunOutlined /> : <MoonOutlined />}
      onClick={toggle}
      title={mode === 'dark' ? '切换亮色模式' : '切换暗色模式'}
    />
  );
}
