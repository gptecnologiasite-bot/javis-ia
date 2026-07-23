import React, { useContext } from 'react';
import { useClock } from '../hooks/useClock';
import { useNetwork } from '../hooks/useNetwork';
import { JarvisContext } from '../context/JarvisContext';
import { Wifi, Cpu, ShieldCheck, Zap } from 'lucide-react';
import './Dashboard.css';

const Dashboard = () => {
  const { formattedTime, formattedDate } = useClock();
  const { isOnline, latency, speed } = useNetwork();
  const { systemStatus, devices } = useContext(JarvisContext);

  const activeDevicesCount = 
    Object.values(devices.lights).filter(Boolean).length +
    Object.values(devices.tvs).filter(Boolean).length;

  return (
    <div className="dashboard-container">
      <div className="welcome-banner glass-panel">
        <div>
          <h1 className="text-gradient">Bom dia, senhor.</h1>
          <p>O sistema JARVIS está online. Todos os protocolos de segurança ativos.</p>
        </div>
        <div className="time-display">
          <h2>{formattedTime}</h2>
          <p>{formattedDate}</p>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="widget glass-panel">
          <div className="widget-header">
            <Wifi className="widget-icon" />
            <h3>Rede</h3>
          </div>
          <div className="widget-content">
            <div className={`status-dot ${isOnline ? 'online' : 'offline'}`}></div>
            <span>{isOnline ? 'Conectado' : 'Desconectado'}</span>
          </div>
          <div className="widget-stats">
            <p>Latência: {latency}ms</p>
            <p>Banda: {speed}</p>
          </div>
        </div>

        <div className="widget glass-panel">
          <div className="widget-header">
            <Zap className="widget-icon" />
            <h3>Consumo Atual</h3>
          </div>
          <div className="widget-content">
            <h2>{activeDevicesCount * 45} W</h2>
          </div>
          <p className="widget-footer">{activeDevicesCount} Dispositivos Ativos</p>
        </div>

        <div className="widget glass-panel">
          <div className="widget-header">
            <Cpu className="widget-icon" />
            <h3>CPU JARVIS</h3>
          </div>
          <div className="widget-content">
            <h2>34%</h2>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: '34%' }}></div>
          </div>
        </div>

        <div className="widget glass-panel">
          <div className="widget-header">
            <ShieldCheck className="widget-icon" style={{ color: 'var(--color-success)' }}/>
            <h3>Segurança</h3>
          </div>
          <div className="widget-content">
            <h2 style={{ color: 'var(--color-success)' }}>Seguro</h2>
          </div>
          <p className="widget-footer">Nenhuma ameaça detectada.</p>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
