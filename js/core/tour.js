import { esc } from './utils.js?v=20261229-u5';
import { setDemoMode } from './state.js?v=20261229-u5';

/**
 * Real interactive "One-Click Full Workflow" Auto-Tour (js/core/tour.js)
 * - Drives the actual live Labs via setLab() + real UI actions — zero fake videos.
 * - Snapshots user's state BEFORE starting so a single click on「↩ 還原原本作品」
 *   restores 100% of their original pixels, portrait, rig, frames, and map.
 * - Escape /「結束並還原」also restore the snapshot in full; the snapshot is
 *   only discarded when the user explicitly picks「留下示範開玩」on the last
 *   step. If the snapshot cannot be taken, the tour does not start at all,
 *   so demo steps can never overwrite the student's work unrecoverably.
 * - Avoids double setLab() flicker via beforeMount().
 */
export const TOUR_STEPS = [
  {
    lab: 0,
    title: '01 角色設計',
    caption: '先換上 32×32「黃金聖衣」，羽翼頭冠、緋紅披風與多階光影立刻就位！（隨時可還原原作品）',
    ms: 2400,
    beforeMount: (ctx) => {
      ctx.state.pixels = ctx.pixelTemplate(1, '#f7c948', 32);
      ctx.state.image = '';
    },
    run: () => {
      const cv = document.querySelector('#cv');
      if (cv) {
        cv.classList.add('game-fun-aura-gold');
        setTimeout(() => cv.classList.remove('game-fun-aura-gold'), 2100);
      }
    }
  },
  {
    lab: 1,
    title: '02 骨架綁定',
    caption: '套用分層裝甲 FK 骨架：調整肩膀與手肘，子骨骼會跟著父骨骼連動！',
    ms: 2200,
    beforeMount: (ctx) => {
      ctx.state.rig = [6, 36, -42, -16, 16];
    },
    run: () => {}
  },
  {
    lab: 2,
    title: '03 動作生成',
    caption: '套用「攻擊」關鍵影格，觀察系統如何用線性插值補出流暢揮擊！',
    ms: 2300,
    run: () => {
      const btn = document.getElementById('attack');
      if (btn) btn.click();
    }
  },
  {
    lab: 3,
    title: '04 裝備生成',
    caption: '在試射場裝備「星光劍＋護盾」並試射一發，攻防與射程直接與遊戲共用。',
    ms: 2200,
    run: () => {
      const w = document.getElementById('weapon');
      const s = document.getElementById('shield');
      const fire = document.getElementById('fire');
      if (w) { w.value = 'sword'; w.dispatchEvent(new Event('change', { bubbles: true })); }
      if (s && !s.checked) { s.checked = true; s.dispatchEvent(new Event('change', { bubbles: true })); }
      if (fire) fire.click();
    }
  },
  {
    lab: 4,
    title: '05 場景生成',
    caption: '切換到「闇之世界」20×12 地圖，階梯式生成確保星晶與傳送門全數可達！',
    ms: 2200,
    run: () => {
      const dark = document.getElementById('dark');
      if (dark) dark.click();
    }
  },
  {
    lab: 6,
    title: '07 智慧 NPC',
    caption: '向規則式守衛接下任務（共用同一份任務契約，非 LLM 不會亂宣告通關）。',
    ms: 2100,
    run: () => {
      const ask = document.getElementById('ask');
      if (ask) ask.click();
    }
  },
  {
    lab: 7,
    title: '08 遊戲特效',
    caption: '發射粒子爆發！這些顏色與重力設定會真的套用到遊戲事件裡。',
    ms: 1900,
    run: () => {
      const burst = document.getElementById('burst');
      if (burst) burst.click();
    }
  },
  {
    lab: 9,
    title: '10 3D 資產',
    caption: '切換 3D 表情混合器（相容 Google GNM 預生成格式）展現「開心」表情！',
    ms: 2100,
    run: () => {
      const happy = document.getElementById('preHappy');
      if (happy) happy.click();
    }
  },
  {
    lab: 12,
    title: '13 中文點菜搬道具',
    caption: '用中文從 NVIDIA SimReady 搬來減面 3D 道具組場景，還可切「走進場景」碰撞試玩！',
    ms: 2600,
    run: () => {}
  },
  {
    lab: 11,
    title: '12 遊戲組裝',
    caption: '🎉 全部串好了！可切換「32×32 像素」或「可動骨架裝甲」，按 A/D 移動、W 跳躍、F 攻擊！',
    ms: 0,
    beforeMount: (ctx) => {
      ctx.state.renderStyle = 'rig';
    },
    run: () => {}
  }
];

