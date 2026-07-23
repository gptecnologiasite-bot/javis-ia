import net from 'net';
import dgram from 'dgram'; // UDP - para SSDP/UPnP discovery
import http from 'http';
import express from 'express';
import cors from 'cors';
import os from 'os';
import { exec } from 'child_process';
import WebSocket from 'ws';
import fs from 'fs';
import multer from 'multer';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');

const app = express();
const upload = multer({ dest: 'uploads/' });
app.use(cors());
app.use(express.json());

// Descobre o IP local da maquina para determinar a sub-rede
function getLocalIp() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '192.168.1.1';
}

// Tenta conectar TCP em uma porta especifica com timeout
function tcpConnect(ip, port, timeout = 1000) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let done = false;

    const finish = (alive) => {
      if (!done) {
        done = true;
        socket.destroy();
        resolve({ ip, port, alive });
      }
    };

    socket.setTimeout(timeout);
    socket.on('connect', () => finish(true));
    socket.on('error', (err) => {
      // ECONNREFUSED = host existe mas porta fechada = dispositivo vivo!
      finish(err.code === 'ECONNREFUSED');
    });
    socket.on('timeout', () => finish(false));

    try { socket.connect(port, ip); }
    catch { finish(false); }
  });
}

// Faz uma requisicao HTTP GET e retorna o body (para pegar info da TV)
function httpGet(url, timeout = 2000) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), timeout);
    try {
      http.get(url, (res) => {
        let body = '';
        res.on('data', d => body += d);
        res.on('end', () => { clearTimeout(timer); resolve(body); });
        res.on('error', () => { clearTimeout(timer); resolve(null); });
      }).on('error', () => { clearTimeout(timer); resolve(null); });
    } catch { clearTimeout(timer); resolve(null); }
  });
}

// SSDP Discovery via UDP Multicast - encontra TVs, Chromecasts e dispositivos UPnP
function ssdpDiscovery(timeout = 5000) {
  return new Promise((resolve) => {
    const found = new Map();
    const socket = dgram.createSocket({ type: 'udp4', reuseAddr: true });

    const ssdpMessage = Buffer.from(
      'M-SEARCH * HTTP/1.1\r\n' +
      'HOST: 239.255.255.250:1900\r\n' +
      'MAN: "ssdp:discover"\r\n' +
      'MX: 3\r\n' +
      'ST: ssdp:all\r\n\r\n'
    );

    socket.on('message', (msg, rinfo) => {
      const response = msg.toString();
      const ip = rinfo.address;

      let name = 'Dispositivo UPnP/SSDP';
      let type = 'unknown';

      // Identifica pelo conteudo da resposta SSDP
      if (response.includes('Samsung') || response.includes('Tizen')) {
        name = 'Samsung Smart TV';
        type = 'tv';
      } else if (response.includes('LG') || response.includes('WebOS')) {
        name = 'LG Smart TV';
        type = 'tv';
      } else if (response.includes('Sony')) {
        name = 'Sony Smart TV / PlayStation';
        type = 'tv';
      } else if (response.includes('Chromecast') || response.includes('Google')) {
        name = 'Chromecast / Google TV';
        type = 'tv';
      } else if (response.includes('Philips')) {
        name = 'Philips Smart TV';
        type = 'tv';
      } else if (response.includes('Apple')) {
        name = 'Apple TV';
        type = 'tv';
      } else if (response.includes('Roku')) {
        name = 'Roku TV';
        type = 'tv';
      } else if (response.includes('printer') || response.includes('Printer')) {
        name = 'Impressora de Rede';
        type = 'printer';
      } else if (response.includes('MediaRenderer')) {
        name = 'Media Player / Smart TV';
        type = 'tv';
      } else if (response.includes('Gateway') || response.includes('Router')) {
        name = 'Roteador / Gateway';
        type = 'router';
      } else if (response.includes('Alexa') || response.includes('Echo')) {
        name = 'Amazon Echo / Alexa';
        type = 'speaker';
      }

      if (!found.has(ip)) {
        found.set(ip, { ip, name, type, ports: [], mac: '--', online: true, source: 'SSDP' });
      }
    });

    socket.on('error', () => {});

    socket.bind(() => {
      try {
        socket.addMembership('239.255.255.250');
        socket.setBroadcast(true);
        socket.send(ssdpMessage, 0, ssdpMessage.length, 1900, '239.255.255.250');
      } catch (e) {}
    });

    setTimeout(() => {
      try { socket.close(); } catch {}
      resolve([...found.values()]);
    }, timeout);
  });
}

