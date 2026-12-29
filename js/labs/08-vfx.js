import { $, on, dl, png, slider, bindRange, base, clamp, point, setupHiDPI } from '../core/utils.js?v=20261229-u5';

export function renderVfx(ctx) {
  const { state, persist, status, controls, startLoop } = ctx;
  const c = $('#cv');
  const g = setupHiDPI(c, 640, 400);
  let p = [];

  controls(`
    <h3>技能粒子發射器</h3>
    ${slider('count', '粒子數', 5, 150, 1, state.vfx.count)}
    ${slider('spread', '擴散速度', 1, 8, 0.1, state.vfx.spread)}
    ${slider('vg', '重力', -100, 200, 5, state.vfx.gravity)}
    <label>粒子顏色 <input type="color" id="vc" value="${state.vfx.color}"></label>
    <div class="row">
      <button id="burst" class="primary">發射</button>
      <button id="clearfx">清空</button>
    </div>
    <button id="export">匯出透明粒子圖</button>
    <button id="config">匯出設定 JSON</button>
    <small>粒子設定會直接套用到 Lab 12 遊戲中收集星晶、擊中敵人與穿越傳送門。</small>
  `);

  function burst(x = 320, y = 220) {
    for (let i = 0; i < state.vfx.count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (0.3 + Math.random()) * state.vfx.spread * 65;
      p.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 0.4 + Math.random() * 1.2,
        r: 2 + Math.random() * 5
      });
    }
    p = p.slice(-1200);
  }

  function render(target, transparent = false) {
    if (!transparent) base(target);
    for (const a of p) {
      target.globalAlpha = clamp(a.life, 0, 1);
      target.fillStyle = state.vfx.color;
      target.beginPath();
      target.arc(a.x, a.y, a.r, 0, Math.PI * 2);
      target.fill();
    }
    target.globalAlpha = 1;
  }

  ['count', 'spread'].forEach((k) => bindRange(k, (v) => { state.vfx[k] = v; }, persist));
  bindRange('vg', (v) => { state.vfx.gravity = v; }, persist);
  on('vc', (e) => { state.vfx.color = e.target.value; persist(); }, 'input');
  on('burst', () => burst());
  on('clearfx', () => { p = []; });
  c.onpointerdown = (e) => burst(...point(e, c));

  on('config', () => {
    dl('vfx.json', JSON.stringify(state.vfx, null, 2), 'application/json');
    status('已匯出 vfx.json');
  });
  on('export', () => {
    const a = document.createElement('canvas');
    a.width = 640;
    a.height = 400;
    render(a.getContext('2d'), true);
    png(a, 'vfx.png');
    status('已匯出透明 vfx.png');
  });

  burst();
  startLoop((_, dt) => {
    p.forEach((a) => {
      a.life -= dt;
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.vy += state.vfx.gravity * dt;
    });
    p = p.filter((a) => a.life > 0);
    render(g);
    status('活躍粒子 ' + p.length);
  });
}