let timer = null;
let bar = null;
let active = false;
let stepIdx = 0;
let paused = false;
let currentCtx = null;
let snapshotJson = null;

function ensureBar() {
  if (bar && bar.isConnected) return bar;
  bar = document.createElement('div');
  bar.className = 'tour-bar';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', '完整流程導覽列');
  document.body.appendChild(bar);
  return bar;
}

export function hasTourSnapshot() {
  return snapshotJson !== null;
}

export function restoreSnapshot() {
  if (!snapshotJson || !currentCtx) {
    stopTour();
    return false;
  }
  let prev;
  try {
    prev = JSON.parse(snapshotJson);
  } catch {
    // Snapshot unreadable: stop the tour but never touch the live state,
    // and keep the snapshot instead of nulling it mid-tour.
    stopTour();
    return false;
  }
  Object.keys(currentCtx.state).forEach((k) => delete currentCtx.state[k]);
  Object.assign(currentCtx.state, prev);
  // Original work is back in place; only now may the snapshot be released.
  snapshotJson = null;
  setDemoMode(false);
  try { currentCtx.persist(); } catch {}
  const targetLab = currentCtx.getCurrentLab ? currentCtx.getCurrentLab() : 0;
  stopTour();
  currentCtx.setLab(targetLab);
  const st = document.getElementById('status');
  if (st) st.textContent = '已完整還原導覽前的角色與專案設定！';
  return true;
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
          ? '<button type="button" id="tourReplay">再看一次</button>'
          : `<button type="button" id="tourPause">${paused ? '繼續' : '暫停'}</button>`}
        <button type="button" id="tourNext" ${isLast ? 'disabled' : ''} aria-label="下一步">▶</button>
        ${snapshotJson ? '<button type="button" id="tourRestore" title="還原導覽前畫好的角色與設定">↩ 還原原作品</button>' : ''}
        <button type="button" id="tourClose" class="${isLast ? 'primary' : ''}">${isLast ? '留下示範開玩' : '結束並還原'}</button>
      </div>
    </div>
  `;
  el.querySelector('#tourPrev')?.addEventListener('click', () => go(stepIdx - 1));
  el.querySelector('#tourNext')?.addEventListener('click', () => go(stepIdx + 1));
  el.querySelector('#tourReplay')?.addEventListener('click', () => go(0));
  el.querySelector('#tourRestore')?.addEventListener('click', restoreSnapshot);
  el.querySelector('#tourPause')?.addEventListener('click', () => {
    paused = !paused;
    clearTimeout(timer);
    if (!paused && TOUR_STEPS[stepIdx].ms > 0) scheduleNext();
    renderBar();
  });
  el.querySelector('#tourClose')?.addEventListener('click', () => {
    if (isLast) {
      // Explicit choice on the final step: keep the demo, drop the snapshot.
      snapshotJson = null;
      try { currentCtx.persist(); } catch {}
      stopTour();
    } else {
      // 「結束並還原」must bring the student's original work back.
      restoreSnapshot();
    }
  });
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
  try {
    if (step.beforeMount) step.beforeMount(currentCtx);
  } catch {}
  currentCtx.setLab(step.lab);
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
  if (e.key === 'Escape') {
    // Escape ends the tour AND restores the pre-tour work in full.
    restoreSnapshot();
  }
}

export function startTour(ctx) {
  if (!active) {
    // Full pre-tour snapshot (pixels, image, rig, frames, maps, …).
    // If it cannot be taken, refuse to start: demo steps mutate state,
    // and without a snapshot that would overwrite the student's work.
    let snap = null;
    try {
      snap = JSON.stringify(ctx.state);
      const parsed = JSON.parse(snap);
      if (!parsed || !Array.isArray(parsed.pixels) || !('image' in parsed)) snap = null;
    } catch { snap = null; }
    if (!snap) return false;
    snapshotJson = snap;
  }
  // Re-entering while active keeps the original snapshot untouched.
  currentCtx = ctx;
  active = true;
  paused = false;
  setDemoMode(true);
  window.addEventListener('keydown', onKeyDown);
  go(0);
  return true;
}

export function stopTour() {
  active = false;
  paused = false;
  setDemoMode(false);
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
