import { $, on, dl, slider, bindRange, base, point, setupHiDPI } from '../core/utils.js';
import { geometry, encodeGLB } from '../core/geometry.js';

export function renderMesh(ctx) {
  const { state, persist, status, controls, startLoop } = ctx;
  const c = $('#cv');
  const g = setupHiDPI(c, 640, 400);
  let rot = 0.5;
  let tilt = 0.4;
  let auto = true;
  let prev = null;

  controls(`
    <h3>程序式 3D 網格</h3>
    <label>形狀
      <select id="shape">
        ${[['box', '方塊'], ['crystal', '星晶'], ['cone', '尖錐']].map(([k, v]) => `<option value="${k}" ${k === state.mesh.type ? 'selected' : ''}>${v}</option>`).join('')}
      </select>
    </label>
    ${slider('size', '比例', 0.4, 2, 0.05, state.mesh.size)}
    <label>材質顏色 <input type="color" id="mc" value="${state.mesh.color}"></label>
    <button id="spin">自動旋轉 / 暫停</button>
    <button id="export" class="primary">匯出 glTF 2.0 GLB</button>
    <small>Canvas 軟體 3D 投影與 GLB 匯出。供獨立 3D 預覽，尚未整合進 2D 平台遊戲。</small>
  `);

  on('shape', (e) => { state.mesh.type = e.target.value; persist(); }, 'change');
  bindRange('size', (v) => { state.mesh.size = v; }, persist);
  on('mc', (e) => { state.mesh.color = e.target.value; persist(); }, 'input');
  on('spin', () => { auto = !auto; });
  on('export', () => {
    dl('asset.glb', encodeGLB(geometry(state.mesh.type, state.mesh.size), state.mesh.color), 'model/gltf-binary');
    status('已匯出 asset.glb（glTF 2.0 binary）');
  });

  c.onpointerdown = (e) => { auto = false; prev = point(e, c); c.setPointerCapture(e.pointerId); };
  c.onpointermove = (e) => {
    if (prev && e.buttons) {
      const p = point(e, c);
      rot += (p[0] - prev[0]) * 0.01;
      tilt += (p[1] - prev[1]) * 0.01;
      prev = p;
    }
  };
  c.onpointerup = () => { prev = null; };

  startLoop((_, dt) => {
    if (auto) rot += dt * 0.6;
    base(g);
    const geo = geometry(state.mesh.type, state.mesh.size);
    const proj = geo.v.map(([x, y, z]) => {
      const X = x * Math.cos(rot) + z * Math.sin(rot);
      const Z = -x * Math.sin(rot) + z * Math.cos(rot);
      const Y = y * Math.cos(tilt) - Z * Math.sin(tilt);
      const ZZ = y * Math.sin(tilt) + Z * Math.cos(tilt);
      const s = (105 * 5) / (5 + ZZ);
      return [320 + X * s, 200 + Y * s, ZZ];
    });
    const faces = geo.f
      .map((f) => ({ f, z: f.reduce((acc, idx) => acc + proj[idx][2], 0) / 3 }))
      .sort((a, b) => b.z - a.z);

    faces.forEach(({ f }, i) => {
      g.fillStyle = state.mesh.color;
      g.globalAlpha = 0.35 + (0.55 * (i + 1)) / faces.length;
      g.strokeStyle = '#a5d9e6';
      g.beginPath();
      f.forEach((j, k) => (k ? g.lineTo(proj[j][0], proj[j][1]) : g.moveTo(proj[j][0], proj[j][1])));
      g.closePath();
      g.fill();
      g.stroke();
    });
    g.globalAlpha = 1;
    status(`${geo.v.length} 頂點 · ${geo.f.length} 三角面 · GLB 2.0 可匯出`);
  });
}
