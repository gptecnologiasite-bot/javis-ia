import React, { useContext } from 'react';
import { JarvisContext } from '../context/JarvisContext';
import { FileText, Info, CheckCircle, AlertTriangle, XCircle } from 'lucide-react';
import './PageStyles.css';

const iconMap = {
  info: <Info size={16} style={{ color: 'var(--color-primary)' }} />,
  success: <CheckCircle size={16} style={{ color: 'var(--color-success)' }} />,
  warning: <AlertTriangle size={16} style={{ color: 'var(--color-warning)' }} />,
  error: <XCircle size={16} style={{ color: 'var(--color-danger)' }} />,
};

const Logs = () => {
  const { notifications } = useContext(JarvisContext);
  const allLogs = [
    { type: 'info', message: 'Sistema JARVIS iniciado com sucesso.', time: new Date() },
    { type: 'info', message: 'Conexão com a rede Wi-Fi estabelecida.', time: new Date() },
    { type: 'success', message: 'Módulo de voz carregado — Web Speech API ativa.', time: new Date() },
    ...notifications.map(n => ({ ...n, type: n.type || 'info' }))
  ];

  return (
    <div className="page-wrapper">
      <h2 className="page-title text-gradient">📜 Logs do Sistema</h2>
      <p className="page-subtitle">Histórico de atividades, comandos e alertas do JARVIS.</p>

      <div className="glass-panel" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
          <FileText size={18} style={{ color: 'var(--color-primary)' }} />
          <h3 style={{ color: 'var(--color-primary)' }}>Registro de Eventos</h3>
          <span style={{ marginLeft: 'auto', background: 'rgba(0,243,255,0.08)', padding: '3px 12px', borderRadius: '12px', fontSize: '13px', color: 'var(--color-primary)' }}>
            {allLogs.length} entradas
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {allLogs.reverse().map((log, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', padding: '12px', borderRadius: '8px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)' }}>
              <div style={{ marginTop: '2px', flexShrink: 0 }}>{iconMap[log.type] || iconMap.info}</div>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: '14px' }}>{log.message}</p>
                <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', marginTop: '3px' }}>
                  {new Date(log.time).toLocaleString('pt-BR')}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Logs;
