// 大彩蛋 B「Konami 密技」— 全站共用模組
// 載入點：index.html 經 js/app.js import；asset-studio.html 直接載入本模組。
// 樣式由本模組注入，兩頁不需各自貼 CSS。輸入 ↑↑↓↓←→←→BA 切換 8-bit 模式，
// 探索 10 個不同 lab 後彈窗提示密技存在（只提示一次）。
// 純函式（matcher / shouldShowHint）可被 node 測試直接 import，不碰 DOM。

export const KONAMI_SEQUENCE = [
  'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown',
  'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight',
  'b', 'a'
];
export const HINT_THRESHOLD = 10;

const LS_VISITED = 'cavedu-aigame-konami-visited';
const LS_HINT_SHOWN = 'cavedu-aigame-konami-hint-shown';
const LS_UNLOCKED = 'cavedu-aigame-konami-unlocked';
const LS_8BIT = 'cavedu-aigame-konami-8bit';
const KEY_GAP_MS = 5000; // 相鄰按鍵超過 5 秒視為重新開始，避免跨時段誤觸

// 正規化鍵名：方向鍵保留原名，字母轉小寫，其餘回 null（代表打斷序列）
export function normalizeKey(key) {
  if (typeof key !== 'string') return null;
  if (key.startsWith('Arrow')) return key;
  if (key.length === 1) return key.toLowerCase();
  return null;
}

// 序列比對器：回傳目前已連續命中的前綴長度；命中完整序列時 matched=true 並歸零。
// 用「最長前綴後綴」回退，連按 ↑↑↑↓… 這類重疊輸入也能正確接續。
export function createSequenceMatcher(sequence = KONAMI_SEQUENCE) {
  let progress = 0;
  return {
    get progress() { return progress; },
    reset() { progress = 0; },
    feed(rawKey) {
      const key = normalizeKey(rawKey);
      if (key === null) { progress = 0; return { progress, matched: false }; }
      const candidate = sequence.slice(0, progress).concat(key);
      let next = Math.min(candidate.length, sequence.length);
      while (next > 0) {
        const suffix = candidate.slice(candidate.length - next);
        if (suffix.every((k, i) => k === sequence[i])) break;
        next--;
      }
      progress = next;
      if (progress === sequence.length) {
        progress = 0;
        return { progress, matched: true };
      }
      return { progress, matched: false };
    }
  };
}

export function shouldShowHint({ visitedCount, hintShown, unlocked }) {
  return visitedCount >= HINT_THRESHOLD && !hintShown && !unlocked;
}

// ---------- 以下為瀏覽器端行為（node import 時不執行） ----------

const memoryFallback = new Map();
const store = {
  get(k) {
    try { return localStorage.getItem(k); } catch { return memoryFallback.get(k) ?? null; }
  },
  set(k, v) {
    try { localStorage.setItem(k, v); } catch { memoryFallback.set(k, v); }
  }
};

function readVisited() {
  try {
    const arr = JSON.parse(store.get(LS_VISITED) || '[]');
    return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : [];
  } catch { return []; }
}

let initialized = false;
let matcher = createSequenceMatcher();
let lastKeyAt = 0;
let padEl = null;
let exitChipEl = null;
let toastEl = null;
let hintEl = null;
let lastFocus = null;

function is8bit() {
  return document.documentElement.classList.contains('konami-8bit');
}

function beep(on) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const notes = on ? [659.25, 987.77, 1318.5] : [987.77, 659.25];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.05, ctx.currentTime + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.09 + 0.12);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.09);
      osc.stop(ctx.currentTime + i * 0.09 + 0.13);
    });
    setTimeout(() => ctx.close().catch(() => {}), 600);
  } catch { /* 音效失敗不影響模式切換 */ }
}

function showToast(text) {
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.className = 'konami-toast';
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastEl);
  }
  toastEl.textContent = text;
  toastEl.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toastEl.classList.remove('show'), 3200);
}

function set8bit(on, { announce = true } = {}) {
  document.documentElement.classList.toggle('konami-8bit', on);
  store.set(LS_8BIT, on ? '1' : '0');
  if (exitChipEl) exitChipEl.hidden = !on;
  if (announce) {
    showToast(on ? '★ 30 LIVES! 8-BIT MODE ON（再輸入一次密技或按右下角切回）' : '8-BIT MODE OFF，回到現代了。');
    beep(on);
  }
}

function toggle8bit() {
  const on = !is8bit();
  if (on) store.set(LS_UNLOCKED, '1');
  set8bit(on);
  closePad();
}

function feedKey(rawKey) {
  const now = Date.now();
  if (now - lastKeyAt > KEY_GAP_MS) matcher.reset();
  lastKeyAt = now;
  const { progress, matched } = matcher.feed(rawKey);
  updatePadProgress(progress);
  if (matched) toggle8bit();
  return matched;
}

