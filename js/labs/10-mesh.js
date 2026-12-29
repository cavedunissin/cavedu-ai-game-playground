import { $, esc, on, dl, slider, bindRange, base, point, setupHiDPI } from '../core/utils.js?v=20261229-u5';
import { geometry, encodeGLB } from '../core/geometry.js?v=20261229-u5';
import { gnmHeadFit } from '../core/providers.js?v=20261229-u5';
import {
  BLENDSHAPE_META,
  createProceduralHeadPack,
  validateBlendshapePack,
  evaluateBlendshapes
} from '../core/blendshapes.js?v=20261229-u5';

export function renderMesh(ctx) {
  const { state, persist, status, controls, startLoop } = ctx;
  const c = $('#cv');
  const g = setupHiDPI(c, 640, 400);
  let rot = 0.08;
  let tilt = 0.08;
  let auto = true;
  let prev = null;

  let viewMode = 'blend'; // 'basic' | 'blend'
  let pack = createProceduralHeadPack();
  const weights = { mouthSmile: 0, jawOpen: 0, browRaise: 0, eyeBlink: 0 };

  function currentGeo() {
    if (viewMode === 'blend') {
      return evaluateBlendshapes(pack, weights, state.mesh.size);
    }
    return geometry(state.mesh.type, state.mesh.size);
  }

  function renderControls() {
    const isBlend = viewMode === 'blend';
    controls(`
      <h3>3D 網格與表情混合器</h3>
      <div class="row">
        <button id="modeBasic" class="${isBlend ? '' : 'active'}">基礎幾何</button>
        <button id="modeBlend" class="${isBlend ? 'active' : ''}">表情混合器</button>
      </div>
      ${isBlend ? `
        <div class="provenance">來源：<strong>${esc(pack.source)}</strong> · ${esc(pack.label)}</div>
        ${BLENDSHAPE_META.map((m) => slider('bs_' + m.key, m.label, 0, 1, 0.05, weights[m.key] ?? 0)).join('')}
        <div class="row">
          <button id="preNeutral">中性</button>
          <button id="preHappy">開心</button>
          <button id="preSurprise">驚訝</button>
        </div>
        <button id="importGnm">匯入 GNM Blendshape JSON</button>
        <input id="gnmFile" type="file" accept=".json,application/json" class="hidden">
        <small>使用標準 <code>cavedu-blendshape-pack-v1</code> 格式（見 <code>examples/gnm/README.md</code>）。預設為程序式低面數頭模示範，非真實 GNM 掃描。</small>
      ` : `
        <label>形狀
          <select id="shape">
            ${[['box', '方塊'], ['crystal', '星晶'], ['cone', '尖錐']].map(([k, v]) => `<option value="${k}" ${k === state.mesh.type ? 'selected' : ''}>${v}</option>`).join('')}
          </select>
        </label>
      `}
      ${slider('size', '比例', 0.4, 2, 0.05, state.mesh.size)}
      <label>材質顏色 <input type="color" id="mc" value="${state.mesh.color}"></label>
      <div class="row">
        <button id="spin">自動旋轉 / 暫停</button>
        <button id="export" class="primary">匯出 GLB</button>
      </div>
      <div class="divider"></div>
      <h3>數位人進階參考：Google GNM</h3>
      <small>GNM（Apache 2.0）為 3D 參數化頭模生態系；需 Python/GPU 後端，不在瀏覽器下載大模型。</small>
      <div class="row">
        <button id="gnmProbe">檢查 GNM 遠端介面</button>
        <a class="btn-link" href="https://github.com/google/GNM" target="_blank" rel="noopener">google/GNM ↗</a>
      </div>
      <div id="gnmProv" class="provenance">模式：<strong>procedural</strong>（預留遠端 <code>gnmHeadFit</code> 介面）</div>
    `);

    on('modeBasic', () => { viewMode = 'basic'; auto = true; renderControls(); });
    on('modeBlend', () => { viewMode = 'blend'; auto = false; rot = 0.08; tilt = 0.05; renderControls(); });

    if (isBlend) {
      BLENDSHAPE_META.forEach((m) => {
        bindRange('bs_' + m.key, (v) => { weights[m.key] = v; });
      });
      const applyPreset = (p) => {
        Object.assign(weights, p);
        renderControls();
      };
      on('preNeutral', () => applyPreset({ mouthSmile: 0, jawOpen: 0, browRaise: 0, eyeBlink: 0 }));
      on('preHappy', () => applyPreset({ mouthSmile: 1, jawOpen: 0.25, browRaise: 0.25, eyeBlink: 0 }));
      on('preSurprise', () => applyPreset({ mouthSmile: 0, jawOpen: 0.9, browRaise: 1, eyeBlink: 0 }));

      on('importGnm', () => $('#gnmFile').click());
      on('gnmFile', async (e) => {
        const f = e.target.files[0];
        if (!f) return;
        try {
          if (f.size > 8 * 1024 * 1024) throw new Error('檔案超過 8 MB 上限');
          const parsed = JSON.parse(await f.text());
          pack = validateBlendshapePack(parsed);
          Object.keys(weights).forEach((k) => { weights[k] = 0; });
          renderControls();
          status(`已載入 Blendshape 頭模：${pack.label}（${pack.vertices.length} 頂點）`);
        } catch (err) {
          status('匯入失敗：' + err.message);
        }
        e.target.value = '';
      }, 'change');
    } else {
      on('shape', (e) => { state.mesh.type = e.target.value; persist(); }, 'change');
    }

    bindRange('size', (v) => { state.mesh.size = v; }, persist);
    on('mc', (e) => { state.mesh.color = e.target.value; persist(); }, 'input');
    on('spin', () => { auto = !auto; });
    on('export', () => {
      dl('asset.glb', encodeGLB(currentGeo(), state.mesh.color), 'model/gltf-binary');
      status(`已匯出 asset.glb（${viewMode === 'blend' ? '目前表情姿勢' : state.mesh.type}，glTF 2.0）`);
    });

    on('gnmProbe', async () => {
      const res = await gnmHeadFit(state.image || null, { format: 'openxr-blendshapes' });
      const box = $('#gnmProv');
      if (box) {
        box.innerHTML = `來源：<strong>${esc(res.mode)}</strong> · ${esc(res.modelId)} · ${res.latencyMs}ms${res.fallbackReason ? '（' + esc(res.fallbackReason) + '）' : ''}`;
      }
      status(res.mode === 'remote' ? '已從遠端 Google GNM 服務取得回應' : 'GNM 介面已就緒（零下載本地模式，未連接遠端 API）');
    });
  }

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

  auto = false;
  renderControls();

  function projectVerts(verts) {
    return verts.map(([x, y, z]) => {
      const X = x * Math.cos(rot) + z * Math.sin(rot);
      const Z = -x * Math.sin(rot) + z * Math.cos(rot);
      const Y = y * Math.cos(tilt) - Z * Math.sin(tilt);
      const ZZ = y * Math.sin(tilt) + Z * Math.cos(tilt);
      const s = (110 * 5) / (5 - ZZ);
      return [320 + X * s, 200 + Y * s, ZZ];
    });
  }

  startLoop((_, dt) => {
    if (auto) rot += dt * 0.6;
    base(g);
    const geo = currentGeo();
    const proj = projectVerts(geo.v);
    const faces = geo.f
      .map((f) => ({ f, z: f.reduce((acc, idx) => acc + proj[idx][2], 0) / 3 }))
      .sort((a, b) => a.z - b.z);

    faces.forEach(({ f }, i) => {
      g.fillStyle = state.mesh.color;
      g.globalAlpha = 0.35 + (0.55 * (i + 1)) / faces.length;
      g.strokeStyle = '#a5d9e6';
      g.lineWidth = 0.8;
      g.beginPath();
      f.forEach((j, k) => (k ? g.lineTo(proj[j][0], proj[j][1]) : g.moveTo(proj[j][0], proj[j][1])));
      g.closePath();
      g.fill();
      g.stroke();
    });
    g.globalAlpha = 1;

    // Draw stylized facial features overlay when in blend mode and facing viewer
    if (viewMode === 'blend' && pack.features && Math.cos(rot) > -0.15) {
      const drawPoly = (idxs, fill, stroke = null, lw = 2) => {
        if (!idxs) return;
        g.beginPath();
        idxs.forEach((j, k) => (k ? g.lineTo(proj[j][0], proj[j][1]) : g.moveTo(proj[j][0], proj[j][1])));
        g.closePath();
        if (fill) { g.fillStyle = fill; g.fill(); }
        if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
      };
      drawPoly(pack.features.leftBrow, '#102331');
      drawPoly(pack.features.rightBrow, '#102331');
      drawPoly(pack.features.leftEye, '#0d1b28', '#e8f7fe', 1.2);
      drawPoly(pack.features.rightEye, '#0d1b28', '#e8f7fe', 1.2);
      drawPoly(pack.features.mouth, weights.jawOpen > 0.15 ? '#2b1620' : '#102331', '#f7c37b', 1.5);
    }

    status(`${viewMode === 'blend' ? 'Blendshape 頭模' : state.mesh.type} · ${geo.v.length} 頂點 · ${geo.f.length} 三角面 · 拖曳旋轉`);
  });
}
