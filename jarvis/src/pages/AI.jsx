import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, Loader, Trash2, Sparkles, Settings } from 'lucide-react';
import { sendMessageToAI, getAIConfig, isAIConfigured, PROVIDERS } from '../services/ai';
import { useNavigate } from 'react-router-dom';
import './PageStyles.css';
import './AI.css';

const AI = () => {
  const navigate = useNavigate();
  const config = getAIConfig();
  const providerDef = PROVIDERS.find(p => p.id === config.provider) || PROVIDERS[0];
  const aiReady = isAIConfigured(config);
  const defaultInitialMessage = {
    role: 'jarvis',
    content: 'Olá, senhor. Sou o módulo de IA do JARVIS. ' +
      (aiReady
        ? `Conectado via **${providerDef.name}**. Como posso ajudá-lo?`
        : 'Configure a API Key em **Configurações** para ativar o chat com IA real.')
  };

  const [messages, setMessages] = useState(() => {
    const saved = localStorage.getItem('jarvis_ai_history');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [defaultInitialMessage];
      }
    }
    return [defaultInitialMessage];
  });

  useEffect(() => {
    localStorage.setItem('jarvis_ai_history', JSON.stringify(messages));
  }, [messages]);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Histórico no formato da API (role: user/assistant)
  const getHistory = () =>
    messages
      .filter(m => m.role !== 'jarvis' || messages.indexOf(m) !== 0) // ignora msg inicial
      .map(m => ({
        role: m.role === 'jarvis' ? 'assistant' : 'user',
        content: m.content,
      }));

  const handleSend = async () => {
    const text = input.trim();
    if (!text || loading) return;

    setInput('');
    setError('');
    setMessages(prev => [...prev, { role: 'user', content: text }]);
    setLoading(true);

    try {
      const history = getHistory();
      const reply = await sendMessageToAI(text, history);
      setMessages(prev => [...prev, { role: 'jarvis', content: reply }]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    const defaultInitialMessage = {
      role: 'jarvis',
      content: 'Histórico limpo. Como posso ajudá-lo?'
    };
    setMessages([defaultInitialMessage]);
    localStorage.setItem('jarvis_ai_history', JSON.stringify([defaultInitialMessage]));
    setError('');
  };

  const renderContent = (text) => {
    // Markdown simples: **negrito**
    return text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  };

  return (
    <div className="page-wrapper ai-page">
      <div className="ai-header">
        <div>
          <h2 className="page-title text-gradient">🤖 Inteligência Artificial</h2>
          <p className="page-subtitle">
            Provedor ativo:&nbsp;
            <span style={{ color: providerDef.color, fontWeight: '600' }}>
              {providerDef.icon} {providerDef.name}
            </span>
            &nbsp;·&nbsp;
            <span style={{ color: 'var(--color-text-secondary)', fontSize: '13px' }}>
              Modelo: {config.model || providerDef.models[0]}
            </span>
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="ai-icon-btn" onClick={handleClear} title="Limpar conversa">
            <Trash2 size={18} />
          </button>
          <button className="ai-icon-btn" onClick={() => navigate('/settings')} title="Configurações de IA">
            <Settings size={18} />
          </button>
        </div>
      </div>

      <div className="ai-layout">
        {/* Chat principal */}
        <div className="chat-panel glass-panel">
          <div className="chat-messages" id="chat-messages">
            {messages.map((msg, i) => (
              <div key={i} className={`message ${msg.role}`}>
                {msg.role === 'jarvis' && (
                  <div className="avatar-icon">
                    <Bot size={16} />
                  </div>
                )}
                <div
                  className="message-bubble"
                  dangerouslySetInnerHTML={{ __html: renderContent(msg.content) }}
                />
              </div>
            ))}
            {loading && (
              <div className="message jarvis">
                <div className="avatar-icon"><Bot size={16} /></div>
                <div className="message-bubble typing">
                  <span></span><span></span><span></span>
                </div>
              </div>
            )}
            {error && (
              <div className="ai-error">⚠ {error}</div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="chat-input-area">
            <input
              className="chat-input"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()}
              placeholder="Pergunte algo ao JARVIS... (Enter para enviar)"
              disabled={loading}
            />
            <button className="send-button" onClick={handleSend} disabled={loading}>
              {loading ? <Loader size={18} className="spin" /> : <Send size={18} />}
            </button>
          </div>
        </div>

        {/* Painel lateral */}
        <div className="ai-sidebar">
          {/* Sugestões de perguntas */}
          <div className="glass-panel" style={{ padding: '20px' }}>
            <h3 style={{ color: 'var(--color-primary)', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px' }}>
              <Sparkles size={16} /> Sugestões
            </h3>
            {[
              'Qual é a previsão do tempo?',
              'Crie uma rotina matinal automática',
              'Quais dispositivos posso controlar?',
              'Me explique o MQTT',
              'Como integrar um ESP32?',
              'Quais câmeras ONVIF recomendar?',
            ].map((q, i) => (
              <div key={i} className="suggestion-item" onClick={() => { setInput(q); }}>
                {q}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AI;
