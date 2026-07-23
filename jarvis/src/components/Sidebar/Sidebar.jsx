import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  Home, Mic, Bot, Lightbulb, Plug, Camera, 
  CloudSun, Wifi, Shield, Settings, FileText, Info
} from 'lucide-react';
import './Sidebar.css';

const Sidebar = () => {
  const menuItems = [
    { name: 'Dashboard', icon: Home, path: '/' },
    { name: 'Voz', icon: Mic, path: '/voice' },
    { name: 'IA', icon: Bot, path: '/ai' },
    { name: 'Câmeras', icon: Camera, path: '/cameras' },
    { name: 'Dispositivos', icon: Plug, path: '/devices' },
    { name: 'Iluminação', icon: Lightbulb, path: '/lights' },
    { name: 'Clima', icon: CloudSun, path: '/weather' },
    { name: 'Rede', icon: Wifi, path: '/network' },
    { name: 'Segurança', icon: Shield, path: '/security' },
    { name: 'Logs', icon: FileText, path: '/logs' },
    { name: 'Configurações', icon: Settings, path: '/settings' },
    { name: 'Sobre', icon: Info, path: '/about' },
  ];

  return (
    <aside className="sidebar glass-panel">
      <div className="logo-container">
        <Bot size={32} color="var(--color-primary)" />
        <span className="logo-text text-gradient">JARVIS</span>
      </div>
      
      <nav className="nav-links">
        {menuItems.map((item) => (
          <NavLink 
            key={item.name} 
            to={item.path} 
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <item.icon size={20} />
            <span>{item.name}</span>
          </NavLink>
        ))}
      </nav>

      <div className="user-status">
        <div className="status-indicator"></div>
        <span style={{ fontSize: '14px', color: 'var(--color-text-secondary)' }}>Sistema Online</span>
      </div>
    </aside>
  );
};

export default Sidebar;
