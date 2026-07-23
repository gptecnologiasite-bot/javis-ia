/**
 * ai.js — Serviço de Inteligência Artificial Multi-Provedor JARVIS
 * ══════════════════════════════════════════════════════════════════
 * Provedores suportados:
 *   openai    → OpenAI GPT (gpt-4o, gpt-4o-mini, gpt-3.5-turbo...)
 *   gemini    → Google Gemini (gemini-2.0-flash, gemini-1.5-pro...)
 *   claude    → Anthropic Claude (claude-3-5-sonnet, claude-3-opus...)
 *   groq      → Groq Cloud (llama3-70b, mixtral — ultra rápido)
 *   mistral   → Mistral AI (mistral-large, open-mistral-7b...)
 *   deepseek  → DeepSeek (deepseek-chat, deepseek-coder)
 *   grok      → xAI Grok (grok-beta, grok-2)
 *   cohere    → Cohere (command-r-plus, command-r)
 *   ollama    → Ollama Local (llama3, phi3, mistral, gemma2...)
 */

// ─── Configuração & Storage ───────────────────────────────────────────────────

export const PROVIDERS = [
  {
    id: 'openai',
    name: 'OpenAI',
    icon: '🤖',
    color: '#10a37f',
    keyField: 'openaiKey',
    keyLabel: 'API Key',
    keyPlaceholder: 'sk-proj-...',
    docsUrl: 'https://platform.openai.com/api-keys',
    models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo'],
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    icon: '✨',
    color: '#4285f4',
    keyField: 'geminiKey',
    keyLabel: 'API Key',
    keyPlaceholder: 'AIza...',
    docsUrl: 'https://aistudio.google.com/app/apikey',
    models: ['gemini-2.0-flash', 'gemini-1.5-pro', 'gemini-1.5-flash', 'gemini-1.0-pro'],
  },
  {
    id: 'claude',
    name: 'Anthropic Claude',
    icon: '🧠',
    color: '#d4a574',
    keyField: 'claudeKey',
    keyLabel: 'API Key',
    keyPlaceholder: 'sk-ant-...',
    docsUrl: 'https://console.anthropic.com/settings/keys',
    models: ['claude-opus-4-5', 'claude-sonnet-4-5', 'claude-3-5-haiku-20241022', 'claude-3-opus-20240229'],
  },
  {
    id: 'groq',
    name: 'Groq (Ultra-rápido)',
    icon: '⚡',
    color: '#f55036',
    keyField: 'groqKey',
    keyLabel: 'API Key',
    keyPlaceholder: 'gsk_...',
    docsUrl: 'https://console.groq.com/keys',
    models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'mixtral-8x7b-32768', 'gemma2-9b-it'],
  },
  {
    id: 'mistral',
    name: 'Mistral AI',
    icon: '🌊',
    color: '#ff7000',
    keyField: 'mistralKey',
    keyLabel: 'API Key',
    keyPlaceholder: 'MSt...',
    docsUrl: 'https://console.mistral.ai/api-keys',
    models: ['mistral-large-latest', 'mistral-medium-latest', 'mistral-small-latest', 'open-mistral-7b'],
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    icon: '🔍',
    color: '#4f6ef7',
    keyField: 'deepseekKey',
    keyLabel: 'API Key',
    keyPlaceholder: 'sk-...',
    docsUrl: 'https://platform.deepseek.com/api_keys',
    models: ['deepseek-chat', 'deepseek-reasoner'],
  },
  {
    id: 'grok',
    name: 'xAI Grok',
    icon: '𝕏',
    color: '#ffffff',
    keyField: 'grokKey',
    keyLabel: 'API Key',
    keyPlaceholder: 'xai-...',
    docsUrl: 'https://console.x.ai',
    models: ['grok-2-latest', 'grok-beta', 'grok-vision-beta'],
  },
  {
    id: 'cohere',
    name: 'Cohere',
    icon: '🔵',
    color: '#39afd1',
    keyField: 'cohereKey',
    keyLabel: 'API Key',
    keyPlaceholder: 'co-...',
    docsUrl: 'https://dashboard.cohere.com/api-keys',
    models: ['command-r-plus', 'command-r', 'command-light'],
  },
  {
    id: 'ollama',
    name: 'Ollama (Local)',
    icon: '🏠',
    color: '#f97316',
    keyField: null,
    keyLabel: 'URL do Servidor',
    keyPlaceholder: 'http://localhost:11434',
    docsUrl: 'https://ollama.ai',
    models: ['llama3', 'llama3.2', 'mistral', 'phi3', 'gemma2', 'codellama', 'qwen2.5'],
  },
];

const STORAGE_PREFIX = 'jarvis_ai_';

const DEFAULT_CONFIG = {
  provider: 'groq',
  model: 'llama-3.3-70b-versatile',
  ollamaUrl: 'http://localhost:11434',
};

