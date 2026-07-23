import 'regenerator-runtime/runtime';
import { useContext, useEffect, useCallback } from 'react';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
import { JarvisContext } from '../context/JarvisContext';
import { sendMessageToAI } from '../services/ai';

export const useSpeech = () => {
  const { setLastCommand, addNotification, toggleDevice, setIsListening, setDevices } = useContext(JarvisContext);

  const { transcript, listening, resetTranscript, browserSupportsSpeechRecognition } = useSpeechRecognition();

  // Sincroniza o estado do context com o estado real do reconhecimento
  useEffect(() => {
    setIsListening(listening);
  }, [listening, setIsListening]);

  const speak = useCallback((text) => {
    if (!text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'pt-BR';
    utterance.pitch = 0.9;
    utterance.rate = 1.05;

    const voices = window.speechSynthesis.getVoices();
    const ptVoice = voices.find(v => v.lang.startsWith('pt'));
    if (ptVoice) utterance.voice = ptVoice;

    window.speechSynthesis.speak(utterance);
  }, []);

  const processCommand = useCallback(async (command) => {
    setLastCommand(command);

    if (command.includes('acender luz da sala') || command.includes('ligar luz da sala')) {
      toggleDevice('lights', 'livingRoom');
      speak('Luzes da sala acesas, senhor.');
      addNotification('🔆 Luz da sala acesa por comando de voz', 'success');

    } else if (command.includes('apagar') && command.includes('sala')) {
      toggleDevice('lights', 'livingRoom');
      speak('Luzes da sala apagadas.');
      addNotification('💡 Luz da sala apagada', 'info');

    } else if (command.includes('apagar') && command.includes('cozinha')) {
      toggleDevice('lights', 'kitchen');
      speak('Luzes da cozinha apagadas.');
      addNotification('💡 Luz da cozinha apagada', 'info');

    } else if (command.includes('acender') && command.includes('cozinha')) {
      toggleDevice('lights', 'kitchen');
      speak('Luzes da cozinha acesas.');
      addNotification('🔆 Luz da cozinha acesa', 'success');

    } else if (command.includes('desligar todas as luzes') || command.includes('apagar tudo')) {
      setDevices(prev => ({
        ...prev,
        lights: {
          ...prev.lights,
          livingRoom: false,
          kitchen: false,
          bedroom: false,
          garage: false,
        },
      }));
      speak('Desligando todas as luzes, senhor.');
      addNotification('💡 Todas as luzes desligadas', 'warning');

    } else if (command.includes('ligar ventilador')) {
      toggleDevice('fans', 'livingRoom');
      speak('Ventilador ligado, senhor.');
      addNotification('🌀 Ventilador ligado', 'success');

    } else if (command.includes('desligar ventilador')) {
      toggleDevice('fans', 'livingRoom');
      speak('Ventilador desligado.');
      addNotification('🌀 Ventilador desligado', 'info');

    } else if (command.includes('ligar televisão') || command.includes('ligar tv')) {
      toggleDevice('tvs', 'livingRoom');
      speak('Televisão da sala ligada.');
      addNotification('📺 TV ligada', 'success');

    } else if (command.includes('desligar televisão') || command.includes('desligar tv')) {
      toggleDevice('tvs', 'livingRoom');
      speak('Televisão desligada.');
      addNotification('📺 TV desligada', 'info');

    } else if (command.includes('previsão do tempo') || command.includes('clima') || command.includes('temperatura')) {
      speak('A temperatura atual é de 24 graus Celsius. Céu parcialmente nublado com possibilidade de chuva à tarde.');

    } else if (command.includes('tocar música') || command.includes('ligar música')) {
      speak('Iniciando reprodução de mídia, senhor.');
      addNotification('🎵 Música iniciada por comando de voz', 'info');

    } else if (command.includes('ligar modo noturno') || command.includes('modo noite')) {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('jarvis_theme', 'dark');
      speak('Modo noturno ativado. Boa noite, senhor.');
      addNotification('🌙 Modo noturno ativado', 'info');

    } else if (command.includes('mostrar câmeras') || command.includes('abrir câmera')) {
      speak('Redirecionando para o painel de câmeras.');
      addNotification('📷 Câmeras ativadas por comando', 'info');

    } else if (command.includes('iniciar automação')) {
      speak('Automação iniciada com sucesso.');
      addNotification('⚙ Automação iniciada', 'success');

    } else {
      // Integração com API da IA para qualquer outra pergunta
      try {
        const response = await sendMessageToAI(command);
        // Remover markdown para a síntese de voz ficar mais limpa
        const cleanResponse = response.replace(/[#*`_]/g, '');
        speak(cleanResponse);
        addNotification('🤖 Resposta da IA via voz', 'info');
      } catch (err) {
        console.error('Erro na IA:', err);
        if (err.message && err.message.includes('API Key')) {
          speak(`Desculpe senhor. A ${err.message}`);
          addNotification('🔑 API Key não configurada', 'error');
        } else {
          speak('Não consegui me conectar aos servidores de inteligência artificial, senhor.');
          addNotification(`Falha na IA: ${err.message}`, 'error');
        }
      }
    }
  }, [toggleDevice, addNotification, setLastCommand, setDevices, speak]);

  // Processa o transcript quando ele muda
  useEffect(() => {
    if (!transcript) return;
    const lower = transcript.toLowerCase();
    if (lower.includes('jarvis')) {
      processCommand(lower);
      resetTranscript();
    }
  }, [transcript, processCommand, resetTranscript]);

  const startListening = useCallback(() => {
    if (!browserSupportsSpeechRecognition) {
      alert('Seu navegador não suporta reconhecimento de voz. Use Chrome ou Edge.');
      return;
    }
    SpeechRecognition.startListening({ continuous: true, language: 'pt-BR' });
  }, [browserSupportsSpeechRecognition]);

  const stopListening = useCallback(() => {
    SpeechRecognition.stopListening();
  }, []);

  const toggleListening = useCallback(() => {
    if (listening) {
      stopListening();
    } else {
      startListening();
    }
  }, [listening, startListening, stopListening]);

  return {
    speak,
    processCommand,
    isListening: listening,
    transcript,
    toggleListening,
    startListening,
    stopListening,
    browserSupportsSpeechRecognition,
    setIsListening: toggleListening,
  };
};
