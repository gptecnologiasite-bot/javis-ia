import 'regenerator-runtime/runtime';
import React, { useState, useContext } from 'react';
import { useSpeech } from '../hooks/useSpeech';
import { JarvisContext } from '../context/JarvisContext';
import { Mic, MicOff, Volume2, ChevronRight, AlertCircle, Radio } from 'lucide-react';
import './PageStyles.css';
import './Voice.css';

const COMMANDS = [
  'Jarvis, acender luz da sala',
  'Jarvis, apagar cozinha',
  'Jarvis, ligar ventilador',
  'Jarvis, desligar televisão',
  'Jarvis, qual é a previsão do tempo?',
  'Jarvis, ligar modo noturno',
  'Jarvis, desligar todas as luzes',
  'Jarvis, tocar música',
  'Jarvis, mostrar câmeras',
  'Jarvis, iniciar automação',
];

const Voice = () => {
  const { isListening, toggleListening, speak, processCommand, transcript, browserSupportsSpeechRecognition } = useSpeech();
  const { lastCommand } = useContext(JarvisContext);
  const [testText, setTestText] = useState('');
  const [textCommand, setTextCommand] = useState('');

  return (
    <div className="page-wrapper">
      <h2 className="page-title text-gradient">🎤 Comandos de Voz</h2>
      <p className="page-subtitle">Motor de reconhecimento em Português Brasileiro — powered by react-speech-recognition.</p>

      {!browserSupportsSpeechRecognition && (
        <div className="ai-error" style={{ marginBottom: '20px' }}>
          ⚠ Seu navegador não suporta reconhecimento de voz. Use <strong>Google Chrome</strong> ou <strong>Microsoft Edge</strong>.
        </div>
      )}

      <div className="voice-grid">
        {/* Botão principal */}
        <div className="voice-main-card glass-panel">
          <button
            className={`big-mic-button ${isListening ? 'listening' : ''}`}
            onClick={toggleListening}
            disabled={!browserSupportsSpeechRecognition}
          >
            {isListening ? <Mic size={48} /> : <MicOff size={48} />}
          </button>

          <h3>{isListening ? 'JARVIS Ouvindo...' : 'JARVIS Inativo'}</h3>

          <p className="status-text">
            {isListening
              ? 'Diga "Jarvis" seguido de um comando'
              : 'Clique no microfone para ativar o modo de escuta'}
          </p>

          {/* Transcrição em tempo real */}
          {isListening && transcript && (
            <div className="transcript-box">
              <Radio size={14} style={{ color: 'var(--color-danger)', flexShrink: 0 }} />
              <span>{transcript}</span>
            </div>
          )}

          {lastCommand && (
            <div className="last-command">
              <AlertCircle size={14} />
              <span>Último: <strong>{lastCommand}</strong></span>
            </div>
          )}
        </div>

        {/* Interação de Texto e Voz */}
        <div className="glass-panel" style={{ padding: '25px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
          
          <h3 style={{ color: 'var(--color-primary)' }}>⌨ Enviar Comando por Texto</h3>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '14px' }}>Digite um comando para o JARVIS processar e enviar para a IA:</p>
          <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
            <input
              className="settings-input"
              value={textCommand}
              onChange={e => setTextCommand(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  processCommand(textCommand.toLowerCase());
                  setTextCommand('');
                }
              }}
              placeholder="Ex: apagar luz da sala... ou qual a capital do Brasil?"
            />
            <button className="speak-btn" onClick={() => {
              processCommand(textCommand.toLowerCase());
              setTextCommand('');
            }}>
              Enviar
            </button>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid rgba(255,255,255,0.1)' }} />

          <h3 style={{ color: 'var(--color-primary)', marginTop: '10px' }}>🔊 Testar Síntese de Voz</h3>
          <textarea
            className="voice-textarea"
            rows={3}
            value={testText}
            onChange={e => setTestText(e.target.value)}
            placeholder="Ex: Sistemas de segurança ativados, senhor..."
          />
          <button className="speak-btn" onClick={() => speak(testText || 'JARVIS online. Todos os sistemas operacionais, senhor.')}>
            <Volume2 size={18} /> Falar
          </button>
        </div>

        {/* Comandos disponíveis */}
        <div className="commands-card glass-panel">
          <h3 style={{ color: 'var(--color-primary)', marginBottom: '15px' }}>📋 Comandos Disponíveis</h3>
          <div className="commands-list">
            {COMMANDS.map((cmd, i) => (
              <div
                key={i}
                className="command-item"
                onClick={() => speak(cmd)}
                title="Clique para ouvir o JARVIS falar este comando"
              >
                <ChevronRight size={14} />
                <span>{cmd}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Voice;