function isEditableTarget(e) {
  const t = e.target;
  if (!t || typeof t !== 'object') return false;
  if (t.isContentEditable) return true;
  const tag = t.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') {
    const type = (t.type || 'text').toLowerCase();
    return !['button', 'checkbox', 'radio', 'range', 'color', 'file', 'submit', 'reset'].includes(type);
  }
  return false;
}

function onKeydown(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (isEditableTarget(e)) return;
  // 提示彈窗開著時 Esc 關閉，不吃密技
  if (hintEl && !hintEl.hidden) {
    if (e.key === 'Escape') closeHint();
    return;
  }
  feedKey(e.key);
}

// ---------- 觸控手把 ----------

function updatePadProgress(progress) {
  if (!padEl) return;
  const dots = padEl.querySelector('.konami-pad-dots');
  if (dots) {
    dots.textContent = KONAMI_SEQUENCE.map((_, i) => (i < progress ? '●' : '○')).join(' ');
  }
}

function closePad() {
  if (padEl) padEl.hidden = true;
  matcher.reset();
  updatePadProgress(0);
}

function buildPad() {
  padEl = document.createElement('div');
  padEl.className = 'konami-pad';
  padEl.hidden = true;
  padEl.setAttribute('role', 'group');
  padEl.setAttribute('aria-label', '密技手把：依序點方向鍵與 B、A');
  padEl.innerHTML = `
    <div class="konami-pad-head">
      <span>SECRET PAD</span>
      <button type="button" class="konami-pad-close" aria-label="關閉手把">✕</button>
    </div>
    <div class="konami-pad-dots" aria-hidden="true"></div>
    <div class="konami-pad-body">
      <div class="konami-dpad">
        <span></span><button type="button" data-konami-key="ArrowUp" aria-label="上">↑</button><span></span>
        <button type="button" data-konami-key="ArrowLeft" aria-label="左">←</button><span class="konami-dpad-center"></span><button type="button" data-konami-key="ArrowRight" aria-label="右">→</button>
        <span></span><button type="button" data-konami-key="ArrowDown" aria-label="下">↓</button><span></span>
      </div>
      <div class="konami-ab">
        <button type="button" data-konami-key="b" aria-label="B 鈕">B</button>
        <button type="button" data-konami-key="a" aria-label="A 鈕">A</button>
      </div>
    </div>`;
  padEl.querySelector('.konami-pad-close').addEventListener('click', closePad);
  padEl.querySelectorAll('[data-konami-key]').forEach((btn) => {
    btn.addEventListener('click', () => feedKey(btn.dataset.konamiKey));
  });
  document.body.appendChild(padEl);
  updatePadProgress(0);
}

function openPad() {
  if (!padEl) buildPad();
  padEl.hidden = false;
}

// ---------- 探索提示彈窗 ----------

function closeHint() {
  if (!hintEl) return;
  hintEl.hidden = true;
  store.set(LS_HINT_SHOWN, '1');
  if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
}

function showHint() {
  if (!hintEl) {
    hintEl = document.createElement('div');
    hintEl.className = 'konami-hint-backdrop';
    hintEl.innerHTML = `
      <div class="konami-hint" role="dialog" aria-modal="true" aria-labelledby="konamiHintTitle">
        <div class="konami-hint-kicker">SECRET FOUND?</div>
        <h2 id="konamiHintTitle">你已經探索 10 個實驗了</h2>
        <p>傳說這個實驗室藏了一個老玩家都懂的密技。鍵盤上敲一串方向鍵——
           從 <b>↑ ↑ ↓ ↓</b> 開始，後面就靠你的手指記憶了。敲對了，整個網站會變回 8-bit 年代。</p>
        <p class="konami-hint-sub">沒有鍵盤？點右下角的手把，用手指點也算數。</p>
        <div class="konami-hint-actions">
          <button type="button" class="konami-hint-pad">打開手把試試</button>
          <button type="button" class="konami-hint-close">知道了</button>
        </div>
      </div>`;
    hintEl.addEventListener('click', (e) => { if (e.target === hintEl) closeHint(); });
    hintEl.querySelector('.konami-hint-close').addEventListener('click', closeHint);
    hintEl.querySelector('.konami-hint-pad').addEventListener('click', () => {
      closeHint();
      openPad();
    });
    document.body.appendChild(hintEl);
  }
  lastFocus = document.activeElement;
  hintEl.hidden = false;
  const btn = hintEl.querySelector('.konami-hint-close');
  if (btn) btn.focus();
}