export const getAIConfig = () => {
  const raw = localStorage.getItem(`${STORAGE_PREFIX}config`);
  if (!raw) return { ...DEFAULT_CONFIG };

  try {
    return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
};

export const isAIConfigured = (config = getAIConfig()) => {
  const providerDef = PROVIDERS.find((p) => p.id === config.provider);
  if (!providerDef) return false;
  if (providerDef.id === 'ollama') return Boolean(config.ollamaUrl?.trim());
  if (!providerDef.keyField) return false;
  return Boolean(config[providerDef.keyField]?.trim());
};

export const saveAIConfig = (config) => {
  const current = getAIConfig();
  localStorage.setItem(`${STORAGE_PREFIX}config`, JSON.stringify({ ...current, ...config }));
};

// ─── System Prompt ─────────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `Você é o JARVIS, um assistente de inteligência artificial avançado integrado a um sistema de automação residencial doméstico.
Você é eficiente, preciso e levemente formal — sempre se referindo ao usuário como "senhor" ou "senhora".
Você pode ajudar a controlar dispositivos da casa, responder perguntas gerais, analisar dados, dar suporte técnico e muito mais.
Responda SEMPRE em Português Brasileiro. Seja conciso e direto ao ponto. Quando relevante, use emojis para tornar a resposta mais visual.`;

// ─── Provedores ─────────────────────────────────────────────────────────────────

const proxiedFetch = async (url, options) => {
  const backendUrl = 'http://localhost:3001/api/ai/proxy';
  let parsedBody = {};
  try {
    parsedBody = JSON.parse(options.body);
  } catch (e) {
    parsedBody = options.body;
  }

  return fetch(backendUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      url: url,
      headers: options.headers,
      body: parsedBody
    })
  });
};

// OpenAI-compatible API (OpenAI, Groq, DeepSeek, Grok, Mistral usam mesmo formato)
const callOpenAICompatible = async (messages, apiKey, model, baseUrl = 'https://api.openai.com/v1') => {
  const res = await proxiedFetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
    body: JSON.stringify({ model, messages, max_tokens: 1500, temperature: 0.7 }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Erro HTTP ${res.status}`);
  }
  const data = await res.json();
  return data.choices[0].message.content;
};

// Google Gemini
const callGemini = async (messages, apiKey, model) => {
  const contents = [];
  const systemMsg = messages.find(m => m.role === 'system');
  if (systemMsg) {
    contents.push({ role: 'user', parts: [{ text: systemMsg.content }] });
    contents.push({ role: 'model', parts: [{ text: 'Entendido. Estou pronto para ajudá-lo.' }] });
  }
  messages.filter(m => m.role !== 'system').forEach(m => {
    contents.push({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] });
  });

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const res = await proxiedFetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Erro HTTP ${res.status}`);
  }
  const data = await res.json();
  return data.candidates[0].content.parts[0].text;
};

// Anthropic Claude (API própria)
const callClaude = async (messages, apiKey, model) => {
  const systemMsg = messages.find(m => m.role === 'system')?.content || SYSTEM_PROMPT;
  const chatMessages = messages.filter(m => m.role !== 'system').map(m => ({
    role: m.role,
    content: m.content,
  }));

  const res = await proxiedFetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model,
      max_tokens: 1500,
      system: systemMsg,
      messages: chatMessages,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Erro HTTP ${res.status}`);
  }
  const data = await res.json();
  return data.content[0].text;
};

// Cohere (API própria)
const callCohere = async (messages, apiKey, model) => {
  const systemMsg = messages.find(m => m.role === 'system')?.content || SYSTEM_PROMPT;
  const lastUser = [...messages].reverse().find(m => m.role === 'user')?.content || '';
  const chatHistory = messages
    .filter(m => m.role !== 'system')
    .slice(0, -1)
    .map(m => ({ role: m.role === 'assistant' ? 'CHATBOT' : 'USER', message: m.content }));

  const res = await proxiedFetch('https://api.cohere.ai/v1/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
    body: JSON.stringify({ model, message: lastUser, chat_history: chatHistory, preamble: systemMsg }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Erro HTTP ${res.status}`);
  }
  const data = await res.json();
  return data.text;
};

// Ollama (local)
const callOllama = async (messages, baseUrl, model) => {
  const url = `${baseUrl.replace(/\/$/, '')}/api/chat`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages, stream: false }),
  });
  if (!res.ok) throw new Error(`Ollama inacessível em ${baseUrl}. Certifique-se de que está rodando: ollama serve`);
  const data = await res.json();
  return data.message?.content || data.response || 'Sem resposta do Ollama.';
};

// ─── Interface Unificada ───────────────────────────────────────────────────────

export const sendMessageToAI = async (userMessage, history = []) => {
  const config = getAIConfig();
  const { provider, model, ollamaUrl } = config;

  const providerDef = PROVIDERS.find(p => p.id === provider);
  if (!providerDef) throw new Error(`Provedor desconhecido: ${provider}`);

  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...history,
    { role: 'user', content: userMessage },
  ];

  const apiKey = providerDef.keyField ? (config[providerDef.keyField] || '') : '';

  // Validação de chave (exceto Ollama)
  if (provider !== 'ollama' && !apiKey) {
    throw new Error(`API Key do ${providerDef.name} não configurada. Vá em ⚙ Configurações.`);
  }

  const selectedModel = model || providerDef.models[0];

  switch (provider) {
    case 'openai':
      return callOpenAICompatible(messages, apiKey, selectedModel, 'https://api.openai.com/v1');

    case 'gemini':
      return callGemini(messages, apiKey, selectedModel);

    case 'claude':
      return callClaude(messages, apiKey, selectedModel);

    case 'groq':
      return callOpenAICompatible(messages, apiKey, selectedModel, 'https://api.groq.com/openai/v1');

    case 'mistral':
      return callOpenAICompatible(messages, apiKey, selectedModel, 'https://api.mistral.ai/v1');

    case 'deepseek':
      return callOpenAICompatible(messages, apiKey, selectedModel, 'https://api.deepseek.com/v1');

    case 'grok':
      return callOpenAICompatible(messages, apiKey, selectedModel, 'https://api.x.ai/v1');

    case 'cohere':
      return callCohere(messages, apiKey, selectedModel);

    case 'ollama':
      return callOllama(messages, ollamaUrl || 'http://localhost:11434', selectedModel);

    default:
      throw new Error(`Provedor não implementado: ${provider}`);
  }
};
