import { SCHEMA_VERSION, STORAGE_KEY, LEGACY_STORAGE_KEY, MAX_IMPORT_BYTES, weapons } from './config.js?v=20261229-u5';
import { pixelTemplate, mapGen } from './geometry.js?v=20261229-u5';
import { clamp } from './utils.js?v=20261229-u5';

export function defaults() {
  return {
    v: SCHEMA_VERSION,
    name: '星界雙城',
    pixels: pixelTemplate(),
    image: '',
    activeAssetId: null,
    rig: [0, -20, 15, 0, 0],
    frames: [
      { t: 0, a: [0, -20, 15, 0, 0] },
      { t: 0.5, a: [8, 30, -35, 20, -20] },
      { t: 1, a: [0, -20, 15, 0, 0] }
    ],
    equipment: 'sword',
    shield: false,
    seed: 42,
    maps: [mapGen(42, 0), mapGen(142, 1)],
    side: 0,
    gravity: 850,
    jump: 340,
    speed: 145,
    npc: { asked: false, done: false, visits: 0 },
    vfx: { count: 40, spread: 3, color: '#ffb65c', gravity: 55 },
    audio: { wave: 'square', freq: 440, duration: 0.25 },
    mesh: { type: 'box', size: 1, color: '#74e6bd' },
    quest: '收集星晶，穿越傳送門，回到守衛處。',
    renderStyle: 'pixel', // 'pixel' | 'rig'
    mode: 'teach', // 'teach' | 'expert'
    assetsMeta: []
  };
}