// Portas especificas de cada tipo de dispositivo
const PORTS_TO_SCAN = [
  80, 443, 8080, 8443,     // HTTP generico
  8001, 8002, 55000, 7676, 9197, 52235, // Samsung Tizen
  3000, 1925,               // LG WebOS
  8008, 8009,               // Chromecast / AndroidTV
  7000, 7100,               // Apple TV / AirPlay
  554, 8554, 10554,         // Cameras RTSP genéricas
  37777, 37778,             // Cameras Intelbras / Dahua
  8000, 8081,               // Cameras Hikvision / Web
  34567,                    // Cameras Xmeye
  8899,                     // Protocolo ONVIF
  22, 23,                   // SSH / Telnet
  445, 139,                 // Samba/Windows
  1883, 8883,               // MQTT (IoT)
  9100, 631,                // Impressoras
  8200, 49152,              // UPnP/DLNA
];

// Identifica o tipo de dispositivo pelas portas abertas
function identifyDevice(ip, openPorts) {
  const p = openPorts;
  if (p.includes(8001) || p.includes(55000) || p.includes(7676)) return { name: 'Samsung Smart TV', type: 'tv' };
  if (p.includes(3000) || p.includes(1925)) return { name: 'LG Smart TV (WebOS)', type: 'tv' };
  if (p.includes(8008) || p.includes(8009)) return { name: 'Chromecast / Android TV', type: 'tv' };
  if (p.includes(7000) || p.includes(7100)) return { name: 'Apple TV / AirPlay', type: 'tv' };
  
  // Detecção de Câmeras
  if (p.includes(37777) || p.includes(37778)) return { name: 'Câmera Intelbras / Dahua', type: 'camera' };
  if (p.includes(8000)) return { name: 'Câmera Hikvision', type: 'camera' };
  if (p.includes(34567)) return { name: 'Câmera Xmeye / Genérica', type: 'camera' };
  if (p.includes(8899)) return { name: 'Câmera ONVIF', type: 'camera' };
  if (p.includes(554) || p.includes(8554)) return { name: 'Câmera IP (RTSP)', type: 'camera' };
  
  if (p.includes(9100) || p.includes(631)) return { name: 'Impressora de Rede', type: 'printer' };
  if (p.includes(445) || p.includes(139)) return { name: 'NAS / PC Windows', type: 'pc' };
  if (p.includes(1883) || p.includes(8883)) return { name: 'IoT / MQTT (ESP32)', type: 'iot' };
  if (p.includes(22)) return { name: 'Servidor Linux / SSH', type: 'server' };
  if (ip.endsWith('.1') && (p.includes(80) || p.includes(443))) return { name: 'Roteador / Gateway', type: 'router' };
  if (p.includes(443)) return { name: 'Dispositivo HTTPS', type: 'unknown' };
  if (p.includes(80) || p.includes(8080)) return { name: 'Dispositivo Web', type: 'unknown' };
  return { name: 'Dispositivo Desconhecido', type: 'unknown' };
}

// Tenta pegar o nome real da TV Samsung via API REST
async function getSamsungTvInfo(ip) {
  const body = await httpGet(`http://${ip}:8001/api/v2/`, 2000);
  if (body) {
    try {
      const data = JSON.parse(body);
      const modelName = data?.device?.modelName || data?.device?.name || '';
      if (modelName) return `Samsung TV (${modelName})`;
    } catch {}
  }
  return 'Samsung Smart TV';
}

// Obtém a tabela ARP para descobrir dispositivos ocultos (como celulares) que bloqueiam portas TCP
function getArpTable(subnetPrefix) {
  return new Promise((resolve) => {
    exec('arp -a', (err, stdout) => {
      if (err) return resolve([]);
      const lines = stdout.split('\n');
      const devices = [];
      const ipRegex = /([0-9]{1,3}(\.[0-9]{1,3}){3})/;
      const macRegex = /([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})/;
      
      lines.forEach(line => {
        const ipMatch = line.match(ipRegex);
        const macMatch = line.match(macRegex);
        if (ipMatch && macMatch) {
          const ip = ipMatch[0];
          const mac = macMatch[0].replace(/-/g, ':').toLowerCase();
          // Ignora IPs de broadcast e multicast, e filtra pela sub-rede
          if (mac !== 'ff:ff:ff:ff:ff:ff' && !ip.endsWith('.255') && ip.startsWith(subnetPrefix)) {
             devices.push({ ip, mac });
          }
        }
      });
      resolve(devices);
    });
  });
}

// ============ ENDPOINTS ============

// GET /api/localip - retorna IP local e sub-rede
app.get('/api/localip', (req, res) => {
  const localIp = getLocalIp();
  const parts = localIp.split('.');
  const subnet = parts.slice(0, 3).join('.');
  res.json({ localIp, subnet });
});