// app.js 在每次切換 lab 時呼叫；記錄不同 lab，滿 10 個且未提示/未解鎖才彈窗。
export function trackLabVisit(labId) {
  if (typeof document === 'undefined' || !labId) return;
  const visited = readVisited();
  if (!visited.includes(labId)) {
    visited.push(labId);
    store.set(LS_VISITED, JSON.stringify(visited));
  }
  const eligible = shouldShowHint({
    visitedCount: visited.length,
    hintShown: store.get(LS_HINT_SHOWN) === '1',
    unlocked: store.get(LS_UNLOCKED) === '1'
  });
  if (eligible) {
    // 等 lab 畫面先渲染完再彈，不打斷切換當下
    setTimeout(() => {
      if (store.get(LS_HINT_SHOWN) !== '1' && store.get(LS_UNLOCKED) !== '1') showHint();
    }, 650);
  }
}

// ---------- 樣式（注入一次，兩頁共用） ----------

const CSS = `
.konami-dock{position:fixed;right:14px;bottom:14px;z-index:10001;display:flex;flex-direction:column;align-items:flex-end;gap:8px}
.konami-pad-btn{width:46px;height:46px;border-radius:50%;border:1px solid #38506a;background:#14202fd9;color:#a3b2c6;font-size:19px;line-height:1;cursor:pointer;opacity:.75;transition:opacity .15s,border-color .15s,color .15s}
.konami-pad-btn:hover,.konami-pad-btn:focus-visible{opacity:1;border-color:#74e6bd;color:#74e6bd;outline:2px solid #74e6bd55}
.konami-exit{border:2px solid #ffe600;background:#000;color:#ffe600;font:700 12px/1 ui-monospace,"Courier New",monospace;padding:9px 12px;cursor:pointer;box-shadow:4px 4px 0 #ff3860}
.konami-exit[hidden]{display:none}
.konami-pad{position:fixed;right:14px;bottom:70px;z-index:10002;width:248px;background:#10101add;border:3px solid #e8e8e8;box-shadow:6px 6px 0 #000;color:#e8ffe8;font-family:ui-monospace,"Courier New",monospace;padding:12px}
.konami-pad[hidden]{display:none}
.konami-pad-head{display:flex;justify-content:space-between;align-items:center;font-size:12px;letter-spacing:2px;color:#ffe600}
.konami-pad-close{background:none;border:none;color:#e8ffe8;font-size:15px;cursor:pointer;padding:2px 6px}
.konami-pad-dots{text-align:center;font-size:11px;letter-spacing:2px;color:#33ff66;margin:8px 0 10px;min-height:14px}
.konami-pad-body{display:flex;justify-content:space-between;align-items:center;gap:10px}
.konami-dpad{display:grid;grid-template-columns:repeat(3,38px);grid-template-rows:repeat(3,38px)}
.konami-dpad button{background:#222;border:2px solid #888;color:#fff;font-size:17px;cursor:pointer;padding:0}
.konami-dpad button:active{background:#ffe600;color:#000}
.konami-dpad-center{background:#222;border:2px solid #888}
.konami-ab{display:flex;gap:10px;align-items:flex-end}
.konami-ab button{width:46px;height:46px;border-radius:50%;border:3px solid #7a0c1e;background:#d61c3c;color:#fff;font:800 16px ui-monospace,monospace;cursor:pointer}
.konami-ab button:active{background:#ffe600;color:#000}
.konami-ab button[data-konami-key="a"]{margin-bottom:18px}
.konami-toast{position:fixed;top:18px;left:50%;transform:translate(-50%,-16px);z-index:10003;background:#000;color:#33ff66;border:3px solid #33ff66;box-shadow:5px 5px 0 #ff3860;font:700 14px/1.5 ui-monospace,"Courier New",monospace;padding:10px 18px;opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;max-width:calc(100vw - 32px);text-align:center}
.konami-toast.show{opacity:1;transform:translate(-50%,0)}
.konami-hint-backdrop{position:fixed;inset:0;z-index:10004;background:#050912cc;display:grid;place-items:center;padding:16px}
.konami-hint-backdrop[hidden]{display:none}
.konami-hint{max-width:440px;width:100%;background:#10101a;color:#e8ffe8;border:3px solid #ffe600;box-shadow:8px 8px 0 #ff3860;padding:22px;font-family:ui-monospace,"Courier New",monospace}
.konami-hint-kicker{font-size:11px;letter-spacing:3px;color:#33ff66}
.konami-hint h2{margin:8px 0 10px;font-size:20px;color:#ffe600}
.konami-hint p{margin:0 0 10px;font-size:14px;line-height:1.7}
.konami-hint b{color:#33ff66}
.konami-hint-sub{color:#a3b2c6;font-size:13px}
.konami-hint-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}
.konami-hint-actions button{font:700 13px ui-monospace,monospace;padding:10px 14px;cursor:pointer;border:2px solid #e8e8e8;background:#000;color:#e8ffe8;box-shadow:4px 4px 0 #33ff66}
.konami-hint-actions button:hover,.konami-hint-actions button:focus-visible{background:#ffe600;color:#000;outline:none}

/* ===== 8-BIT MODE ===== */
html.konami-8bit{
  --bg:#000;--panel:#0a0a14;--line:#3a3a5e;--text:#e8ffe8;--muted:#9fd8a8;
  --accent:#33ff66;--gold:#ffe600;--warn:#ff3860;
  --mint:#33ff66;--orange:#ffe600;
}
html.konami-8bit body{
  background:#000;background-image:repeating-conic-gradient(#0a0a14 0% 25%,#000 0% 50%);background-size:8px 8px;
  color:#e8ffe8;
  font-family:"Press Start 2P",ui-monospace,"Courier New","Noto Sans TC",monospace;
  letter-spacing:.4px;
}
html.konami-8bit *{border-radius:0!important}
html.konami-8bit h1,html.konami-8bit h2,html.konami-8bit h3{
  text-transform:uppercase;text-shadow:3px 3px 0 #ff3860,6px 6px 0 #1e3a8a;
}
html.konami-8bit a{color:#ffe600}
html.konami-8bit button,html.konami-8bit select,
html.konami-8bit input:not([type=range]):not([type=color]):not([type=checkbox]),
html.konami-8bit textarea{
  background:#0a0a14;color:#e8ffe8;border:2px solid #e8e8e8;box-shadow:3px 3px 0 #3a3a5e;
}
html.konami-8bit button:hover,html.konami-8bit button:focus-visible{color:#ffe600;border-color:#ffe600}
html.konami-8bit button.primary,html.konami-8bit .site-nav a.current{background:#33ff66;color:#000;border-color:#33ff66}
html.konami-8bit aside,html.konami-8bit article,html.konami-8bit .panel,
html.konami-8bit .learn div,html.konami-8bit .ai-dialog{
  background:#0a0a14;border:2px solid #3a3a5e;box-shadow:5px 5px 0 #1e1e3a;
}
html.konami-8bit img,html.konami-8bit canvas,html.konami-8bit video{
  image-rendering:pixelated;filter:contrast(1.15) saturate(1.4);
}
html.konami-8bit .badge,html.konami-8bit .chip{border:2px solid #33ff66;color:#33ff66}
html.konami-8bit .hero-steps li{background:#0a0a14;border:2px solid #ffe600}
html.konami-8bit .hero-steps b{background:#ffe600;color:#000}
html.konami-8bit body::after{
  content:"";position:fixed;inset:0;z-index:9998;pointer-events:none;
  background:repeating-linear-gradient(to bottom,rgba(0,0,0,.28) 0 1px,transparent 1px 3px);
}
html.konami-8bit .konami-pad-btn{opacity:1;border:2px solid #ffe600;color:#ffe600;background:#000}
@media (prefers-reduced-motion:no-preference){
  html.konami-8bit .konami-exit{animation:konami-blink 1.2s steps(2,start) infinite}
  @keyframes konami-blink{50%{background:#ffe600;color:#000}}
}
`;

