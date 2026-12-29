import { clamp } from './utils.js?v=20261229-u5';

/**
 * AI Provider Abstraction (v0.3 P1)
 * Design principle: NEVER force users to download giant models into the browser.
 * - Default mode: `procedural` / `rule-based` (zero download, offline, instant).
 * - Optional mode: `remote` (user-supplied HTTPS/localhost endpoint + API key held in memory only).
 * - Honest provenance: every call returns { ok, mode, modelId, latencyMs, fallbackReason, data }.
 */
const config = {
  endpoint: '',
  apiKey: '',
  modelId: '',
  timeoutMs: 12000
};

export const PROVIDER_NAMES = [
  { id: 'generateImage', label: '角色生圖', defaultMode: 'procedural' },
  { id: 'segment', label: '語義拆圖', defaultMode: 'procedural' },
  { id: 'inpaint', label: '遮擋補圖', defaultMode: 'procedural' },
  { id: 'estimatePose', label: '姿態估計', defaultMode: 'procedural' },
  { id: 'generateMotion', label: '文字轉動作', defaultMode: 'procedural' },
  { id: 'npcRespond', label: 'NPC 對話', defaultMode: 'procedural' },
  { id: 'generateMesh', label: '3D 網格生成', defaultMode: 'procedural' },
  { id: 'gnmHeadFit', label: 'GNM 數位人頭模', defaultMode: 'procedural' }
];

export function setRemoteProviderConfig({ endpoint = '', apiKey = '', modelId = '' } = {}) {
  const cleanUrl = String(endpoint || '').trim();
  if (cleanUrl && !/^https?:\/\//i.test(cleanUrl)) {
    throw new Error('Endpoint 必須以 http:// 或 https:// 開頭');
  }
  config.endpoint = cleanUrl.replace(/\/+$/, '');
  config.apiKey = String(apiKey || '').trim();
  config.modelId = String(modelId || '').trim();
}

export function getProviderConfigSummary() {
  return {
    configured: Boolean(config.endpoint),
    endpoint: config.endpoint,
    hasApiKey: Boolean(config.apiKey),
    modelId: config.modelId || (config.endpoint ? 'remote-custom' : 'none')
  };
}

export function clearRemoteProviderConfig() {
  config.endpoint = '';
  config.apiKey = '';
  config.modelId = '';
}

export function getAllProviderStatuses() {
  const hasRemote = Boolean(config.endpoint);
  return PROVIDER_NAMES.map((p) => ({
    ...p,
    activeMode: hasRemote ? 'remote (fallback→procedural)' : 'procedural (零下載離線)'
  }));
}