// GET /api/scan?subnet=192.168.1 - scan TCP + SSDP + ARP em tempo real via SSE
app.get('/api/scan', async (req, res) => {
  const subnet = req.query.subnet || getLocalIp().split('.').slice(0, 3).join('.');

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const send = (data) => {
    if (!res.writableEnded) res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  const sentIps = new Set();
  const foundDevices = new Map(); // Guarda todos para mesclar com ARP depois

  const sendDevice = (device) => {
    if (!sentIps.has(device.ip)) {
      sentIps.add(device.ip);
      foundDevices.set(device.ip, device);
      send({ type: 'found', device });
    }
  };

  send({ type: 'start', subnet, total: 254 });

  // 1. Inicia SSDP em paralelo
  console.log(`[SSDP] Iniciando descoberta multicast...`);
  const ssdpPromise = ssdpDiscovery(5000).then(devices => {
    for (const d of devices) {
      console.log(`[SSDP] Encontrado: ${d.ip} - ${d.name}`);
      sendDevice(d);
    }
  });

  // 2. Scan TCP de cada IP (254 hosts)
  const BATCH = 15;
  const TOTAL = 254;

  for (let start = 1; start <= TOTAL; start += BATCH) {
    const end = Math.min(start + BATCH - 1, TOTAL);
    const batch = [];

    for (let i = start; i <= end; i++) {
      const ip = `${subnet}.${i}`;
      batch.push(
        Promise.all(PORTS_TO_SCAN.map(port => tcpConnect(ip, port, 800)))
          .then(async (results) => {
            const openPorts = results.filter(r => r.alive).map(r => r.port);
            if (openPorts.length > 0) {
              let info = identifyDevice(ip, openPorts);
              if (openPorts.includes(8001) || openPorts.includes(55000)) {
                info.name = await getSamsungTvInfo(ip);
              }
              const device = { ip, name: info.name, type: info.type, ports: openPorts, mac: '--', online: true, source: 'TCP' };
              console.log(`[TCP] Encontrado: ${ip} - ${info.name} (portas: ${openPorts.join(',')})`);
              sendDevice(device);
            }
          })
      );
    }

    await Promise.all(batch);
    send({ type: 'progress', scanned: end, total: 254, percent: Math.round((end / 254) * 100) });
  }

  // Aguarda SSDP terminar
  await ssdpPromise;

  // 3. Scan ARP para descobrir dispositivos ocultos (Celulares, etc.)
  console.log(`[ARP] Lendo tabela ARP para encontrar dispositivos ocultos...`);
  const arpDevices = await getArpTable(subnet);
  
  for (const arp of arpDevices) {
    if (!sentIps.has(arp.ip) && arp.ip !== getLocalIp()) {
      // Dispositivo existe fisicamente na rede mas nao abriu nenhuma porta
      // Provavelmente um celular iOS/Android ou dispositivo focado em privacidade
      const device = {
        ip: arp.ip,
        name: 'Dispositivo Oculto / Celular',
        type: 'smartphone',
        ports: [],
        mac: arp.mac,
        online: true,
        source: 'ARP'
      };
      console.log(`[ARP] Dispositivo Oculto Encontrado: ${arp.ip} (${arp.mac})`);
      sendDevice(device);
    }
  }

  send({ type: 'done', total: 254 });
  res.end();
});

// GET /api/ping?ip=192.168.1.50 - verifica IP especifico
app.get('/api/ping', async (req, res) => {
  const ip = req.query.ip;
  if (!ip) return res.status(400).json({ error: 'IP obrigatorio' });

  const results = await Promise.all(PORTS_TO_SCAN.map(port => tcpConnect(ip, port, 2000)));
  const openPorts = results.filter(r => r.alive).map(r => r.port);
  const alive = openPorts.length > 0;
  let info = alive ? identifyDevice(ip, openPorts) : { name: 'Sem resposta', type: 'unknown' };

  if (openPorts.includes(8001) || openPorts.includes(55000)) {
    info.name = await getSamsungTvInfo(ip);
  }

  res.json({ ip, alive, ports: openPorts, name: info.name, type: info.type });
});

// GET /api/ssdp - apenas SSDP discovery
app.get('/api/ssdp', async (req, res) => {
  console.log('[SSDP] Requisicao de discovery recebida...');
  const devices = await ssdpDiscovery(6000);
  console.log(`[SSDP] ${devices.length} dispositivo(s) encontrado(s)`);
  res.json({ devices });
});

// POST /api/tv/command - envia um comando remoto para a Smart TV Samsung
app.post('/api/tv/command', async (req, res) => {
  const { ip, key } = req.body;
  if (!ip || !key) return res.status(400).json({ error: 'IP e key são obrigatórios' });

  const appName = Buffer.from('Jarvis').toString('base64');
  
  // Função para enviar via WS
  const sendKey = (port, protocol) => {
    return new Promise((resolve, reject) => {
      const wsUrl = `${protocol}://${ip}:${port}/api/v2/channels/samsung.remote.control?name=${appName}`;
      const ws = new WebSocket(wsUrl, { rejectUnauthorized: false });
      
      const timeout = setTimeout(() => {
        ws.close();
        reject(new Error('Timeout'));
      }, 3000);

      ws.on('open', () => {
        const payload = {
          method: 'ms.remote.control',
          params: { Cmd: 'Click', DataOfCmd: key, Option: 'false', TypeOfRemote: 'SendRemoteKey' }
        };
        ws.send(JSON.stringify(payload));
        setTimeout(() => {
          clearTimeout(timeout);
          ws.close();
          resolve(true);
        }, 300);
      });
      
      ws.on('error', (err) => {
        clearTimeout(timeout);
        ws.close();
        reject(err);
      });
    });
  };

  try {
    // Tenta wss na 8002 (padrão Tizen 2016+)
    await sendKey(8002, 'wss');
    res.json({ success: true });
  } catch (err) {
    try {
      // Fallback para ws na 8001
      await sendKey(8001, 'ws');
      res.json({ success: true });
    } catch (fallbackErr) {
      res.status(500).json({ error: 'Falha ao comunicar com a TV' });
    }
  }
});

// Endpoint para envio de arquivo PDF e extração de câmeras
app.post('/api/upload-cameras', upload.single('pdf'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Nenhum arquivo enviado' });

    const dataBuffer = fs.readFileSync(req.file.path);
    const pdfData = await pdfParse(dataBuffer);
    const text = pdfData.text;

    // Deleta o arquivo temporário
    try { fs.unlinkSync(req.file.path); } catch (e) { }

    const cameras = [];
    const lines = text.split('\n');

    // Regex para extrair IP, usuário e senha
    const ipRegex = /(?:[0-9]{1,3}\.){3}[0-9]{1,3}/;
    const userRegex = /(?:usuario|user|usuário|login)[\s:=]*([a-zA-Z0-9_.-]+)/i;
    const passRegex = /(?:senha|pass|password)[\s:=]*([a-zA-Z0-9_.-]+)/i;

    lines.forEach((line) => {
      const ipMatch = line.match(ipRegex);
      if (ipMatch) {
        const userMatch = line.match(userRegex);
        const passMatch = line.match(passRegex);

        let name = 'Câmera ' + ipMatch[0];
        // Tenta pegar o nome antes do IP
        const prefix = line.split(ipMatch[0])[0].trim();
        // Remove 'IP:' etc. do final do nome
        const cleanName = prefix.replace(/[\s\-\:]*(ip|endereço)[\s\:\-]*$/i, '').trim();
        
        if (cleanName && cleanName.length > 2 && cleanName.length < 40) {
          name = cleanName;
        }

        // Evita duplicatas na mesma leitura
        if (!cameras.some(c => c.ip === ipMatch[0])) {
          cameras.push({
            ip: ipMatch[0],
            user: userMatch ? userMatch[1] : '',
            pass: passMatch ? passMatch[1] : '',
            name: name
          });
        }
      }
    });

    res.json({ cameras });
  } catch (error) {
    console.error('Erro ao processar PDF:', error);
    res.status(500).json({ error: 'Erro ao extrair dados do PDF' });
  }
});

// Proxy para chamadas de Inteligência Artificial (Evita erros de CORS)
app.post('/api/ai/proxy', async (req, res) => {
  const { url, headers, body } = req.body;
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(body),
    });
    
    // Ler o body como texto primeiro para evitar crash se não for JSON
    const textData = await response.text();
    let jsonData;
    try {
      jsonData = JSON.parse(textData);
    } catch (e) {
      return res.status(response.status).send(textData);
    }
    
    res.status(response.status).json(jsonData);
  } catch (error) {
    console.error('Erro no Proxy da IA:', error);
    res.status(500).json({ error: { message: `Erro de conexão (Proxy): ${error.message}` } });
  }
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`JARVIS Scanner API rodando em http://localhost:${PORT}`);
  console.log(`IP local detectado: ${getLocalIp()}`);
  console.log(`Sub-rede: ${getLocalIp().split('.').slice(0, 3).join('.')}.0/24`);
  console.log(`Portas verificadas: ${PORTS_TO_SCAN.length} portas por IP`);
});
