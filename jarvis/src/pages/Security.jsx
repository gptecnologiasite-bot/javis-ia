import React, { useContext } from 'react';
import { JarvisContext } from '../context/JarvisContext';
import { ShieldCheck, ShieldAlert, Lock, Eye, Bell, AlertTriangle } from 'lucide-react';
import './PageStyles.css';

const Security = () => {
  const { notifications } = useContext(JarvisContext);

  const sensors = [
    { name: 'Sensor Porta Principal', status: 'Fechado', ok: true },
    { name: 'Sensor Janela Sala', status: 'Fechado', ok: true },
    { name: 'Sensor Garagem', status: 'Fechado', ok: true },
    { name: 'Sensor de Fumaça', status: 'Normal', ok: true },
    { name: 'Sensor de Movimento Entrada', status: 'Inativo', ok: true },
  ];

  return (
    <div className="page-wrapper">
      <h2 className="page-title text-gradient">🔒 Central de Segurança</h2>
      <p className="page-subtitle">Monitoramento de sensores, alarmes e acessos.</p>

      {/* Status geral */}
      <div className="glass-panel" style={{ padding: '25px', display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '25px' }}>
        <ShieldCheck size={48} style={{ color: 'var(--color-success)' }} />
        <div>
          <h2 style={{ color: 'var(--color-success)', fontSize: '24px' }}>Sistema Seguro</h2>
          <p style={{ color: 'var(--color-text-secondary)' }}>Nenhuma ameaça ou intrusão detectada. Todos os sensores ativos.</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '25px' }}>
        {/* Sensores */}
        <div className="glass-panel" style={{ padding: '20px' }}>
          <h3 style={{ color: 'var(--color-primary)', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Eye size={18} /> Sensores
          </h3>
          {sensors.map((s, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
              <span style={{ fontSize: '14px' }}>{s.name}</span>
              <span style={{ fontSize: '13px', color: s.ok ? 'var(--color-success)' : 'var(--color-danger)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                {s.ok ? <ShieldCheck size={14} /> : <ShieldAlert size={14} />} {s.status}
              </span>
            </div>
          ))}
        </div>

        {/* Alertas recentes */}
        <div className="glass-panel" style={{ padding: '20px' }}>
          <h3 style={{ color: 'var(--color-primary)', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Bell size={18} /> Notificações Recentes
          </h3>
          {notifications.length === 0 ? (
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '14px' }}>Nenhuma notificação no momento.</p>
          ) : notifications.slice(-5).reverse().map((n, i) => (
            <div key={i} style={{ display: 'flex', gap: '10px', padding: '10px', borderRadius: '8px', background: 'rgba(255,255,255,0.03)', marginBottom: '8px' }}>
              <AlertTriangle size={16} style={{ color: 'var(--color-warning)', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <p style={{ fontSize: '14px' }}>{n.message}</p>
                <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', marginTop: '2px' }}>{new Date(n.time).toLocaleTimeString('pt-BR')}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Security;