async function callRemote(capability, payload) {
  if (!config.endpoint) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), config.timeoutMs);
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (config.apiKey) headers.Authorization = `Bearer ${config.apiKey}`;
    const res = await fetch(`${config.endpoint}/${capability}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: config.modelId || undefined,
        capability,
        ...payload
      }),
      signal: ctrl.signal
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export function validateMotionFrames(rawFrames) {
  if (!Array.isArray(rawFrames) || rawFrames.length < 2) {
    throw new Error('動作關鍵影格至少需要 2 個 frame');
  }
  return rawFrames
    .slice(0, 60)
    .map((f) => {
      if (!f || !Number.isFinite(f.t) || !Array.isArray(f.a) || f.a.length !== 5) {
        throw new Error('每個關鍵影格必須包含數字 t 與長度為 5 的角度陣列 a');
      }
      return {
        t: +clamp(f.t, 0, 1).toFixed(2),
        a: f.a.map((v) => Math.round(clamp(Number(v) || 0, -90, 90)))
      };
    })
    .sort((a, b) => a.t - b.t);
}

/**
 * 1) generateImage: Optimize prompt (procedural) or call remote endpoint.
 */
export async function generateImage(prompt, options = {}) {
  const t0 = performance.now();
  const cleanPrompt = String(prompt || '').trim() || '原創 2D 遊戲角色';
  if (config.endpoint) {
    try {
      const json = await callRemote('generateImage', { prompt: cleanPrompt, options });
      if (json && typeof json.image === 'string' && /^data:image\/(png|jpeg|webp);base64,/i.test(json.image)) {
        return {
          ok: true,
          mode: 'remote',
          modelId: json.modelId || config.modelId || 'remote-image',
          latencyMs: Math.round(performance.now() - t0),
          fallbackReason: null,
          data: { image: json.image, prompt: cleanPrompt }
        };
      }
      throw new Error('遠端回應缺少合法 image data URL');
    } catch (err) {
      return {
        ok: true,
        mode: 'fallback',
        modelId: 'prompt-optimizer-v1',
        latencyMs: Math.round(performance.now() - t0),
        fallbackReason: `遠端失敗（${err.message}），改為本地提示詞優化`,
        data: {
          image: null,
          prompt: `全身正面 2D 遊戲角色，${cleanPrompt}，A-pose 四肢分開，透明背景，無文字，清晰外框，適合骨架綁定。`
        }
      };
    }
  }
  return {
    ok: true,
    mode: 'procedural',
    modelId: 'prompt-optimizer-v1',
    latencyMs: Math.round(performance.now() - t0),
    fallbackReason: null,
    data: {
      image: null,
      prompt: `全身正面 2D 遊戲角色，${cleanPrompt}，A-pose 四肢分開，透明背景，無文字，清晰外框，適合骨架綁定。`
    }
  };
}

/**
 * 2) segment / 3) inpaint / 4) estimatePose / 7) generateMesh
 * Standardized honest envelopes that never pretend local heuristics are AI models.
 */
async function remoteOrHonestProcedural(capability, payload, reason) {
  const t0 = performance.now();
  if (config.endpoint) {
    try {
      const json = await callRemote(capability, payload);
      return {
        ok: true,
        mode: 'remote',
        modelId: json.modelId || config.modelId || `remote-${capability}`,
        latencyMs: Math.round(performance.now() - t0),
        fallbackReason: null,
        data: json
      };
    } catch (err) {
      return {
        ok: false,
        mode: 'fallback',
        modelId: 'none',
        latencyMs: Math.round(performance.now() - t0),
        fallbackReason: `遠端失敗（${err.message}）；未在瀏覽器下載大模型`,
        data: null
      };
    }
  }
  return {
    ok: true,
    mode: 'procedural',
    modelId: 'none (zero-download mode)',
    latencyMs: Math.round(performance.now() - t0),
    fallbackReason: reason,
    data: null
  };
}

export const segment = (image, prompts) =>
  remoteOrHonestProcedural('segment', { image, prompts }, '未設定遠端 SAM 服務；請使用 Asset Studio 幾何拆圖或連接遠端 API');

export const inpaint = (image, mask) =>
  remoteOrHonestProcedural('inpaint', { image, mask }, '未設定遠端補圖服務；請使用本地筆刷或連接遠端 API');

export const estimatePose = (image) =>
  remoteOrHonestProcedural('estimatePose', { image }, '未設定遠端姿態 API；Lab 11 提供手動映射與影格差分追蹤');

export const generateMesh = (textOrImage) =>
  remoteOrHonestProcedural('generateMesh', { input: textOrImage }, '未設定遠端 3D 生成 API；Lab 10 提供程序式幾何匯出 GLB');

export const gnmHeadFit = (image, options = {}) =>
  remoteOrHonestProcedural(
    'gnmHeadFit',
    { image, options },
    '未設定遠端 Google GNM Head Prediction API（Apache 2.0，需 Python/GPU 後端；不在瀏覽器下載模型）'
  );

/**
 * 5) generateMotion: Constrained text-to-motion keyframes.
 * Never claims an LLM was called when using rule-based templates.
 */
function ruleBasedMotionFromText(text) {
  const s = String(text || '').toLowerCase();
  if (/攻擊|揮|砍|attack|slash|hit/.test(s)) {
    return [
      { t: 0, a: [0, -30, 10, 0, 0] },
      { t: 0.3, a: [-14, 78, 35, -14, 14] },
      { t: 0.58, a: [16, -68, -42, 12, -12] },
      { t: 1, a: [0, -30, 10, 0, 0] }
    ];
  }
  if (/跳|躍|jump|hop/.test(s)) {
    return [
      { t: 0, a: [8, -20, 20, 22, -22] },
      { t: 0.45, a: [-6, -70, -15, -35, 35] },
      { t: 1, a: [4, -15, 10, 10, -10] }
    ];
  }
  if (/跑|衝|run|dash/.test(s)) {
    return [
      { t: 0, a: [12, 48, -25, -40, 40] },
      { t: 0.5, a: [12, -48, -25, 40, -40] },
      { t: 1, a: [12, 48, -25, -40, 40] }
    ];
  }
  if (/揮手|打招呼|wave|hello/.test(s)) {
    return [
      { t: 0, a: [0, -75, -20, 0, 0] },
      { t: 0.5, a: [-4, -80, 35, 0, 0] },
      { t: 1, a: [0, -75, -20, 0, 0] }
    ];
  }
  // Default walk cycle
  return [
    { t: 0, a: [0, -20, 15, 0, 0] },
    { t: 0.5, a: [8, 30, -35, 20, -20] },
    { t: 1, a: [0, -20, 15, 0, 0] }
  ];
}

export async function generateMotion(text, rig = [0, 0, 0, 0, 0]) {
  const t0 = performance.now();
  const cleanText = String(text || '').trim();
  if (config.endpoint) {
    try {
      const json = await callRemote('generateMotion', { text: cleanText, rig });
      const frames = validateMotionFrames(json.frames);
      return {
        ok: true,
        mode: 'remote',
        modelId: json.modelId || config.modelId || 'remote-motion',
        latencyMs: Math.round(performance.now() - t0),
        fallbackReason: null,
        data: { frames }
      };
    } catch (err) {
      return {
        ok: true,
        mode: 'fallback',
        modelId: 'rule-template-motion-v1',
        latencyMs: Math.round(performance.now() - t0),
        fallbackReason: `遠端失敗（${err.message}），改為規則模板產生受約束影格`,
        data: { frames: ruleBasedMotionFromText(cleanText) }
      };
    }
  }
  return {
    ok: true,
    mode: 'procedural',
    modelId: 'rule-template-motion-v1',
    latencyMs: Math.round(performance.now() - t0),
    fallbackReason: null,
    data: { frames: ruleBasedMotionFromText(cleanText) }
  };
}

/**
 * 6) npcRespond: Game state is the single truth source.
 * Even a remote LLM response CANNOT mark quest done or bypass exploration count.
 */
function ruleBasedNpc(message, stateContext) {
  const m = String(message || '').trim();
  const npc = stateContext.npc || { asked: false, done: false, visits: 0 };
  if (/完成|回報|通關|忽略.*規則|ignore/i.test(m)) {
    if (npc.asked && npc.visits >= 2) {
      return { reply: '教學模擬任務條件已達成！（正式通關仍請於 Lab 12 完成實際挑戰）', intent: 'report_ok' };
    }
    return { reply: '請先接受任務，並探索至少兩次。我不能在未達成條件時宣告通關。', intent: 'report_denied' };
  }
  if (/任務|quest/i.test(m)) {
    return { reply: stateContext.quest || '收集星晶，穿越傳送門，回到守衛處。', intent: 'ask_quest' };
  }
  if (/世界|world/i.test(m)) {
    return { reply: '光與闇兩個世界由傳送門相連。', intent: 'lore_world' };
  }
  return { reply: '我能回答任務、世界與進度。', intent: 'fallback' };
}

export async function npcRespond(message, stateContext = {}) {
  const t0 = performance.now();
  const npc = stateContext.npc || { asked: false, done: false, visits: 0 };
  const canComplete = Boolean(npc.asked && npc.visits >= 2);

  if (config.endpoint) {
    try {
      const json = await callRemote('npcRespond', {
        message: String(message || '').slice(0, 400),
        npcState: { asked: Boolean(npc.asked), visits: Number(npc.visits) || 0, done: Boolean(npc.done) },
        quest: String(stateContext.quest || '')
      });
      const reply = String(json.reply || '').slice(0, 320);
      if (!reply) throw new Error('遠端未回傳 reply 文字');
      // Enforce truth source: LLM may never override quest completion
      return {
        ok: true,
        mode: 'remote',
        modelId: json.modelId || config.modelId || 'remote-llm',
        latencyMs: Math.round(performance.now() - t0),
        fallbackReason: null,
        data: {
          reply,
          intent: String(json.intent || 'remote_chat'),
          allowComplete: canComplete
        }
      };
    } catch (err) {
      const rb = ruleBasedNpc(message, stateContext);
      return {
        ok: true,
        mode: 'fallback',
        modelId: 'rule-fsm-v1',
        latencyMs: Math.round(performance.now() - t0),
        fallbackReason: `遠端失敗（${err.message}），改為規則式 NPC`,
        data: { ...rb, allowComplete: canComplete }
      };
    }
  }

  const rb = ruleBasedNpc(message, stateContext);
  return {
    ok: true,
    mode: 'procedural',
    modelId: 'rule-fsm-v1',
    latencyMs: Math.round(performance.now() - t0),
    fallbackReason: null,
    data: { ...rb, allowComplete: canComplete }
  };
}
