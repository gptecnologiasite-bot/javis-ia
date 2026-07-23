import React, { useState, useContext } from 'react';
import { ThemeContext } from '../context/ThemeContext';
import { saveAIConfig, getAIConfig, PROVIDERS } from '../services/ai';
import { Moon, Sun, Key, Check, Eye, EyeOff, Globe, ExternalLink, Cpu, Database } from 'lucide-react';
import './PageStyles.css';
import './Settings.css';

const Settings = () => {
  const { theme, toggleTheme } = useContext(ThemeContext);
  const [aiConfig, setAiConfig] = useState(getAIConfig());
  const [saved, setSaved] = useState(false);
  const [showKey, setShowKey] = useState(false);

  const activeProvider = PROVIDERS.find(p => p.id === aiConfig.provider) || PROVIDERS[0];

  const updateConfig = (field, value) => setAiConfig(c => ({ ...c, [field]: value }));

  const handleSave = () => {
    saveAIConfig(aiConfig);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const integrations = [
    { name: 'Home Assistant', icon: '🏠' }, { name: 'ESP32 / ESP8266', icon: '📟' },
    { name: 'Arduino', icon: '🔌' }, { name: 'MQTT Broker', icon: '📡' },
    { name: 'Node-RED', icon: '🔴' }, { name: 'Alexa Skill', icon: '🔵' },
    { name: 'Google Home', icon: '🏡' }, { name: 'OBS Studio', icon: '🎬' },
    { name: 'Telegram Bot', icon: '📲' }, { name: 'WhatsApp API', icon: '💬' },
    { name: 'Câmeras RTSP', icon: '📷' }, { name: 'ONVIF', icon: '📸' },
  ];

  return (
    <div className="page-wrapper">
      <h2 className="page-title text-gradient">⚙ Configurações</h2>
      <p className="page-subtitle">Gerencie aparência, provedores de IA e integrações do JARVIS.</p>

      <div className="settings-grid">
        {/* Aparência */}
        <div className="glass-panel settings-card">
          <h3 className="settings-section-title">
            {theme === 'dark' ? <Moon size={18} /> : <Sun size={18} />} Aparência
          </h3>
          <div className="theme-toggle-row">
            <div>
              <p style={{ fontWeight: '600' }}>Tema da Interface</p>
              <p style={{ color: 'var(--color-text-secondary)', fontSize: '13px' }}>
                Atual: {theme === 'dark' ? 'Modo Escuro' : 'Modo Claro'}
              </p>
            </div>
            <button className={`theme-btn ${theme}`} onClick={toggleTheme}>
              {theme === 'dark' ? <><Sun size={16} /> Claro</> : <><Moon size={16} /> Escuro</>}
            </button>
          </div>
        </div>

        {/* Sistema */}
        <div className="glass-panel settings-card">
          <h3 className="settings-section-title"><Cpu size={18} /> Sistema</h3>
          <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)', lineHeight: '2' }}>
            Versão JARVIS: <strong style={{ color: 'var(--color-primary)' }}>v1.0.0</strong><br />
            React: <strong style={{ color: 'var(--color-primary)' }}>19.x</strong><br />
            Vite: <strong style={{ color: 'var(--color-primary)' }}>8.x</strong><br />
            Reconhecimento de Voz: <strong style={{ color: 'var(--color-success)' }}>✓ Ativo</strong>
          </p>
        </div>

        {/* IA Config */}
        <div className="glass-panel settings-card ai-settings" style={{ gridColumn: '1 / -1' }}>
          <h3 className="settings-section-title"><Key size={18} /> Configuração de Inteligência Artificial</h3>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '14px', marginBottom: '20px' }}>
            Selecione um provedor e insira sua API Key. As chaves são salvas apenas localmente no seu navegador.
          </p>

          {/* Grid de provedores */}
          <div className="provider-grid">
            {PROVIDERS.map(p => (
              <button
                key={p.id}
                className={`provider-card ${aiConfig.provider === p.id ? 'active' : ''}`}
                onClick={() => updateConfig('provider', p.id)}
                style={{ '--provider-color': p.color }}
              >
                <span className="provider-icon">{p.icon}</span>
                <span className="provider-name">{p.name}</span>
                {aiConfig.provider === p.id && <span className="provider-check">✓</span>}
              </button>
            ))}
          </div>

          {/* Campos do provedor ativo */}
          <div className="active-provider-config">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
              <span style={{ fontSize: '24px' }}>{activeProvider.icon}</span>
              <div>
                <h4 style={{ color: activeProvider.color }}>{activeProvider.name}</h4>
                <a
                  href={activeProvider.docsUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: 'var(--color-text-secondary)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '4px' }}
                >
                  <ExternalLink size={12} /> Obter API Key
                </a>
              </div>
            </div>

            {/* Campo API Key ou URL (Ollama) */}
            {activeProvider.id === 'ollama' ? (
              <div className="settings-fields">
                <label className="field-label">URL do Servidor Ollama</label>
                <input
                  className="settings-input"
                  value={aiConfig.ollamaUrl || 'http://localhost:11434'}
                  onChange={e => updateConfig('ollamaUrl', e.target.value)}
                  placeholder="http://localhost:11434"
                />
                <p className="field-hint">
                  Instale em <a href="https://ollama.ai" target="_blank" rel="noreferrer" style={{ color: 'var(--color-primary)' }}>ollama.ai</a> e rode: <code style={{ background: 'rgba(0,0,0,0.3)', padding: '2px 8px', borderRadius: '4px' }}>ollama run {aiConfig.model || 'llama3'}</code>
                </p>
              </div>
            ) : (
              <div className="settings-fields">
                <label className="field-label">{activeProvider.keyLabel}</label>
                <div className="input-row">
                  <input
                    className="settings-input"
                    type={showKey ? 'text' : 'password'}
                    value={aiConfig[activeProvider.keyField] || ''}
                    onChange={e => updateConfig(activeProvider.keyField, e.target.value)}
                    placeholder={activeProvider.keyPlaceholder}
                  />
                  <button className="eye-btn" onClick={() => setShowKey(s => !s)}>
                    {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            )}

            {/* Seletor de modelo */}
            <div className="settings-fields">
              <label className="field-label">Modelo</label>
              <select
                className="settings-input"
                value={aiConfig.model || activeProvider.models[0]}
                onChange={e => updateConfig('model', e.target.value)}
              >
                {activeProvider.models.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            <button className={`save-btn ${saved ? 'saved' : ''}`} onClick={handleSave}>
              {saved ? <><Check size={16} /> Configurações Salvas!</> : 'Salvar Configurações de IA'}
            </button>
          </div>
        </div>

        {/* Supabase Config */}
        <div className="glass-panel settings-card" style={{ gridColumn: '1 / -1' }}>
          <h3 className="settings-section-title"><Database size={18} /> Banco de Dados (Supabase)</h3>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '14px', marginBottom: '20px' }}>
            Conecte o JARVIS ao Supabase para manter o histórico da IA e as configurações salvas na nuvem.
          </p>

          <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
            <div className="settings-fields" style={{ flex: '1 1 300px' }}>
              <label className="field-label">Supabase Project URL</label>
              <input
                className="settings-input"
                value={aiConfig.supabaseUrl || ''}
                onChange={e => updateConfig('supabaseUrl', e.target.value)}
                placeholder="https://xyz.supabase.co"
              />
            </div>
            <div className="settings-fields" style={{ flex: '1 1 300px' }}>
              <label className="field-label">Supabase Anon Key</label>
              <div className="input-row">
                <input
                  className="settings-input"
                  type={showKey ? 'text' : 'password'}
                  value={aiConfig.supabaseKey || ''}
                  onChange={e => updateConfig('supabaseKey', e.target.value)}
                  placeholder="eyJhbGciOiJIUzI1NiIsIn..."
                />
              </div>
            </div>
          </div>
          
          <button className={`save-btn ${saved ? 'saved' : ''}`} onClick={handleSave} style={{ marginTop: '15px' }}>
             {saved ? <><Check size={16} /> Configurações Salvas!</> : 'Salvar Banco de Dados'}
          </button>
        </div>

        {/* Integrações futuras */}
        <div className="glass-panel settings-card" style={{ gridColumn: '1 / -1' }}>
          <h3 className="settings-section-title"><Globe size={18} /> Integrações Planejadas</h3>
          <div className="integrations-grid">
            {integrations.map((intg, i) => (
              <div key={i} className="integration-chip">
                <span>{intg.icon}</span> {intg.name}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
