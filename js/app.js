import { LABS, MAX_IMPORT_BYTES } from './core/config.js?v=20261229-u5';
import { $, esc, dl, on, canvasHtml } from './core/utils.js?v=20261229-u5';
import { defaults, loadInitialState, saveState, migrateAndValidate } from './core/state.js?v=20261229-u5';
import { isAssetStudioV1, importFromAssetStudio } from './core/adapter.js?v=20261229-u5';
import {
  setRemoteProviderConfig,
  clearRemoteProviderConfig,
  getProviderConfigSummary,
  getAllProviderStatuses
} from './core/providers.js?v=20261229-u5';
import { runGame } from './runtime/game.js?v=20261229-u5';
import { pixelTemplate } from './core/geometry.js?v=20261229-u5';
import { startTour } from './core/tour.js?v=20261230-u6';
import { trackLabVisit } from './konami.js?v=20261229-u5'; // 大彩蛋 B：Konami 密技（import 即初始化）
import { mountFunEgg } from './fun-eggs-game.js?v=20261229-u5'; // 每 lab 惡趣味小彩蛋

import { renderCharacter } from './labs/01-character.js?v=20261229-u5';
import { renderRigging } from './labs/02-rigging.js?v=20261229-u5';
import { renderMotion } from './labs/03-motion.js?v=20261229-u5';
import { renderEquipment } from './labs/04-equipment.js?v=20261229-u5';
import { renderWorld } from './labs/05-world.js?v=20261229-u5';
import { renderPhysics } from './labs/06-physics.js?v=20261229-u5';
import { renderNpc } from './labs/07-npc.js?v=20261229-u5';
import { renderVfx } from './labs/08-vfx.js?v=20261229-u5';
import { renderAudio } from './labs/09-audio.js?v=20261229-u5';
import { renderMesh } from './labs/10-mesh.js?v=20261229-u5';
import { renderMocap } from './labs/11-mocap.js?v=20261229-u5';
import { renderComposer } from './labs/12-composer.js?v=20261229-u5';
import { renderSimReady } from './labs/13-simready.js?v=20261229-u5';

const RENDERERS = [
  renderCharacter,
  renderRigging,
  renderMotion,
  renderEquipment,
  renderWorld,
  renderPhysics,
  renderNpc,
  renderVfx,
  renderAudio,
  renderMesh,
  renderMocap,
  renderComposer,
  renderSimReady
];

const state = loadInitialState();
let currentLab = 0;
let rafId = 0;
let cleanupFn = () => {};
let activeGame = null;

function persist() {
  saveState(state);
}

function status(msg) {
  const el = $('#status');
  if (el) el.textContent = msg;
}

function stopLoopAndCleanup() {
  cancelAnimationFrame(rafId);
  rafId = 0;
  try { cleanupFn(); } catch {}
  cleanupFn = () => {};
  activeGame = null;
}

function startLoop(fn) {
  const start = performance.now();
  let prev = start;
  function tick(now) {
    fn((now - start) / 1000, Math.min(0.04, (now - prev) / 1000));
    prev = now;
    rafId = requestAnimationFrame(tick);
  }
  rafId = requestAnimationFrame(tick);
}

function setCleanup(fn) {
  cleanupFn = fn;
}

function controls(html) {
  const el = $('#ctrl');
  if (el) el.innerHTML = html;
}

// Wide horizontal strip under the stage (inside the stage panel).
// Labs with a long prompt area (Lab 01) put it here instead of stacking
// it at the bottom of the controls column, so the first screen fits.
// Empty for labs that don't use it; CSS hides :empty.
function promptbar(html) {
  const el = $('#promptbar');
  if (el) el.innerHTML = html;
}

function mountGame(options = {}) {
  if (activeGame) {
    activeGame.stop();
    activeGame = null;
  }
  activeGame = runGame($('#cv'), state, status, {
    ...options,
    onStateChange: () => persist()
  });
  cleanupFn = () => {
    if (activeGame) {
      activeGame.stop();
      activeGame = null;
    }
  };
}

function saveProject() {
  dl('cavedu-project.json', JSON.stringify(state, null, 2), 'application/json');
  status('已匯出完整專案 JSON（schema v' + state.v + '）');
}

