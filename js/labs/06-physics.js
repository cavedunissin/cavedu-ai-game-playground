import { $, on, slider, bindRange } from '../core/utils.js?v=20261229-u5';

export function gameKeysHtml() {
  return `
    <div class="row keys">
      <button data-key="a">◀</button>
      <button data-key="d">▶</button>
      <button data-key="w">跳躍</button>
      <button id="interact">E 互動</button>
      <button id="attack">F 攻擊</button>
    </div>
    <small>鍵盤 A/D 或方向鍵移動，W/Space 跳躍，E 互動 / 傳送，F 攻擊。亦支援觸控。</small>
  `;
}

export function bindGameKeys(getGame) {
  document.querySelectorAll('[data-key]').forEach((b) => {
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      const gm = getGame();
      if (gm) gm.press(b.dataset.key, true);
    };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => {
      const gm = getGame();
      if (gm) gm.press(b.dataset.key, false);
    };
  });
  on('interact', () => { const gm = getGame(); if (gm) gm.interact(); });
  on('attack', () => { const gm = getGame(); if (gm) gm.attack(); });
  on('restart', () => { const gm = getGame(); if (gm) gm.reset(); });
}

export function renderPhysics(ctx) {
  const { state, persist, controls, mountGame, getGame } = ctx;
  controls(`
    <h3>平台遊戲物理實驗</h3>
    ${slider('gravity', '重力 px/s²', 100, 1600, 10, state.gravity)}
    ${slider('jump', '初始跳速 px/s', 150, 600, 5, state.jump)}
    ${slider('speed', '移動速度 px/s', 40, 300, 5, state.speed)}
    <div class="row">
      <button type="button" id="stylePixel" class="${state.renderStyle !== 'rig' ? 'active' : ''}">32×32 像素主角</button>
      <button type="button" id="styleRig" class="${state.renderStyle === 'rig' ? 'active' : ''}">可動骨架裝甲</button>
    </div>
    <label class="check-row">
      <input type="checkbox" id="hitboxToggle">
      <span>顯示 Hitbox / Hurtbox 碰撞框</span>
    </label>
    ${gameKeysHtml()}
    <button id="restart">重新開始</button>
    <small>固定 1/60s 時間步長積分，支援投射物地形碰撞與 AABB 掃描。</small>
  `);
  ['gravity', 'jump', 'speed'].forEach((k) => {
    bindRange(k, (v) => { state[k] = v; }, persist);
  });
  mountGame({ showHitbox: false, sfx: true });
  on('hitboxToggle', (e) => {
    const gm = getGame();
    if (gm) gm.setShowHitbox(e.target.checked);
  }, 'change');
  on('stylePixel', () => {
    state.renderStyle = 'pixel';
    persist();
    $('#stylePixel')?.classList.add('active');
    $('#styleRig')?.classList.remove('active');
  });
  on('styleRig', () => {
    state.renderStyle = 'rig';
    persist();
    $('#styleRig')?.classList.add('active');
    $('#stylePixel')?.classList.remove('active');
  });
  bindGameKeys(getGame);
}
