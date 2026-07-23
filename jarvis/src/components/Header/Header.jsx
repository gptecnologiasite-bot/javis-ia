import React, { useContext } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Mic, MicOff, Bell, Moon, Sun } from 'lucide-react';
import { ThemeContext } from '../../context/ThemeContext';
import { useSpeech } from '../../hooks/useSpeech';
import './Header.css';

const PAGE_TITLES = {
  '/':          '🏠 Dashboard',
  '/voice':     '🎤 Comandos de Voz',
  '/ai':        '🤖 Inteligência Artificial',
  '/cameras':   '📷 Câmeras IP',
  '/devices':   '🔌 Dispositivos',
  '/lights':    '💡 Iluminação',
  '/weather':   '🌡 Clima',
  '/network':   '🛰 Rede',
  '/security':  '🔒 Segurança',
  '/logs':      '📜 Logs',
  '/settings':  '⚙ Configurações',
  '/about':     'ℹ Sobre',
};

const Header = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useContext(ThemeContext);
  const { isListening, toggleListening, browserSupportsSpeechRecognition } = useSpeech();

  const title = PAGE_TITLES[location.pathname] || 'JARVIS';

  return (
    <header className="header">
      <h2 className="header-title">{title}</h2>

      <div className="header-actions">
        <button className="icon-button" onClick={toggleTheme} title="Alternar Tema">
          {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
        </button>

        <button className="icon-button" onClick={() => navigate('/logs')} title="Notificações / Logs">
          <Bell size={20} />
        </button>

        <button
          className={`icon-button mic-button ${isListening ? 'listening' : ''}`}
          onClick={toggleListening}
          title={
            !browserSupportsSpeechRecognition
              ? 'Navegador não suporta voz (use Chrome/Edge)'
              : isListening ? 'Parar escuta do JARVIS' : 'Ativar JARVIS por Voz'
          }
          disabled={!browserSupportsSpeechRecognition}
        >
          {isListening ? <Mic size={22} /> : <MicOff size={22} />}
        </button>
      </div>
    </header>
  );
};

export default Header;