function setLab(index) {
  const n = Math.max(0, Math.min(LABS.length - 1, index));
  stopLoopAndCleanup();
  currentLab = n;
  const meta = LABS[n];

  $('#nav').innerHTML = LABS.map((x, i) => `
    <button class="${i === n ? 'active' : ''}" data-lab="${i}" aria-current="${i === n ? 'page' : 'false'}">
      <b>${String(i + 1).padStart(2, '0')}</b>
      <span>${esc(x.titleZh)}<small>${esc(x.titleEn)}</small></span>
    </button>
  `).join('');

  const isExpert = state.mode === 'expert';
  const refsHtml = meta.refs && meta.refs.length
    ? `<p>${meta.refs.map((r) => `<a href="${esc(r.href)}" target="_blank" rel="noopener">${esc(r.label)} ↗</a>`).join(' · ')}</p>`
    : '';

  $('#work').innerHTML = `
    <div class="workhead">
      <div>
        <span class="badge">LAB ${String(n + 1).padStart(2, '0')} / ${isExpert ? 'EXPERT' : 'TEACH'}</span>
        <h2>${esc(meta.titleEn)} <span style="color:var(--muted);font-size:.65em">${esc(meta.titleZh)}</span></h2>
        <p>${esc(meta.subtitle)}</p>
      </div>
      <span class="chip">${esc(meta.modeLabel)}</span>
    </div>
    <div class="workgrid">
      <div class="panel">
        <div class="panelhead">INTERACTIVE VIEW <span>LIVE</span></div>
        <div class="stage" id="stage">${canvasHtml(640, 400, meta.titleZh + '互動畫布')}</div>
        <div class="status" id="status" role="status" aria-live="polite">操作控制面板開始實驗。</div>
        <div class="promptbar" id="promptbar"></div>
      </div>
      <div class="panel">
        <div class="panelhead">PARAMETERS / 操作</div>
        <div class="controls" id="ctrl"></div>
      </div>
    </div>
    <div class="learn">
      <div><b>核心技術</b><p>${esc(meta.tech)}</p></div>
      <div><b>實驗任務</b><p>${esc(meta.task)}</p></div>
    </div>
    <div class="learn ${isExpert ? '' : 'hidden'}">
      <div><b>技術原理</b><p>${esc(meta.principle)}</p></div>
      <div><b>已知限制${refsHtml ? ' &amp; 參考' : ''}</b><p>${esc(meta.limit)}</p>${refsHtml}</div>
    </div>
  `;

  document.querySelectorAll('[data-lab]').forEach((b) => {
    b.onclick = () => setLab(+b.dataset.lab);
  });

  RENDERERS[n]({
    state,
    persist,
    status,
    controls,
    promptbar,
    setLab,
    startLoop,
    setCleanup,
    mountGame,
    getGame: () => activeGame,
    saveProject
  });

  mountFunEgg(meta.id);
  persist();
  trackLabVisit(meta.id); // 探索滿 10 個不同 lab 後提示密技存在
}

function updateModeButton() {
  const btn = $('#modeToggle');
  if (btn) btn.textContent = state.mode === 'expert' ? '模式：專家（含原理與限制）' : '模式：教學';
}

function updateAiButton() {
  const btn = $('#aiSettingsBtn');
  if (!btn) return;
  const sum = getProviderConfigSummary();
  btn.textContent = sum.configured ? `AI 服務：遠端（${sum.modelId}）` : 'AI 服務：本地離線';
  btn.classList.toggle('active', sum.configured);
}

function renderProviderList() {
  const box = $('#aiProviderList');
  if (!box) return;
  box.innerHTML = getAllProviderStatuses().map((p) =>
    `<div class="provider-item"><b>${esc(p.label)}</b><span>${esc(p.activeMode)}</span></div>`
  ).join('');
}

on('aiSettingsBtn', () => {
  const dlg = $('#aiDialog');
  renderProviderList();
  $('#aiDialogMsg').textContent = '';
  if (dlg && dlg.showModal) dlg.showModal();
});

on('aiSave', () => {
  try {
    setRemoteProviderConfig({
      endpoint: $('#aiEndpoint').value,
      apiKey: $('#aiKey').value,
      modelId: $('#aiModel').value
    });
    updateAiButton();
    renderProviderList();
    $('#aiDialogMsg').textContent = getProviderConfigSummary().configured
      ? '已設定遠端 API Endpoint（金鑰僅存記憶體，失敗時自動降級本地模式）。'
      : '已切回零下載本地離線模式。';
  } catch (err) {
    $('#aiDialogMsg').textContent = '設定錯誤：' + err.message;
  }
});

on('aiClear', () => {
  clearRemoteProviderConfig();
  $('#aiEndpoint').value = '';
  $('#aiKey').value = '';
  $('#aiModel').value = '';
  updateAiButton();
  renderProviderList();
  $('#aiDialogMsg').textContent = '已清除遠端設定，目前為零下載本地離線模式。';
});

on('modeToggle', () => {
  state.mode = state.mode === 'expert' ? 'teach' : 'expert';
  updateModeButton();
  setLab(currentLab);
});

on('startTourBtn', () => {
  startTour({ state, persist, setLab, pixelTemplate, getCurrentLab: () => currentLab });
});

on('save', saveProject);
on('load', () => $('#file').click());
on('file', async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    if (f.size > MAX_IMPORT_BYTES) {
      throw new Error(`檔案過大（${(f.size / 1e6).toFixed(1)} MB，上限 15 MB）`);
    }
    const parsed = JSON.parse(await f.text());
    if (isAssetStudioV1(parsed)) {
      const patch = importFromAssetStudio(parsed);
      Object.assign(state, {
        name: patch.name,
        rig: patch.rig,
        frames: patch.frames,
        image: patch.image || state.image
      });
      setLab(currentLab);
      status(`已透過 adapter 匯入 Asset Studio 角色「${patch.name}」`);
    } else {
      const next = migrateAndValidate(parsed);
      Object.keys(state).forEach((k) => delete state[k]);
      Object.assign(state, next);
      updateModeButton();
      setLab(currentLab);
      status(`專案已載入（已正規化為 schema v${state.v}）`);
    }
  } catch (err) {
    status('載入失敗：' + err.message);
  }
  e.target.value = '';
}, 'change');

on('reset', () => {
  if (confirm('重設所有 Lab 專案資料？')) {
    const fresh = defaults();
    Object.keys(state).forEach((k) => delete state[k]);
    Object.assign(state, fresh);
    updateModeButton();
    setLab(currentLab);
    status('已重設為預設專案。');
  }
});

// Expose minimal read-only handle for automated testing & inspection
window.__CAVEDU_LAB__ = {
  getState: () => state,
  setLab,
  getGame: () => activeGame,
  getCurrentLab: () => currentLab
};

updateAiButton();
updateModeButton();
const initLabParam = Number(new URLSearchParams(window.location.search).get('lab'));
setLab(Number.isInteger(initLabParam) && initLabParam >= 1 && initLabParam <= LABS.length ? initLabParam - 1 : 0);
