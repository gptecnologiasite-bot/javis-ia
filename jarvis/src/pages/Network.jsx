import React, { useState, useEffect, useRef } from 'react';
import { useNetwork } from '../hooks/useNetwork';
import { Wifi, WifiOff, Activity, Server, Smartphone, Search, Loader, Plus, Tv, Camera, Router } from 'lucide-react';
import './PageStyles.css';

const typeIcons = {
  tv:       '📺',
  router:   '📡',
  camera:   '📷',
  pc:       '💻',
  smartphone: '📱',
  server:   '🖥️',
  printer:  '🖨️',
  iot:      '⚡',
  unknown:  '❓',
};

const Network = () => {
  const { isOnline, latency, speed } = useNetwork();
  const [devices, setDevices] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanLog, setScanLog] = useState('');
  const [manualIp, setManualIp] = useState('');
  const [subnet, setSubnet] = useState('192.168.1');
  const [backendOnline, setBackendOnline] = useState(false);
  const eventSourceRef = useRef(null);

  // Guarda a URL base que funcionou para reutilizar
  const [apiBase, setApiBase] = useState('/api');

  // Detecta backend via proxy Vite ou direto na porta 3001
  useEffect(() => {
    const tryConnect = async () => {
      const candidates = [
        { base: '/api', url: '/api/localip' },
        { base: 'http://localhost:3001/api', url: 'http://localhost:3001/api/localip' },
      ];
      for (const { base, url } of candidates) {
        try {
          const r = await fetch(url, { signal: AbortSignal.timeout(3000) });
          if (r.ok) {
            const data = await r.json();
            setSubnet(data.subnet);
            setBackendOnline(true);
            setApiBase(base);
            setScanLog(`Backend ativo! Rede: ${data.subnet}.0/24 | IP: ${data.localIp}`);
            return;
          }
        } catch { /* tenta próximo */ }
      }
      setBackendOnline(false);
      setScanLog('Backend offline. Reinicie com: npm run dev');
    };
    tryConnect();
  }, []);

  // Fecha SSE ao sair da página
  useEffect(() => {
    return () => {
      if (eventSourceRef.current) eventSourceRef.current.close();
    };
  }, []);

  const handleScanNetwork = () => {
    if (!backendOnline) {
      setScanLog('Backend offline! Reinicie o projeto com: npm run dev');
      return;
    }

    setIsScanning(true);
    setScanProgress(0);
    setDevices([]);
    setScanLog(`Iniciando scan da rede ${subnet}.0/24 ...`);

    // Fecha conexao anterior se houver
    if (eventSourceRef.current) eventSourceRef.current.close();

    // Usa SSE para receber resultados em tempo real do backend
    const es = new EventSource(`${apiBase}/scan?subnet=${subnet}`);
    eventSourceRef.current = es;

    es.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type === 'found') {
        setDevices(prev => {
          if (prev.some(d => d.ip === data.device.ip)) return prev;
          return [...prev, data.device];
        });
        setScanLog(`Encontrado: ${data.device.ip} → ${data.device.name}`);
      } else if (data.type === 'progress') {
        setScanProgress(data.percent);
        setScanLog(`Escaneando... ${data.scanned}/254 IPs verificados (${data.percent}%)`);
      } else if (data.type === 'done') {
        setIsScanning(false);
        setScanProgress(100);
        es.close();
      }
    };

    es.onerror = () => {
      setScanLog('Erro de conexao com o backend. Verifique se o scanner esta rodando.');
      setIsScanning(false);
      es.close();
    };
  };

  const handlePingIp = async () => {
    if (!manualIp.trim()) return;
    const ip = manualIp.trim();
    setScanLog(`Verificando ${ip}...`);

    try {
      const res = await fetch(`${apiBase}/ping?ip=${ip}`);
      const data = await res.json();
      if (data.alive) {
        setDevices(prev => prev.some(d => d.ip === ip) ? prev : [...prev, { ...data, online: true, mac: '--' }]);
        setScanLog(`${ip} esta online! Tipo: ${data.name} | Portas: ${data.ports.join(', ')}`);
      } else {
        setScanLog(`${ip} nao respondeu em nenhuma porta conhecida.`);
      }
    } catch {
      setScanLog('Erro ao verificar IP. Backend offline?');
    }
    setManualIp('');
  };

  return (
    <div className="page-wrapper">
      <h2 className="page-title text-gradient">🛰 Rede Wi-Fi</h2>
      <p className="page-subtitle">Scanner real de dispositivos na rede local via TCP.</p>

      {/* Cards de Status */}
      <div className="card-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: '25px' }}>
        <div className="glass-panel" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '10px' }}>
            {isOnline ? <Wifi size={24} style={{ color: 'var(--color-success)' }} /> : <WifiOff size={24} style={{ color: 'var(--color-danger)' }} />}
            <h3>Internet</h3>
          </div>
          <p style={{ fontSize: '28px', fontWeight: '700', color: isOnline ? 'var(--color-success)' : 'var(--color-danger)' }}>
            {isOnline ? 'Online' : 'Offline'}
          </p>
        </div>
        <div className="glass-panel" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '10px' }}>
            <Activity size={24} style={{ color: 'var(--color-primary)' }} />
            <h3>Latencia</h3>
          </div>
          <p style={{ fontSize: '28px', fontWeight: '700', color: 'var(--color-primary)' }}>{latency} ms</p>
        </div>
        <div className="glass-panel" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '10px' }}>
            <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: backendOnline ? 'var(--color-success)' : 'var(--color-danger)', boxShadow: backendOnline ? '0 0 8px var(--color-success)' : 'none' }} />
            <h3>Scanner API</h3>
          </div>
          <p style={{ fontSize: '18px', fontWeight: '700', color: backendOnline ? 'var(--color-success)' : 'var(--color-danger)' }}>
            {backendOnline ? `Online • ${subnet}.0/24` : 'Offline'}
          </p>
        </div>
      </div>

      {/* Aviso backend offline */}
      {!backendOnline && (
        <div className="glass-panel" style={{ padding: '20px', marginBottom: '25px', borderColor: 'var(--color-danger)', border: '1px solid' }}>
          <h3 style={{ color: 'var(--color-danger)', marginBottom: '10px' }}>⚠️ Backend de Scan Offline</h3>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '14px', marginBottom: '12px' }}>
            Para detectar TVs, celulares e outros dispositivos reais na rede, o servidor de scan precisa estar rodando.
          </p>
          <p style={{ color: 'var(--color-primary)', fontSize: '13px', fontFamily: 'monospace', background: 'rgba(0,243,255,0.05)', padding: '10px', borderRadius: '8px' }}>
            Abra um novo terminal na pasta <strong>jarvis</strong> e execute:<br />
            <strong>npm run dev</strong>
          </p>
        </div>
      )}

      {/* Painel Scanner */}
      <div className="glass-panel" style={{ padding: '25px', marginBottom: '25px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '15px', marginBottom: '15px' }}>
          <h3 style={{ color: 'var(--color-primary)', display: 'flex', alignItems: 'center', gap: '10px', margin: 0 }}>
            <Search size={20} /> Scanner TCP de Rede Local
          </h3>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <input
                type="text"
                className="settings-input"
                style={{ maxWidth: '140px', fontSize: '13px' }}
                placeholder="Sub-rede ex: 192.168.1"
                value={subnet}
                onChange={e => setSubnet(e.target.value)}
              />
            </div>
            <button
              className="save-btn"
              style={{ width: 'auto', padding: '10px 20px', marginTop: 0, display: 'flex', alignItems: 'center', gap: '8px' }}
              onClick={handleScanNetwork}
              disabled={isScanning}
            >
              {isScanning
                ? <><Loader size={16} style={{ animation: 'spin 1s linear infinite' }} /> {scanProgress}%</>
                : '📡 Escanear Rede'}
            </button>
          </div>
        </div>

        <p style={{ color: 'var(--color-text-secondary)', fontSize: '13px', marginBottom: '15px' }}>
          Scan TCP real — detecta Smart TVs (Samsung/LG/Sony), Chromecasts, celulares, cameras IP, roteadores e IoT pelas portas abertas.
        </p>

        {/* Campo IP manual */}
        <div style={{ display: 'flex', gap: '10px', marginBottom: '12px' }}>
          <input
            type="text"
            className="settings-input"
            style={{ maxWidth: '260px' }}
            placeholder="Verificar IP especifico: ex 192.168.1.50"
            value={manualIp}
            onChange={e => setManualIp(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handlePingIp()}
          />
          <button
            className="save-btn"
            style={{ width: 'auto', padding: '0 18px', marginTop: 0, display: 'flex', alignItems: 'center', gap: '6px' }}
            onClick={handlePingIp}
          >
            <Plus size={15} /> Verificar IP
          </button>
        </div>

        {/* Log */}
        {scanLog && (
          <p style={{
            color: scanLog.includes('Encontrado') || scanLog.includes('online!') || scanLog.includes('detectado') ? 'var(--color-success)'
              : scanLog.includes('offline') || scanLog.includes('nao respondeu') || scanLog.includes('Erro') ? 'var(--color-danger)'
              : 'var(--color-primary)',
            fontSize: '12px', fontFamily: 'monospace', marginBottom: '8px', lineHeight: '1.5'
          }}>
            {isScanning ? '🔍 ' : ''}{scanLog}
          </p>
        )}

        {/* Barra de progresso */}
        {isScanning && (
          <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden' }}>
            <div style={{ width: `${scanProgress}%`, height: '100%', background: 'linear-gradient(90deg, var(--color-primary), var(--color-secondary))', transition: 'width 0.3s ease' }} />
          </div>
        )}
      </div>

      {/* Tabela de dispositivos */}
      <div className="glass-panel" style={{ padding: '20px' }}>
        <h3 style={{ color: 'var(--color-primary)', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Smartphone size={18} /> Dispositivos Encontrados ({devices.length})
        </h3>

        {devices.length === 0 && !isScanning ? (
          <p style={{ textAlign: 'center', color: 'var(--color-text-secondary)', fontSize: '13px', padding: '30px' }}>
            {backendOnline ? 'Clique em "Escanear Rede" para descobrir dispositivos.' : 'Inicie o backend para habilitar o scan.'}
          </p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(0,243,255,0.15)' }}>
                {['', 'Tipo', 'Dispositivo', 'IP', 'Portas Abertas'].map(h => (
                  <th key={h} style={{ padding: '10px', textAlign: 'left', color: 'var(--color-text-secondary)', fontSize: '12px', fontWeight: '500', textTransform: 'uppercase' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {devices.map((d) => (
                <tr key={d.ip} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', animation: 'fadeIn 0.3s ease' }}>
                  <td style={{ padding: '12px 10px' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--color-success)', boxShadow: '0 0 6px var(--color-success)' }} />
                  </td>
                  <td style={{ padding: '12px 10px', fontSize: '20px' }}>{typeIcons[d.type] || '❓'}</td>
                  <td style={{ padding: '12px 10px', fontSize: '14px', fontWeight: '500' }}>{d.name}</td>
                  <td style={{ padding: '12px 10px', fontSize: '14px', color: 'var(--color-primary)', fontFamily: 'monospace' }}>{d.ip}</td>
                  <td style={{ padding: '12px 10px', fontSize: '12px', color: 'var(--color-text-secondary)', fontFamily: 'monospace' }}>
                    {d.ports && d.ports.length > 0
                      ? d.ports.map(p => (
                        <span key={p} style={{ background: 'rgba(0,243,255,0.08)', padding: '2px 6px', borderRadius: '4px', border: '1px solid rgba(0,243,255,0.15)', marginRight: '4px', fontSize: '11px' }}>{p}</span>
                      ))
                      : '--'
                    }
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default Network;
