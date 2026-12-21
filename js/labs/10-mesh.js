import { $, esc, on, dl, slider, bindRange, base, point, setupHiDPI } from '../core/utils.js';
import { geometry, encodeGLB } from '../core/geometry.js';
import { gnmHeadFit } from '../core/providers.js';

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
    <div class="divider"></div>
    <h3>數位人進階參考：Google GNM</h3>
    <small>GNM（Generative aNthropometric Model，Apache 2.0）為 3D 參數化頭模生態系，含臉部、眼球、牙齒、舌頭與 OpenXR blendshapes；需 Python/GPU 後端，不在瀏覽器下載模型。</small>
    <div class="row">
      <button id="gnmProbe">檢查 GNM 遠端介面</button>
      <a class="btn-link" href="https://github.com/google/GNM" target="_blank" rel="noopener">google/GNM ↗</a>
    </div>
    <div id="gnmProv" class="provenance">模式：<strong>procedural</strong>（預留遠端 <code>gnmHeadFit</code> 介面）</div>
    <small>上方畫布為 Canvas 軟體 3D 投影與 GLB 匯出，尚未整合進 2D 平台遊戲。</small>
  `);

  on('shape', (e) => { state.mesh.type = e.target.value; persist(); }, 'change');
  bindRange('size', (v) => { state.mesh.size = v; }, persist);
  on('mc', (e) => { state.mesh.color = e.target.value; persist(); }, 'input');
  on('spin', () => { auto = !auto; });
  on('export', () => {
    dl('asset.glb', encodeGLB(geometry(state.mesh.type, state.mesh.size), state.mesh.color), 'model/gltf-binary');
    status('已匯出 asset.glb（glTF 2.0 binary）');
  });

  on('gnmProbe', async () => {
    const res = await gnmHeadFit(state.image || null, { format: 'openxr-blendshapes' });
    const box = $('#gnmProv');
    if (box) {
      box.innerHTML = `來源：<strong>${esc(res.mode)}</strong> · ${esc(res.modelId)} · ${res.latencyMs}ms${res.fallbackReason ? '（' + esc(res.fallbackReason) + '）' : ''}`;
    }
    status(res.mode === 'remote' ? '已從遠端 Google GNM 服務取得回應' : 'GNM 介面已就緒（目前為零下載本地模式，未連接遠端 API）');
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
