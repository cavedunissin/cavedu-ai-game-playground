import { $, on, dl, slider, bindRange, base, setupHiDPI } from '../core/utils.js?v=20261229-u5';
import { jointNames } from '../core/config.js?v=20261229-u5';
import { pose } from '../core/geometry.js?v=20261229-u5';
import { importFromAssetStudio, isAssetStudioV1 } from '../core/adapter.js?v=20261229-u5';
import { registerAsset, putAssetBlob } from '../core/assets.js?v=20261229-u5';

export function renderRigging(ctx) {
  const { state, persist, status, controls, setLab, setCleanup } = ctx;
  const g = setupHiDPI($('#cv'), 640, 400);
  let show = true;

  controls(`
    <h3>五個教學控制關節</h3>
    ${state.rig.map((v, i) => slider('j' + i, jointNames[i], -90, 90, 1, v)).join('')}
    <div class="row">
      <button id="bones">顯示 / 隱藏骨架</button>
      <button id="neutral">重設姿勢</button>
    </div>
    <button id="rigexport" class="primary">匯出教學骨架 JSON</button>
    <div class="divider"></div>
    <h3>Asset Studio 橋接</h3>
    <div class="row">
      <button id="syncStudio" type="button">⚡ 一鍵接收 Studio 同步</button>
      <button id="importStudio" type="button">匯入 JSON 檔</button>
    </div>
    <input id="studioFile" type="file" accept=".json,application/json" class="hidden">
    <a class="btn-link" href="asset-studio.html" target="_blank" rel="noopener">開啟進階 15 骨骼工具 ↗</a>
    <small>在 Asset Studio 按「⚡ 同步回主站」即可免下載直接帶回角色與動作，或上傳 JSON 透過 adapter 轉換。</small>
  `);

  function draw() {
    base(g);
    pose(g, state.rig, state, show);
    status('肩膀 → 手肘：子骨骼沿父骨骼旋轉。');
  }

  state.rig.forEach((_, i) => {
    bindRange('j' + i, (v) => { state.rig[i] = v; draw(); }, persist);
  });

  on('bones', () => { show = !show; draw(); });
  on('neutral', () => { state.rig = [0, 0, 0, 0, 0]; persist(); setLab(1); });
  on('rigexport', () => {
    dl('teaching-rig.json', JSON.stringify({
      format: 'cavedu-teaching-rig-v1',
      joints: jointNames,
      parent: [-1, 0, 1, 0, 0],
      angles: state.rig
    }, null, 2), 'application/json');
    status('已匯出 teaching-rig.json');
  });

  async function applyStudioPayload(parsed) {
    if (!isAssetStudioV1(parsed)) throw new Error('不是 cavedu-asset-studio-v1 格式的資料');
    const patch = importFromAssetStudio(parsed);
    state.rig = patch.rig;
    state.frames = patch.frames;
    if (patch.image) {
      const rec = registerAsset(state, {
        name: patch.meta.sourceName,
        kind: 'studio-rig-character',
        source: 'asset-studio-v1-adapter',
        license: 'user-provided',
        width: 480,
        height: 520
      });
      await putAssetBlob(rec.id, patch.image);
      state.image = patch.image;
      state.activeAssetId = rec.id;
    }
    persist();
    setLab(1);
    status(`已橋接匯入「${patch.name}」（${patch.meta.boneCount} 骨 → 5 教學關節，${patch.meta.importedFrames} 關鍵影格）`);
  }

  on('syncStudio', async () => {
    try {
      const raw = localStorage.getItem('cavedu-studio-bridge-v1');
      if (!raw) throw new Error('尚未收到同步資料，請先在 Asset Studio 點「⚡ 同步回主站」');
      await applyStudioPayload(JSON.parse(raw));
    } catch (err) {
      status('同步失敗：' + err.message);
    }
  });

  on('importStudio', () => $('#studioFile').click());
  on('studioFile', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      await applyStudioPayload(JSON.parse(await f.text()));
    } catch (err) {
      status('橋接匯入失敗：' + err.message);
    }
    e.target.value = '';
  }, 'change');

  let bc = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel('cavedu-studio-bridge');
      bc.onmessage = (ev) => {
        if (ev.data && isAssetStudioV1(ev.data)) {
          applyStudioPayload(ev.data).catch(() => {});
        }
      };
    }
  } catch {}
  if (setCleanup) setCleanup(() => { if (bc) bc.close(); });

  draw();
}
