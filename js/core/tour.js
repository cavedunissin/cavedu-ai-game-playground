import { esc } from './utils.js';

/**
 * Real interactive "One-Click Full Workflow" Auto-Tour (js/core/tour.js)
 * Drives the actual live Labs via setLab() + real UI clicks — zero fake videos.
 */
export const TOUR_STEPS = [
  {
    lab: 0,
    title: '01 角色設計',
    caption: '先換上 32×32「黃金聖衣」，羽翼頭冠、緋紅披風與多階光影立刻就位！',
    ms: 2500,
    run: (ctx) => {
      ctx.state.pixels = ctx.pixelTemplate(1, '#f7c948', 32);
      ctx.state.image = '';
      ctx.persist();
      window.dispatchEvent(new CustomEvent('cavedu:character-changed'));
      const cv = document.querySelector('#cv');
      if (cv) {
        cv.classList.add('game-fun-aura-gold');
        setTimeout(() => cv.classList.remove('game-fun-aura-gold'), 2200);
      }
    }
  },
  {
    lab: 1,
    title: '02 骨架綁定',
    caption: '套用分層裝甲 FK 骨架：調整肩膀與手肘，子骨骼會跟著父骨骼連動！',
    ms: 2200,
    run: (ctx) => {
      ctx.state.rig = [6, 36, -42, -16, 16];
      ctx.persist();
      ctx.setLab(1);
    }
  },
  {
    lab: 2,
    title: '03 動作生成',
    caption: '套用「攻擊」關鍵影格，觀察系統如何用線性插值補出流暢揮擊！',
    ms: 2400,
    run: () => {
      const btn = document.getElementById('attack');
      if (btn) btn.click();
    }
  },
  {
    lab: 3,
    title: '04 裝備生成',
    caption: '裝備「星光劍＋護盾」，攻防數值與手部掛點同步更新到遊戲中。',
    ms: 2200,
    run: () => {
      const w = document.getElementById('weapon');
      const s = document.getElementById('shield');
      if (w) { w.value = 'sword'; w.dispatchEvent(new Event('change', { bubbles: true })); }
      if (s && !s.checked) { s.checked = true; s.dispatchEvent(new Event('change', { bubbles: true })); }
    }
  },
  {
    lab: 4,
    title: '05 場景生成',
    caption: '切換到「闇之世界」20×12 地圖，右下角會即時檢查跳躍可達性！',
    ms: 2300,
    run: () => {
      const dark = document.getElementById('dark');
      if (dark) dark.click();
    }
  },
  {
    lab: 6,
    title: '07 智慧 NPC',
    caption: '向規則式守衛接下任務（共用同一份任務狀態，非 LLM 不會亂宣告通關）。',
    ms: 2200,
    run: () => {
      const ask = document.getElementById('ask');
      if (ask) ask.click();
    }
  },
  {
    lab: 7,
    title: '08 遊戲特效',
    caption: '發射粒子爆發！這些顏色與重力設定會真的套用到遊戲裡。',
    ms: 2000,
    run: () => {
      const burst = document.getElementById('burst');
      if (burst) burst.click();
    }
  },
  {
    lab: 9,
    title: '10 3D 資產',
    caption: '切換 3D 表情混合器（相容 Google GNM 預生成格式）展現「開心」表情！',
    ms: 2300,
    run: () => {
      const happy = document.getElementById('preHappy');
      if (happy) happy.click();
    }
  },
  {
    lab: 11,
    title: '12 遊戲組裝',
    caption: '🎉 全部串好了！你的黃金聖衣主角已全副武裝站好，現在按 A/D 移動、W 跳躍、F 攻擊！',
    ms: 0, // stay here until user closes
    run: () => {}
  }
];

let timer = null;
let bar = null;
let active = false;
let stepIdx = 0;
let paused = false;
let currentCtx = null;

function ensureBar() {
  if (bar && bar.isConnected) return bar;
  bar = document.createElement('div');
  bar.className = 'tour-bar';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', '完整流程導覽列');
  document.body.appendChild(bar);
  return bar;
}

function renderBar() {
  if (!active) return;
  const el = ensureBar();
  const s = TOUR_STEPS[stepIdx];
  const pct = Math.round(((stepIdx + 1) / TOUR_STEPS.length) * 100);
  const isLast = stepIdx === TOUR_STEPS.length - 1;
  el.innerHTML = `
    <div class="tour-progress"><span style="width:${pct}%"></span></div>
    <div class="tour-body">
      <div class="tour-info">
        <span class="tour-pill">${stepIdx + 1} / ${TOUR_STEPS.length} · ${esc(s.title)}</span>
        <span class="tour-caption">${esc(s.caption)}</span>
      </div>
      <div class="tour-actions">
        <button type="button" id="tourPrev" ${stepIdx === 0 ? 'disabled' : ''} aria-label="上一步">◀</button>
        ${isLast
          ? '<button type="button" id="tourReplay" class="primary">再看一次</button>'
          : `<button type="button" id="tourPause">${paused ? '繼續' : '暫停'}</button>`}
        <button type="button" id="tourNext" ${isLast ? 'disabled' : ''} aria-label="下一步">▶</button>
        <button type="button" id="tourClose">結束</button>
      </div>
    </div>
  `;
  el.querySelector('#tourPrev')?.addEventListener('click', () => go(stepIdx - 1));
  el.querySelector('#tourNext')?.addEventListener('click', () => go(stepIdx + 1));
  el.querySelector('#tourReplay')?.addEventListener('click', () => go(0));
  el.querySelector('#tourPause')?.addEventListener('click', () => {
    paused = !paused;
    clearTimeout(timer);
    if (!paused && TOUR_STEPS[stepIdx].ms > 0) scheduleNext();
    renderBar();
  });
  el.querySelector('#tourClose')?.addEventListener('click', stopTour);
}

function scheduleNext() {
  clearTimeout(timer);
  const ms = TOUR_STEPS[stepIdx].ms;
  if (!active || paused || ms <= 0) return;
  timer = setTimeout(() => {
    if (!active || paused) return;
    if (stepIdx < TOUR_STEPS.length - 1) go(stepIdx + 1);
  }, ms);
}

function go(index) {
  clearTimeout(timer);
  stepIdx = Math.max(0, Math.min(TOUR_STEPS.length - 1, index));
  const step = TOUR_STEPS[stepIdx];
  currentCtx.setLab(step.lab);
  // Wait a frame so DOM controls of the target lab are mounted
  setTimeout(() => {
    if (!active) return;
    try { step.run(currentCtx); } catch {}
    const work = document.getElementById('work');
    if (work && stepIdx === 0) {
      work.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    renderBar();
    scheduleNext();
  }, 60);
}

function onKeyDown(e) {
  if (!active) return;
  if (e.key === 'Escape') stopTour();
}

export function startTour(ctx) {
  currentCtx = ctx;
  active = true;
  paused = false;
  window.addEventListener('keydown', onKeyDown);
  go(0);
}

export function stopTour() {
  active = false;
  paused = false;
  clearTimeout(timer);
  timer = null;
  window.removeEventListener('keydown', onKeyDown);
  if (bar) {
    bar.remove();
    bar = null;
  }
}

export function isTourActive() {
  return active;
}
