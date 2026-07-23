import React, { useContext, useState, useEffect, useRef } from 'react';
import { JarvisContext } from '../context/JarvisContext';
import { Tv, Fan, Thermometer, Zap, Power, MonitorPlay, Search, Loader, RefreshCw, WifiOff, Volume2, VolumeX, Home, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, CornerDownLeft, Undo2, Play } from 'lucide-react';
import './PageStyles.css';

const typeIcons = {
  tv:         '📺',
  router:     '📡',
  camera:     '📷',
  pc:         '💻',
  smartphone: '📱',
  server:     '🖥️',
  printer:    '🖨️',
  iot:        '⚡',
  speaker:    '🔊',
  unknown:    '❓',
};

const typeLabels = {
  tv:         'Smart TV',
  router:     'Roteador',
  camera:     'Câmera IP',
  pc:         'Computador',
  smartphone: 'Celular',
  server:     'Servidor',
  printer:    'Impressora',
  iot:        'IoT',
  speaker:    'Alto-falante',
  unknown:    'Desconhecido',
};

const Devices = () => {
  const { devices, toggleDevice, addNotification } = useContext(JarvisContext);

  // --- Smart TV manual connection (existing) ---
  const [tvIp, setTvIp] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectedTv, setConnectedTv] = useState(() => {
    try {
      const saved = localStorage.getItem('jarvis_tv_config');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // --- Network devices (NEW) ---
  const [networkDevices, setNetworkDevices] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [backendOnline, setBackendOnline] = useState(false);
  const [subnet, setSubnet] = useState('192.168.1');
  const [apiBase, setApiBase] = useState('/api');
  const [scanLog, setScanLog] = useState('');
  const [hasScanned, setHasScanned] = useState(false);
  const eventSourceRef = useRef(null);

  // Detecta backend e inicia auto-scan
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
            setScanLog(`Backend ativo! Rede: ${data.subnet}.0/24`);
            // Auto-scan ao detectar o backend
            startScan(base, data.subnet);
            return;
          }
        } catch { /* tenta próximo */ }
      }
      setBackendOnline(false);
      setScanLog('Backend offline. Reinicie com: npm run dev');
    };
    tryConnect();

    return () => {
      if (eventSourceRef.current) eventSourceRef.current.close();
    };
  }, []);

  const startScan = (base, scanSubnet) => {
    const effectiveBase = base || apiBase;
    const effectiveSubnet = scanSubnet || subnet;

    if (!backendOnline && !base) {
      setScanLog('Backend offline! Reinicie com: npm run dev');
      return;
    }

    setIsScanning(true);
    setScanProgress(0);
    setNetworkDevices([]);
    setHasScanned(true);
    setScanLog(`Escaneando rede ${effectiveSubnet}.0/24 ...`);

    if (eventSourceRef.current) eventSourceRef.current.close();

    const es = new EventSource(`${effectiveBase}/scan?subnet=${effectiveSubnet}`);
    eventSourceRef.current = es;

    es.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type === 'found') {
        setNetworkDevices(prev => {
          if (prev.some(d => d.ip === data.device.ip)) return prev;
          return [...prev, data.device];
        });
        setScanLog(`Encontrado: ${data.device.ip} → ${data.device.name}`);
      } else if (data.type === 'progress') {
        setScanProgress(data.percent);
        setScanLog(`Escaneando... ${data.scanned}/254 IPs (${data.percent}%)`);
      } else if (data.type === 'done') {
        setIsScanning(false);
        setScanProgress(100);
        setScanLog('Scan concluído!');
        es.close();
      }
    };

    es.onerror = () => {
      setScanLog('Erro de conexão com o backend.');
      setIsScanning(false);
      es.close();
    };
  };

  // --- Smart TV handlers (existing) ---
  const handleConnectTv = async (ipToConnect = tvIp) => {
    if (!ipToConnect.match(/^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/)) {
      addNotification('IP inválido! Digite um formato como 192.168.0.100', 'error');
      return;
    }

    setIsConnecting(true);
    addNotification(`Procurando TV em ${ipToConnect}...`, 'info');

    try {
      const res = await fetch(`${apiBase}/ping?ip=${ipToConnect}`);
      if (!res.ok) throw new Error('Backend offline');

      const data = await res.json();
      if (!data.alive) {
        addNotification(`Nenhum dispositivo respondeu no IP ${ipToConnect}.`, 'error');
        return;
      }

      const newTv = {
        ip: ipToConnect,
        name: data.name || 'Smart TV',
        type: data.type || 'tv',
        status: 'online',
        ports: data.ports || [],
      };
      setConnectedTv(newTv);
      localStorage.setItem('jarvis_tv_config', JSON.stringify(newTv));
      addNotification(`Smart TV detectada: ${newTv.name} (${ipToConnect})`, 'success');
      setTvIp('');
    } catch {
      addNotification('Backend offline. Reinicie com npm run dev para habilitar o scan.', 'error');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnectTv = () => {
    setConnectedTv(null);
    localStorage.removeItem('jarvis_tv_config');
    addNotification('TV desconectada.', 'info');
  };

  // Envia comando para a TV Samsung
  const handleSendTvCommand = async (key) => {
    if (!connectedTv) return;
    try {
      const res = await fetch(`${apiBase}/tv/command`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ip: connectedTv.ip, key })
      });
      if (!res.ok) throw new Error('Erro ao enviar');
      addNotification(`Comando enviado: ${key}`, 'info');
    } catch (err) {
      addNotification('Falha ao enviar o comando. Certifique-se que a TV está ligada e você permitiu a conexão.', 'error');
    }
  };

  const deviceList = [
    { key: 'tv-living', id: 'livingRoom', category: 'tvs', name: 'TV Sala (Simulada)', icon: Tv, state: devices.tvs.livingRoom },
    { key: 'fan-living', id: 'livingRoom', category: 'fans', name: 'Ventilador Teto', icon: Fan, state: devices.fans.livingRoom },
    { key: 'ac-living', id: 'livingRoom', category: 'ac', name: 'Ar Condicionado', icon: Thermometer, state: devices.ac.livingRoom, extra: '24°C' },
    { key: 'socket1', id: 'socket1', category: 'sockets', name: 'Tomada PC', icon: Zap, state: devices.sockets?.socket1 ?? false },
  ];

  // Componente interno para o botão do controle
  const RemoteBtn = ({ icon: Icon, action, label, primary }) => (
    <button 
      onClick={() => handleSendTvCommand(action)}
      title={label}
      style={{
        background: primary ? 'rgba(0, 243, 255, 0.15)' : 'rgba(255,255,255,0.05)',
        border: `1px solid ${primary ? 'var(--color-primary)' : 'rgba(255,255,255,0.1)'}`,
        color: primary ? 'var(--color-primary)' : '#fff',
        borderRadius: '50%',
        width: '50px',
        height: '50px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        transition: 'all 0.2s',
      }}
      onMouseEnter={(e) => e.currentTarget.style.background = primary ? 'rgba(0, 243, 255, 0.25)' : 'rgba(255,255,255,0.1)'}
      onMouseLeave={(e) => e.currentTarget.style.background = primary ? 'rgba(0, 243, 255, 0.15)' : 'rgba(255,255,255,0.05)'}
      onMouseDown={(e) => e.currentTarget.style.transform = 'scale(0.9)'}
      onMouseUp={(e) => e.currentTarget.style.transform = 'scale(1)'}
    >
      <Icon size={22} />
    </button>
  );

  return (
    <div className="page-wrapper">
      <h2 className="page-title text-gradient">Gerenciador de Dispositivos</h2>
      <p className="page-subtitle">Controle manual dos aparelhos integrados à rede do JARVIS.</p>

      {/* ========== Conectar Smart TV / Controle Remoto ========== */}
      <div className="glass-panel" style={{ padding: '25px', marginBottom: '30px' }}>
        <h3 style={{ color: 'var(--color-primary)', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <MonitorPlay size={20} /> Smart TV - Controle Remoto
        </h3>
        
        {!connectedTv ? (
          <>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '14px', marginBottom: '20px' }}>
              Insira o endereço IP da sua televisão (LG WebOS, Samsung Tizen ou Android TV) para parear com o JARVIS.
            </p>
            <div style={{ display: 'flex', gap: '10px' }}>
              <input
                type="text"
                className="settings-input"
                style={{ maxWidth: '300px' }}
                placeholder="Ex: 192.168.0.100"
                value={tvIp}
                onChange={(e) => setTvIp(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleConnectTv()}
                disabled={isConnecting}
              />
              <button
                className="save-btn"
                style={{ width: 'auto', padding: '0 25px', marginTop: 0 }}
                onClick={() => handleConnectTv()}
                disabled={isConnecting}
              >
                {isConnecting ? 'Verificando...' : 'Conectar IP'}
              </button>
            </div>
          </>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(0,255,136,0.1)', padding: '15px 20px', borderRadius: '10px', border: '1px solid var(--color-success)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'var(--color-success)', boxShadow: '0 0 10px var(--color-success)' }} />
                <div>
                  <strong style={{ color: '#fff', display: 'block' }}>{connectedTv.name}</strong>
                  <span style={{ color: 'var(--color-success)', fontSize: '13px' }}>IP: {connectedTv.ip}</span>
                </div>
              </div>
              <button className="ai-icon-btn" style={{ borderColor: 'var(--color-danger)', color: 'var(--color-danger)' }} onClick={handleDisconnectTv}>
                Desconectar
              </button>
            </div>

            {/* Controle Remoto UI (Samsung) */}
            {connectedTv.name.toLowerCase().includes('samsung') && (
              <div style={{ 
                background: 'rgba(0,0,0,0.3)', padding: '20px', borderRadius: '15px', 
                border: '1px solid rgba(255,255,255,0.05)', width: 'fit-content', margin: '0 auto' 
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', width: '220px' }}>
                  <button onClick={() => handleSendTvCommand('KEY_POWER')} style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer' }}><Power size={24} /></button>
                  <button onClick={() => handleSendTvCommand('KEY_MUTE')} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}><VolumeX size={24} /></button>
                </div>

                {/* D-Pad */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 60px)', gridTemplateRows: 'repeat(3, 60px)', gap: '10px', justifyContent: 'center', marginBottom: '20px' }}>
                  <div />
                  <RemoteBtn icon={ArrowUp} action="KEY_UP" label="Cima" />
                  <div />
                  <RemoteBtn icon={ArrowLeft} action="KEY_LEFT" label="Esquerda" />
                  <RemoteBtn icon={CornerDownLeft} action="KEY_ENTER" label="OK" primary />
                  <RemoteBtn icon={ArrowRight} action="KEY_RIGHT" label="Direita" />
                  <div />
                  <RemoteBtn icon={ArrowDown} action="KEY_DOWN" label="Baixo" />
                  <div />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center' }}>
                  <button onClick={() => handleSendTvCommand('KEY_RETURN')} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px' }}>
                    <Undo2 size={20} /> <span style={{ fontSize: '10px' }}>Voltar</span>
                  </button>
                  <button onClick={() => handleSendTvCommand('KEY_HOME')} style={{ background: 'none', border: 'none', color: 'var(--color-primary)', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px' }}>
                    <Home size={28} />
                  </button>
                  <button onClick={() => handleSendTvCommand('KEY_PLAY')} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px' }}>
                    <Play size={20} /> <span style={{ fontSize: '10px' }}>Play</span>
                  </button>
                </div>

                <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginTop: '25px', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '20px' }}>
                  <button onClick={() => handleSendTvCommand('KEY_VOLDOWN')} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '20px', padding: '10px 20px', color: '#fff', cursor: 'pointer' }}>VOL -</button>
                  <button onClick={() => handleSendTvCommand('KEY_VOLUP')} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '20px', padding: '10px 20px', color: '#fff', cursor: 'pointer' }}>VOL +</button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ========== Aparelhos na Rede (NEW) ========== */}
      <div className="glass-panel" style={{ padding: '25px', marginBottom: '30px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '15px' }}>
          <h3 style={{ color: 'var(--color-primary)', display: 'flex', alignItems: 'center', gap: '10px', margin: 0 }}>
            <Search size={20} /> 📡 Aparelhos na Rede
            {networkDevices.length > 0 && (
              <span style={{
                background: 'rgba(0,243,255,0.15)',
                color: 'var(--color-primary)',
                fontSize: '13px',
                padding: '2px 10px',
                borderRadius: '12px',
                fontWeight: '600',
              }}>
                {networkDevices.length}
              </span>
            )}
          </h3>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {/* Status do backend */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              fontSize: '12px', color: backendOnline ? 'var(--color-success)' : 'var(--color-danger)',
            }}>
              <div style={{
                width: '8px', height: '8px', borderRadius: '50%',
                background: backendOnline ? 'var(--color-success)' : 'var(--color-danger)',
                boxShadow: backendOnline ? '0 0 6px var(--color-success)' : 'none',
              }} />
              {backendOnline ? `API Online • ${subnet}.0/24` : 'API Offline'}
            </div>

            {/* Botão re-scan */}
            <button
              className="save-btn"
              style={{
                width: 'auto', padding: '8px 18px', marginTop: 0,
                display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px',
              }}
              onClick={() => startScan()}
              disabled={isScanning || !backendOnline}
            >
              {isScanning
                ? <><Loader size={14} style={{ animation: 'spin 1s linear infinite' }} /> {scanProgress}%</>
                : <><RefreshCw size={14} /> Re-escanear</>
              }
            </button>
          </div>
        </div>

        <p style={{ color: 'var(--color-text-secondary)', fontSize: '13px', marginBottom: '12px' }}>
          Dispositivos reais detectados na sua rede Wi-Fi e cabeada via scan TCP + SSDP.
        </p>

        {/* Scan log */}
        {scanLog && (
          <p style={{
            color: scanLog.includes('Encontrado') ? 'var(--color-success)'
              : scanLog.includes('offline') || scanLog.includes('Erro') ? 'var(--color-danger)'
              : 'var(--color-primary)',
            fontSize: '12px', fontFamily: 'monospace', marginBottom: '10px',
          }}>
            {isScanning ? '🔍 ' : ''}
            {scanLog}
          </p>
        )}

        {/* Barra de progresso */}
        {isScanning && (
          <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden', marginBottom: '15px' }}>
            <div style={{
              width: `${scanProgress}%`, height: '100%',
              background: 'linear-gradient(90deg, var(--color-primary), var(--color-secondary))',
              transition: 'width 0.3s ease',
            }} />
          </div>
        )}

        {/* Backend offline warning */}
        {!backendOnline && (
          <div style={{
            padding: '15px 20px', borderRadius: '10px', marginBottom: '15px',
            background: 'rgba(255,65,54,0.08)', border: '1px solid rgba(255,65,54,0.3)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <WifiOff size={18} style={{ color: 'var(--color-danger)' }} />
              <strong style={{ color: 'var(--color-danger)', fontSize: '14px' }}>Backend Offline</strong>
            </div>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '13px', margin: 0 }}>
              Para detectar dispositivos reais na rede, o servidor precisa estar rodando.
              Execute <code style={{ color: 'var(--color-primary)' }}>npm run dev</code> na pasta <strong>jarvis</strong>.
            </p>
          </div>
        )}

        {/* Grid de dispositivos de rede */}
        {networkDevices.length > 0 ? (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
            gap: '15px',
          }}>
            {networkDevices.map((dev) => (
              <div key={dev.ip} style={{
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(0,243,255,0.12)',
                borderRadius: '14px',
                padding: '18px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                animation: 'fadeIn 0.4s ease',
                transition: 'border-color 0.3s, transform 0.2s, box-shadow 0.3s',
                cursor: 'default',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'rgba(0,243,255,0.35)';
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 8px 25px rgba(0,243,255,0.08)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'rgba(0,243,255,0.12)';
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
              }}
              >
                {/* Header: icon + status */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '32px' }}>{typeIcons[dev.type] || '❓'}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div style={{
                      width: '8px', height: '8px', borderRadius: '50%',
                      background: 'var(--color-success)',
                      boxShadow: '0 0 6px var(--color-success)',
                    }} />
                    <span style={{ fontSize: '11px', color: 'var(--color-success)', fontWeight: '600' }}>Online</span>
                  </div>
                </div>

                {/* Nome */}
                <div>
                  <p style={{ fontSize: '14px', fontWeight: '600', color: '#fff', margin: '0 0 2px 0' }}>{dev.name}</p>
                  <p style={{ fontSize: '11px', color: 'var(--color-text-secondary)', margin: 0 }}>
                    {typeLabels[dev.type] || 'Desconhecido'}
                    {dev.source ? ` • ${dev.source}` : ''}
                  </p>
                </div>

                {/* IP */}
                <p style={{
                  fontSize: '13px', fontFamily: 'monospace', color: 'var(--color-primary)', margin: 0,
                  background: 'rgba(0,243,255,0.06)', padding: '4px 8px', borderRadius: '6px',
                  display: 'inline-block', width: 'fit-content',
                }}>
                  {dev.ip}
                </p>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  {/* Portas */}
                  {dev.ports && dev.ports.length > 0 ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                      {dev.ports.slice(0, 3).map(p => (
                        <span key={p} style={{
                          background: 'rgba(0,243,255,0.08)',
                          padding: '2px 6px', borderRadius: '4px',
                          border: '1px solid rgba(0,243,255,0.15)',
                          fontSize: '10px', color: 'var(--color-text-secondary)', fontFamily: 'monospace',
                        }}>
                          :{p}
                        </span>
                      ))}
                      {dev.ports.length > 3 && (
                        <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)', padding: '2px 4px' }}>
                          +{dev.ports.length - 3}
                        </span>
                      )}
                    </div>
                  ) : <div />}

                  {/* Botão de conectar rápido para TVs Samsung */}
                  {dev.type === 'tv' && dev.name.toLowerCase().includes('samsung') && !connectedTv && (
                    <button 
                      onClick={() => { setTvIp(dev.ip); handleConnectTv(dev.ip); }}
                      style={{
                        background: 'var(--color-primary)', border: 'none', borderRadius: '4px',
                        padding: '4px 10px', fontSize: '11px', color: '#000', fontWeight: 'bold', cursor: 'pointer'
                      }}
                    >
                      Conectar
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          !isScanning && (
            <p style={{ textAlign: 'center', color: 'var(--color-text-secondary)', fontSize: '13px', padding: '25px 0' }}>
              {hasScanned
                ? 'Nenhum dispositivo encontrado na rede.'
                : backendOnline
                  ? 'Escaneando a rede automaticamente...'
                  : 'Inicie o backend para detectar dispositivos na rede.'}
            </p>
          )
        )}
      </div>

      {/* ========== Dispositivos Simulados (existing) ========== */}
      <h3 style={{ color: 'var(--color-text-secondary)', fontSize: '14px', fontWeight: '500', marginBottom: '15px', textTransform: 'uppercase', letterSpacing: '1px' }}>
        ⚙️ Dispositivos Manuais
      </h3>
      <div className="card-grid">
        {deviceList.map((dev) => (
          <div key={dev.key} className={`device-card glass-panel ${dev.state ? 'active-card' : ''}`}>
            <div className="card-header">
              <dev.icon size={32} className="card-icon" />
              <button
                className={`power-button ${dev.state ? 'on' : 'off'}`}
                onClick={() => toggleDevice(dev.category, dev.id)}
              >
                <Power size={20} />
              </button>
            </div>
            <div className="card-info">
              <h3>{dev.name}</h3>
              <p className="status-text">{dev.state ? 'Ligado' : 'Desligado'} {dev.extra && `| ${dev.extra}`}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Devices;