function isHexColor(s) {
  return typeof s === 'string' && (!s || /^#[0-9a-f]{6}$/i.test(s));
}

function isSafeImageUrl(s) {
  return typeof s === 'string' && (!s || /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(s));
}

/**
 * Validates and migrates a v1 or v2 project object into a sanitized v2 state.
 * Throws a descriptive Error if the input is structurally invalid.
 */
export function migrateAndValidate(raw) {
  if (!raw || typeof raw !== 'object') {
    throw new Error('專案資料不是有效的 JSON 物件');
  }
  const version = raw.v;
  if (version !== 1 && version !== SCHEMA_VERSION) {
    throw new Error(`不支援的專案版本：${String(version)}（僅接受 v1 或 v2）`);
  }

  // Size guard on serialized string
  try {
    const size = JSON.stringify(raw).length;
    if (size > MAX_IMPORT_BYTES) {
      throw new Error(`專案檔過大（${(size / 1e6).toFixed(1)} MB，上限 15 MB）`);
    }
  } catch (e) {
    if (e.message.includes('專案檔過大')) throw e;
    throw new Error('專案資料無法序列化');
  }

  if (!Array.isArray(raw.pixels) || (raw.pixels.length !== 256 && raw.pixels.length !== 1024) || !raw.pixels.every(isHexColor)) {
    throw new Error('pixels 欄位必須是 256（16×16）或 1024（32×32）個十六進位色碼或空字串');
  }
  if (!isSafeImageUrl(raw.image ?? '')) {
    throw new Error('image 欄位必須是空字串或合法的 PNG/JPEG/WebP data URL');
  }
  if (!Array.isArray(raw.maps) || raw.maps.length !== 2 ||
      !raw.maps.every((m) => Array.isArray(m) && m.length === 240 && m.every((x) => Number.isInteger(x) && x >= 0 && x <= 4))) {
    throw new Error('maps 欄位必須是兩張 20×12（240 格）且 tile 值為 0..4 的陣列');
  }
  if (!Array.isArray(raw.rig) || raw.rig.length !== 5 || !raw.rig.every(Number.isFinite)) {
    throw new Error('rig 欄位必須包含 5 個有限數值角度');
  }
  if (!Array.isArray(raw.frames) || raw.frames.length === 0 ||
      !raw.frames.every((f) => f && Number.isFinite(f.t) && Array.isArray(f.a) && f.a.length === 5 && f.a.every(Number.isFinite))) {
    throw new Error('frames 欄位必須包含至少一個合法的關鍵影格');
  }
  if (!raw.vfx || !raw.audio || !raw.mesh || !raw.npc) {
    throw new Error('缺少必要的 vfx / audio / mesh / npc 區塊');
  }
  if (![raw.gravity, raw.jump, raw.speed].every(Number.isFinite)) {
    throw new Error('物理參數 gravity / jump / speed 必須為數字');
  }

  const base = defaults();
  const validWaves = ['sine', 'square', 'triangle', 'sawtooth'];
  const validMeshes = ['box', 'crystal', 'cone'];

  const frames = raw.frames
    .slice(0, 120)
    .map((f) => ({
      t: +clamp(f.t, 0, 1).toFixed(3),
      a: f.a.map((ang) => clamp(ang, -120, 120))
    }))
    .sort((a, b) => a.t - b.t);

  const sanitized = {
    ...base,
    v: SCHEMA_VERSION,
    name: String(raw.name || base.name).slice(0, 60),
    pixels: raw.pixels.map((c) => (c ? c.toLowerCase() : '')),
    image: raw.image || '',
    activeAssetId: typeof raw.activeAssetId === 'string' ? raw.activeAssetId.slice(0, 80) : null,
    rig: raw.rig.map((ang) => clamp(ang, -120, 120)),
    frames,
    equipment: Object.prototype.hasOwnProperty.call(weapons, raw.equipment) ? raw.equipment : 'sword',
    shield: Boolean(raw.shield),
    seed: (Number(raw.seed) || 0) >>> 0,
    maps: raw.maps.map((m) => m.slice()),
    side: raw.side === 1 ? 1 : 0,
    gravity: clamp(raw.gravity, 100, 1600),
    jump: clamp(raw.jump, 150, 600),
    speed: clamp(raw.speed, 40, 300),
    npc: {
      asked: Boolean(raw.npc.asked),
      done: Boolean(raw.npc.done),
      visits: Math.max(0, Math.min(9999, Math.floor(Number(raw.npc.visits) || 0)))
    },
    vfx: {
      count: clamp(Math.round(Number(raw.vfx.count) || 40), 5, 150),
      spread: clamp(Number(raw.vfx.spread) || 3, 1, 8),
      color: isHexColor(raw.vfx.color) && raw.vfx.color ? raw.vfx.color : '#ffb65c',
      gravity: clamp(Number.isFinite(raw.vfx.gravity) ? raw.vfx.gravity : 55, -100, 200)
    },
    audio: {
      wave: validWaves.includes(raw.audio.wave) ? raw.audio.wave : 'square',
      freq: clamp(Number(raw.audio.freq) || 440, 100, 1600),
      duration: clamp(Number(raw.audio.duration) || 0.25, 0.05, 1.5)
    },
    mesh: {
      type: validMeshes.includes(raw.mesh.type) ? raw.mesh.type : 'box',
      size: clamp(Number(raw.mesh.size) || 1, 0.4, 2),
      color: isHexColor(raw.mesh.color) && raw.mesh.color ? raw.mesh.color : '#74e6bd'
    },
    quest: String(raw.quest || base.quest).slice(0, 240),
    renderStyle: raw.renderStyle === 'rig' ? 'rig' : 'pixel',
    mode: raw.mode === 'expert' ? 'expert' : 'teach',
    assetsMeta: Array.isArray(raw.assetsMeta) ? raw.assetsMeta.slice(0, 100) : []
  };

  return sanitized;
}

export function loadInitialState() {
  if (typeof localStorage === 'undefined') return defaults();
  try {
    const rawV2 = localStorage.getItem(STORAGE_KEY);
    if (rawV2) return migrateAndValidate(JSON.parse(rawV2));
  } catch {
    // Fall through to legacy v1
  }
  try {
    const rawV1 = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (rawV1) {
      const migrated = migrateAndValidate(JSON.parse(rawV1));
      saveState(migrated);
      return migrated;
    }
  } catch {
    // Return defaults
  }
  return defaults();
}

let demoMode = false;
export function setDemoMode(flag) {
  demoMode = Boolean(flag);
}
export function isDemoMode() {
  return demoMode;
}

export function saveState(state) {
  if (demoMode) return true;
  if (typeof localStorage === 'undefined') return true;
  try {
    // Keep localStorage lean: omit large inline images if already stored in IndexedDB?
    // For backward compatibility and standalone export, store full state while catching quota errors.
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    try {
      const compact = { ...state, image: '' };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
      return false;
    } catch {
      return false;
    }
  }
}
