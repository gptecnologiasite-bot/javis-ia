import React from 'react';
import { Bot, Cpu, Globe, Shield } from 'lucide-react';
import './PageStyles.css';

const About = () => {
  const techs = [
    'React 19', 'Vite 8', 'React Router', 'Context API',
    'Web Speech API', 'Web Audio API', 'LocalStorage', 'Web Notifications',
    'Lucide React', 'CSS Modules'
  ];

  const integrations = [
    'Home Assistant', 'ESP32 / ESP8266', 'MQTT', 'Alexa', 'Google Home',
    'OpenAI', 'Gemini', 'Ollama', 'Node-RED', 'OBS Studio',
    'Telegram', 'WhatsApp', 'RTSP', 'ONVIF'
  ];

  return (
    <div className="page-wrapper">
      <h2 className="page-title text-gradient">ℹ Sobre o JARVIS</h2>
      <p className="page-subtitle">Sistema de automação residencial desenvolvido com tecnologias modernas.</p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '25px' }}>
        <div className="glass-panel" style={{ padding: '25px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '20px' }}>
            <Bot size={40} style={{ color: 'var(--color-primary)' }} />
            <div>
              <h3 style={{ fontSize: '22px' }}>JARVIS <span className="text-gradient">Home</span></h3>
              <p style={{ color: 'var(--color-text-secondary)', fontSize: '14px' }}>Versão 1.0.0</p>
            </div>
          </div>
          <p style={{ color: 'var(--color-text-secondary)', lineHeight: '1.8', fontSize: '14px' }}>
            Interface de automação residencial inspirada no JARVIS do universo Marvel. 
            Projetado para controlar dispositivos inteligentes, câmeras IP, automações, 
            clima e muito mais — tudo com comandos de voz em Português Brasileiro.
          </p>
        </div>

        <div className="glass-panel" style={{ padding: '25px' }}>
          <h3 style={{ color: 'var(--color-primary)', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Cpu size={18} /> Tecnologias
          </h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {techs.map(t => (
              <span key={t} style={{ background: 'rgba(0,243,255,0.08)', border: '1px solid rgba(0,243,255,0.2)', padding: '5px 12px', borderRadius: '20px', fontSize: '13px', color: 'var(--color-primary)' }}>
                {t}
              </span>
            ))}
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '25px', gridColumn: '1 / -1' }}>
          <h3 style={{ color: 'var(--color-primary)', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Globe size={18} /> Próximas Integrações Planejadas
          </h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {integrations.map(t => (
              <span key={t} style={{ background: 'rgba(255,204,0,0.06)', border: '1px solid rgba(255,204,0,0.2)', padding: '5px 12px', borderRadius: '20px', fontSize: '13px', color: 'var(--color-warning)' }}>
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default About;
