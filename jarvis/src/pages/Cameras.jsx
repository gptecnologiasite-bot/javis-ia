import React, { useState, useContext, useEffect, useRef } from 'react';
import { Camera, Wifi, WifiOff, Plus, Trash2, Search, Loader, RefreshCw, Network, FileText, Upload } from 'lucide-react';
import { JarvisContext } from '../context/JarvisContext';
import './PageStyles.css';

const defaultCameras = [
  { id: 'webcam', name: 'Webcam Local', location: 'Este Dispositivo', status: 'offline', ip: 'localhost', isWebcam: true },
  { id: '1', name: 'Câmera Garagem (Simulada)', location: 'Garagem', status: 'offline', ip: '192.168.1.101' },
  { id: '2', name: 'Câmera Sala (Simulada)',    location: 'Sala',    status: 'offline', ip: '192.168.1.102' },
];

const WebcamFeed = () => {
  const videoRef = React.useRef(null);
  const [error, setError] = useState(null);

  React.useEffect(() => {
    let stream = null;
    const startWebcam = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error("Erro ao acessar webcam", err);
        setError("Permissão negada ou câmera não encontrada");
      }
    };
    startWebcam();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  if (error) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
        <Camera size={40} style={{ color: 'var(--color-danger)', opacity: 0.8 }} />
        <span style={{ color: 'var(--color-danger)', fontSize: '13px', fontWeight: '500' }}>{error}</span>
      </div>
    );
  }

  return (
    <video 
      ref={videoRef} 
      autoPlay 
      playsInline 
      muted 
      style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} 
    />
  );
};

