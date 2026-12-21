import { $, on, dl, slider, bindRange, base, setupHiDPI } from '../core/utils.js';
import { jointNames } from '../core/config.js';
import { pose } from '../core/geometry.js';
import { importFromAssetStudio, isAssetStudioV1 } from '../core/adapter.js';
import { registerAsset, putAssetBlob } from '../core/assets.js';

export function renderRigging(ctx) {
  const { state, persist, status, controls, setLab } = ctx;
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
    <button id="importStudio">匯入 Asset Studio v1 JSON</button>
    <input id="studioFile" type="file" accept=".json,application/json" class="hidden">
    <a class="btn-link" href="asset-studio.html" target="_blank" rel="noopener">開啟進階 15 骨骼工具 ↗</a>
    <small>此頁示範 FK（前向運動學），支援透過 adapter 轉換匯入 Asset Studio v1 角色與姿勢。</small>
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

  on('importStudio', () => $('#studioFile').click());
  on('studioFile', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const parsed = JSON.parse(await f.text());
      if (!isAssetStudioV1(parsed)) throw new Error('請選擇 cavedu-asset-studio-v1 格式的 JSON 檔');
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
    } catch (err) {
      status('橋接匯入失敗：' + err.message);
    }
    e.target.value = '';
  }, 'change');

  draw();
}