export function initKonami() {
  if (typeof document === 'undefined' || initialized) return;
  initialized = true;

  const style = document.createElement('style');
  style.id = 'konami-style';
  style.textContent = CSS;
  document.head.appendChild(style);

  const dock = document.createElement('div');
  dock.className = 'konami-dock';
  exitChipEl = document.createElement('button');
  exitChipEl.type = 'button';
  exitChipEl.className = 'konami-exit';
  exitChipEl.textContent = '8-BIT MODE ✕ 切回';
  exitChipEl.hidden = true;
  exitChipEl.addEventListener('click', () => set8bit(false));
  const padBtn = document.createElement('button');
  padBtn.type = 'button';
  padBtn.className = 'konami-pad-btn';
  padBtn.textContent = '✚';
  padBtn.title = '密技手把';
  padBtn.setAttribute('aria-label', '開啟密技手把（觸控輸入密技）');
  padBtn.addEventListener('click', () => {
    if (padEl && !padEl.hidden) closePad(); else openPad();
  });
  dock.append(exitChipEl, padBtn);
  document.body.appendChild(dock);

  window.addEventListener('keydown', onKeydown);

  // ?egg=1 直達：直接開啟 8-bit（不影響密技/探索解鎖）
  if (new URLSearchParams(location.search).get('egg') === '1') { store.set(LS_UNLOCKED, '1'); set8bit(true); }
  // 跨頁延續：上次離開時是 8-bit，這次進來維持（切回鈕會顯示）
  else if (store.get(LS_8BIT) === '1') set8bit(true, { announce: false });

  // 供自動化檢查
  window.__CAVEDU_KONAMI__ = {
    is8bit,
    toggle: toggle8bit,
    visitedCount: () => readVisited().length
  };
}

// module script 預設 defer，DOM 已就緒；直接初始化
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initKonami);
  } else {
    initKonami();
  }
}