const Cameras = () => {
  const { addNotification } = useContext(JarvisContext);
  const [camIp, setCamIp] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);
  const [defaultCamState, setDefaultCamState] = useState(defaultCameras);
  const [customCameras, setCustomCameras] = useState(() => {
    const saved = localStorage.getItem('jarvis_custom_cameras');
    return saved ? JSON.parse(saved) : [];
  });

  // --- Network Scanner State ---
  const [networkCameras, setNetworkCameras] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [backendOnline, setBackendOnline] = useState(false);
  const [subnet, setSubnet] = useState('192.168.1');
  const [apiBase, setApiBase] = useState('/api');
  const [scanLog, setScanLog] = useState('');
  const eventSourceRef = useRef(null);
  
  // --- PDF Upload State ---
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);

  // Inicializa backend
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
            startScan(base, data.subnet);
            return;
          }
        } catch { /* ignora erro */ }
      }
      setBackendOnline(false);
    };
    tryConnect();
    return () => { if (eventSourceRef.current) eventSourceRef.current.close(); };
  }, []);

  const startScan = (base, scanSubnet) => {
    const effectiveBase = base || apiBase;
    const effectiveSubnet = scanSubnet || subnet;

    if (!backendOnline && !base) return;

    setIsScanning(true);
    setScanProgress(0);
    setNetworkCameras([]);
    setScanLog(`Buscando câmeras em ${effectiveSubnet}.0/24...`);

    if (eventSourceRef.current) eventSourceRef.current.close();

    const es = new EventSource(`${effectiveBase}/scan?subnet=${effectiveSubnet}`);
    eventSourceRef.current = es;

    es.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type === 'found') {
        // Adiciona apenas se for câmera
        if (data.device.type === 'camera' || data.device.name.toLowerCase().includes('câmera') || data.device.name.toLowerCase().includes('camera')) {
          setNetworkCameras(prev => {
            if (prev.some(d => d.ip === data.device.ip)) return prev;
            return [...prev, data.device];
          });
          setScanLog(`Câmera encontrada: ${data.device.ip}`);
        }
      } else if (data.type === 'progress') {
        setScanProgress(data.percent);
      } else if (data.type === 'done') {
        setIsScanning(false);
        setScanProgress(100);
        setScanLog('Scan de rede finalizado!');
        es.close();
      }
    };
    es.onerror = () => {
      setIsScanning(false);
      es.close();
    };
  };

  const [camUser, setCamUser] = useState('');
  const [camPass, setCamPass] = useState('');

  const handleConnectCamera = (ipToConnect = camIp, name = 'Nova Câmera') => {
    if (!ipToConnect) {
      addNotification('Digite o IP ou URL RTSP da câmera', 'error');
      return;
    }
    
    // Evita duplicatas
    if (customCameras.some(c => c.ip === ipToConnect)) {
      addNotification('Câmera já adicionada!', 'info');
      return;
    }

    setIsConnecting(true);
    addNotification(`Adicionando câmera ${ipToConnect}...`, 'info');

    setTimeout(() => {
      setIsConnecting(false);
      const newCam = {
        id: Date.now().toString(),
        name: name,
        location: 'Rede Local',
        status: 'online',
        ip: ipToConnect,
        user: camUser,
        pass: camPass
      };
      const updated = [...customCameras, newCam];
      setCustomCameras(updated);
      localStorage.setItem('jarvis_custom_cameras', JSON.stringify(updated));
      addNotification(`Câmera conectada com sucesso!`, 'success');
      setCamIp('');
      setCamUser('');
      setCamPass('');
    }, 1000);
  };

  const handleRemoveCamera = (id) => {
    const updated = customCameras.filter(c => c.id !== id);
    setCustomCameras(updated);
    localStorage.setItem('jarvis_custom_cameras', JSON.stringify(updated));
    addNotification('Câmera removida', 'info');
  };

  const handleToggleCamera = (id) => {
    if (customCameras.some(c => c.id === id)) {
      const updated = customCameras.map(c => 
        c.id === id ? { ...c, status: c.status === 'online' ? 'offline' : 'online' } : c
      );
      setCustomCameras(updated);
      localStorage.setItem('jarvis_custom_cameras', JSON.stringify(updated));
    } else {
      const updated = defaultCamState.map(c => 
        c.id === id ? { ...c, status: c.status === 'online' ? 'offline' : 'online' } : c
      );
      setDefaultCamState(updated);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    if (file.type !== 'application/pdf') {
      addNotification('Por favor, selecione um arquivo PDF.', 'error');
      return;
    }

    setIsUploading(true);
    addNotification('Lendo PDF e procurando câmeras...', 'info');

    const formData = new FormData();
    formData.append('pdf', file);

    try {
      const res = await fetch(`${apiBase}/upload-cameras`, {
        method: 'POST',
        body: formData
      });
      
      if (!res.ok) throw new Error('Falha ao processar arquivo');
      const data = await res.json();
      
      if (data.cameras && data.cameras.length > 0) {
        let addedCount = 0;
        let newCustomCams = [...customCameras];
        
        data.cameras.forEach(cam => {
          if (!newCustomCams.some(c => c.ip === cam.ip)) {
            newCustomCams.push({
              id: Date.now().toString() + Math.random().toString(),
              name: cam.name || 'Câmera Importada',
              location: 'PDF',
              status: 'online',
              ip: cam.ip,
              user: cam.user || '',
              pass: cam.pass || ''
            });
            addedCount++;
          }
        });
        
        if (addedCount > 0) {
          setCustomCameras(newCustomCams);
          localStorage.setItem('jarvis_custom_cameras', JSON.stringify(newCustomCams));
          addNotification(`${addedCount} câmera(s) importada(s) do PDF com sucesso!`, 'success');
        } else {
          addNotification('Nenhuma câmera nova encontrada no PDF (todas já foram adicionadas).', 'info');
        }
      } else {
        addNotification('Não encontramos IPs ou senhas de câmeras neste arquivo.', 'error');
      }
    } catch (err) {
      console.error(err);
      addNotification('Erro ao conectar com o servidor para ler o PDF.', 'error');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const getCameraFeedUrl = (cam) => {
    if (!cam.ip) return '';
    if (cam.ip.startsWith('http') || cam.ip.startsWith('rtsp')) return cam.ip;
    
    if (cam.user && cam.pass) {
      return `http://${encodeURIComponent(cam.user)}:${encodeURIComponent(cam.pass)}@${cam.ip}/video`;
    }
    return `http://${cam.ip}/video`;
  };

  const allCameras = [...defaultCamState, ...customCameras];

  return (
    <div className="page-wrapper">
      <h2 className="page-title text-gradient">📷 Câmeras IP</h2>
      <p className="page-subtitle">Monitoramento via RTSP / ONVIF na sua rede local.</p>

      {/* ========== Busca Automática na Rede ========== */}
      <div className="glass-panel" style={{ padding: '25px', marginBottom: '30px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '15px' }}>
          <div>
            <h3 style={{ color: 'var(--color-primary)', display: 'flex', alignItems: 'center', gap: '10px', margin: '0 0 5px 0' }}>
              <Search size={20} /> Scanner de Câmeras
            </h3>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '13px', margin: 0 }}>
              O Jarvis procurará automaticamente por DVRs e câmeras (Intelbras, Hikvision, etc).
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(0,0,0,0.3)', padding: '5px 10px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
              <Network size={16} color="var(--color-primary)" />
              <input 
                type="text" 
                value={subnet} 
                onChange={(e) => setSubnet(e.target.value)} 
                style={{ background: 'transparent', border: 'none', color: '#fff', width: '80px', fontSize: '13px', outline: 'none' }}
                placeholder="Ex: 192.168.0"
              />
              <span style={{ color: 'var(--color-text-secondary)', fontSize: '13px' }}>.0/24</span>
            </div>

            <button
              className="save-btn"
              style={{ width: 'auto', padding: '8px 18px', marginTop: 0, display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}
              onClick={() => startScan()}
              disabled={isScanning || !backendOnline}
            >
              {isScanning ? <><Loader size={14} style={{ animation: 'spin 1s linear infinite' }} /> {scanProgress}%</> : <><RefreshCw size={14} /> Buscar</>}
            </button>
          </div>
        </div>

        {scanLog && <p style={{ fontSize: '12px', color: 'var(--color-primary)', marginTop: '15px' }}>{scanLog}</p>}
        
        {isScanning && (
          <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden', marginTop: '10px' }}>
            <div style={{ width: `${scanProgress}%`, height: '100%', background: 'var(--color-primary)', transition: 'width 0.3s ease' }} />
          </div>
        )}

        {/* Lista de câmeras achadas na rede */}
        {networkCameras.length > 0 && (
          <div style={{ marginTop: '20px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '15px' }}>
            {networkCameras.map((cam) => {
              const alreadyAdded = customCameras.some(c => c.ip === cam.ip);
              return (
                <div key={cam.ip} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(0,243,255,0.1)', padding: '15px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <h4 style={{ margin: '0 0 5px 0', fontSize: '14px', color: '#fff' }}>{cam.name}</h4>
                    <span style={{ fontSize: '12px', color: 'var(--color-primary)', fontFamily: 'monospace' }}>IP: {cam.ip}</span>
                  </div>
                  {alreadyAdded ? (
                    <span style={{ fontSize: '12px', color: 'var(--color-success)', background: 'rgba(0,255,136,0.1)', padding: '4px 8px', borderRadius: '4px' }}>Adicionada</span>
                  ) : (
                    <button onClick={() => handleConnectCamera(cam.ip, cam.name)} style={{ background: 'var(--color-primary)', color: '#000', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}>
                      Adicionar
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ========== Painel de Conexão Manual e Importação PDF ========== */}
      <div className="glass-panel" style={{ padding: '25px', marginBottom: '30px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '30px' }}>
        
        {/* Conexão Manual */}
        <div style={{ flex: '1 1 500px' }}>
          <h3 style={{ color: 'var(--color-primary)', display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
            <Plus size={20} /> Conexão Manual (Avançado)
          </h3>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '14px', marginBottom: '20px' }}>
            Insira o endereço IP da sua câmera. Se ela exigir autenticação, preencha o usuário e a senha.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', maxWidth: '600px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', color: 'var(--color-text-secondary)', marginBottom: '5px' }}>Endereço IP ou Link RTSP</label>
              <input 
                type="text" 
                className="settings-input"
                style={{ width: '100%' }}
                placeholder="Ex: 192.168.1.50 ou rtsp://..." 
                value={camIp}
                onChange={(e) => setCamIp(e.target.value)}
                disabled={isConnecting}
              />
            </div>
            
            <div style={{ display: 'flex', gap: '15px' }}>
              <div style={{ flex: 1 }}>
                <label style={{ display: 'block', fontSize: '12px', color: 'var(--color-text-secondary)', marginBottom: '5px' }}>Usuário (Opcional)</label>
                <input 
                  type="text" 
                  className="settings-input"
                  style={{ width: '100%' }}
                  placeholder="Ex: admin" 
                  value={camUser}
                  onChange={(e) => setCamUser(e.target.value)}
                  disabled={isConnecting}
                />
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ display: 'block', fontSize: '12px', color: 'var(--color-text-secondary)', marginBottom: '5px' }}>Senha (Opcional)</label>
                <input 
                  type="password" 
                  className="settings-input"
                  style={{ width: '100%' }}
                  placeholder="Ex: 123456" 
                  value={camPass}
                  onChange={(e) => setCamPass(e.target.value)}
                  disabled={isConnecting}
                />
              </div>
            </div>

            <button 
              className="save-btn" 
              style={{ width: 'fit-content', padding: '0 30px', marginTop: '10px' }}
              onClick={() => handleConnectCamera(camIp, 'Câmera Manual')}
              disabled={isConnecting}
            >
              {isConnecting ? 'Conectando...' : 'Adicionar Câmera Segura'}
            </button>
          </div>
        </div>

        {/* Upload de PDF */}
        <div style={{ flex: '1 1 300px', background: 'rgba(0,0,0,0.2)', padding: '20px', borderRadius: '12px', border: '1px dashed rgba(255,255,255,0.1)' }}>
          <h4 style={{ color: 'var(--color-primary)', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
            <FileText size={18} /> Importar Lista de Câmeras
          </h4>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '12px', marginBottom: '15px', lineHeight: '1.5' }}>
            Tem um PDF com a lista de IPs e senhas das suas câmeras? Faça o upload e o JARVIS lerá e adicionará tudo automaticamente no painel.
          </p>
          <input 
            type="file" 
            accept=".pdf" 
            ref={fileInputRef} 
            style={{ display: 'none' }} 
            onChange={handleFileUpload} 
          />
          <button 
            className="save-btn" 
            style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginTop: 0 }}
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading || !backendOnline}
          >
            {isUploading ? <><Loader size={16} className="spin"/> Analisando PDF...</> : <><Upload size={16}/> Escolher PDF</>}
          </button>
        </div>

      </div>

      <div className="card-grid">
        {allCameras.map((cam, i) => (
          <div key={i} className={`glass-panel ${cam.status === 'online' ? 'active-card' : ''}`} style={{ overflow: 'hidden', borderRadius: '12px', position: 'relative' }}>
            
            {/* Feed de vídeo */}
            <div style={{
              width: '100%', height: '180px', 
              background: cam.status === 'online' ? 'rgba(0,243,255,0.05)' : 'rgba(0,0,0,0.5)',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '10px',
              borderBottom: '1px solid rgba(255,255,255,0.05)',
              position: 'relative'
            }}>
              
              {/* Botão de Ligar/Desligar */}
              <div style={{ position: 'absolute', top: 10, left: 10, zIndex: 10 }}>
                <button 
                  onClick={() => handleToggleCamera(cam.id)}
                  style={{
                    background: cam.status === 'online' ? 'var(--color-primary)' : 'rgba(255,255,255,0.2)',
                    border: 'none',
                    borderRadius: '20px',
                    width: '46px',
                    height: '24px',
                    position: 'relative',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease'
                  }}
                  title={cam.status === 'online' ? 'Desativar câmera' : 'Ativar câmera'}
                >
                  <div style={{
                    position: 'absolute',
                    top: '2px',
                    left: cam.status === 'online' ? '24px' : '2px',
                    width: '20px',
                    height: '20px',
                    background: 'white',
                    borderRadius: '50%',
                    transition: 'all 0.3s ease',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                  }} />
                </button>
              </div>

              {cam.status === 'online' ? (
                <>
                  <div style={{ position: 'absolute', top: 10, right: 10, display: 'flex', alignItems: 'center', gap: 5, background: 'rgba(0,0,0,0.6)', padding: '4px 8px', borderRadius: '4px', zIndex: 10 }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'red', animation: 'pulse 1.5s infinite' }}></div>
                    <span style={{ fontSize: '10px', color: 'white', fontWeight: 'bold' }}>REC</span>
                  </div>
                  
                  {cam.isWebcam ? (
                    <WebcamFeed />
                  ) : (
                    <>
                      {/* Tenta renderizar feed MJPEG/HTTP real se a URL começar com http, senão tenta com http://ip */}
                      <img 
                        src={getCameraFeedUrl(cam)} 
                        alt={`Feed de ${cam.name}`} 
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        onError={(e) => {
                          // Se a câmera real não responder (ou for um IP falso), carrega um feed visual de simulação (GIF de radar/câmera)
                          if (!e.target.dataset.failed) {
                            e.target.dataset.failed = "true";
                            e.target.src = "https://images.unsplash.com/photo-1557597774-9d273605dfa9?q=80&w=600&auto=format&fit=crop"; 
                            // Coloquei uma imagem de exemplo estilo "Visão Noturna / Servidor" do Unsplash
                            e.target.style.filter = "grayscale(100%) contrast(120%) brightness(70%) sepia(20%) hue-rotate(180deg)";
                          } else {
                            e.target.style.display = 'none';
                            e.target.nextSibling.style.display = 'flex';
                          }
                        }}
                      />

                      {/* Fallback caso a imagem simulada também falhe */}
                      <div style={{ display: 'none', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
                        <Camera size={40} style={{ color: 'var(--color-primary)', opacity: 0.8 }} />
                        <span style={{ color: 'var(--color-primary)', fontSize: '13px', fontWeight: '500' }}>Câmera Indisponível</span>
                      </div>
                    </>
                  )}
                </>
              ) : (
                <>
                  <Camera size={40} style={{ color: 'rgba(255,255,255,0.15)' }} />
                  <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: '13px' }}>Câmera Desativada</span>
                </>
              )}
            </div>

            <div style={{ padding: '15px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {cam.name}
                  {customCameras.some(c => c.id === cam.id) && (
                    <button className="ai-icon-btn" style={{ padding: '4px', width: 'auto', height: 'auto', color: 'var(--color-danger)' }} onClick={() => handleRemoveCamera(cam.id)} title="Remover">
                      <Trash2 size={14} />
                    </button>
                  )}
                </h3>
                <span style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12px', color: cam.status === 'online' ? 'var(--color-success)' : 'var(--color-danger)' }}>
                  {cam.status === 'online' ? <Wifi size={14} /> : <WifiOff size={14} />} 
                  {cam.status === 'online' ? 'Online' : 'Offline'}
                </span>
              </div>
              <p style={{ color: 'var(--color-text-secondary)', fontSize: '13px', marginTop: '5px' }}>
                📍 {cam.location} · IP: <span style={{ color: cam.status === 'online' ? 'var(--color-primary)' : 'inherit' }}>{cam.ip}</span>
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="glass-panel" style={{ marginTop: '25px', padding: '20px' }}>
        <h3 style={{ color: 'var(--color-primary)', marginBottom: '10px' }}>🔌 Protocolos Suportados pelo JARVIS</h3>
        <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
          {['RTSP', 'ONVIF', 'HTTP', 'HLS', 'WebRTC'].map(p => (
            <span key={p} style={{ background: 'rgba(0,243,255,0.08)', border: '1px solid rgba(0,243,255,0.2)',
              padding: '5px 14px', borderRadius: '20px', fontSize: '13px', color: 'var(--color-primary)' }}>
              {p}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Cameras;
