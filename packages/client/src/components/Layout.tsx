import { type ReactNode } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button, Layout as AntLayout } from 'antd';
import { SettingOutlined, HomeOutlined } from '@ant-design/icons';
import ThemeToggle from './ThemeToggle';

const { Header, Content, Footer } = AntLayout;

export default function Layout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <AntLayout style={{ minHeight: '100vh' }}>
      <Header style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
        position: 'sticky',
        top: 0,
        zIndex: 10,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <h1
            style={{ fontSize: 18, fontWeight: 'bold', margin: 0, cursor: 'pointer', color: '#fff' }}
            onClick={() => navigate('/')}
          >
            AI News Daily
          </h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {location.pathname === '/settings' ? (
            <Button type="text" icon={<HomeOutlined />} onClick={() => navigate('/')} style={{ color: '#fff' }}>
              首页
            </Button>
          ) : (
            <Button type="text" icon={<SettingOutlined />} onClick={() => navigate('/settings')} style={{ color: '#fff' }}>
              设置
            </Button>
          )}
          <ThemeToggle />
        </div>
      </Header>
      <Content style={{ padding: 24, maxWidth: 1024, margin: '0 auto', width: '100%' }}>
        {children}
      </Content>
      <Footer style={{ textAlign: 'center', color: '#999' }}>
        AI News Daily © {new Date().getFullYear()}
      </Footer>
    </AntLayout>
  );
}
