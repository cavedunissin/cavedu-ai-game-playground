import { esc, on, dl } from '../core/utils.js?v=20261229-u5';
import { exportManifest } from '../core/assets.js?v=20261229-u5';
import { getProviderConfigSummary } from '../core/providers.js?v=20261229-u5';
import { exportStandaloneGame } from '../runtime/export-html.js?v=20261229-u5';
import { gameKeysHtml, bindGameKeys } from './06-physics.js?v=20261229-u5';

export function renderComposer(ctx) {
  const { state, persist, status, controls, mountGame, getGame, saveProject } = ctx;
  const prov = getProviderConfigSummary();

  controls(`
    <h3>雙世界冒險 · 遊戲組裝</h3>
    <label>遊戲名稱 <input id="title" value="${esc(state.name)}"></label>
    <label>NPC 任務文字 <textarea id="quest" rows="2">${esc(state.quest)}</textarea></label>
    <div class="row">
      <button type="button" id="stylePixel" class="${state.renderStyle !== 'rig' ? 'active' : ''}">32×32 像素主角</button>
      <button type="button" id="styleRig" class="${state.renderStyle === 'rig' ? 'active' : ''}">可動骨架裝甲</button>
    </div>
    <div class="row">
      <label class="check-row"><input type="checkbox" id="sfxToggle" checked><span>音效</span></label>
      <label class="check-row"><input type="checkbox" id="hbToggle"><span>Hitbox</span></label>
    </div>
    ${gameKeysHtml()}
    <button id="restart">重新開始</button>
    <button id="export" class="primary">匯出可玩 HTML 遊戲</button>
    <div class="row">
      <button id="project">匯出專案 JSON</button>
      <button id="manifest">匯出資產清單</button>
    </div>
    <div class="chip-grid">
      <span class="chip ok">✓ 角色/立繪</span>
      <span class="chip ok">✓ 動作影格</span>
      <span class="chip ok">✓ 裝備視覺</span>
      <span class="chip ok">✓ VFX 粒子</span>
      <span class="chip ok">✓ Web Audio</span>
      <span class="chip ok">✓ NPC 契約</span>
      <span class="chip">${prov.configured ? 'AI: 遠端 API' : 'AI: 零下載本地'}</span>
      <span class="chip">3D GLB 未入 2D</span>
    </div>
  `);

  on('title', (e) => { state.name = e.target.value; persist(); }, 'input');
  on('quest', (e) => { state.quest = e.target.value; persist(); }, 'input');
  on('export', () => { exportStandaloneGame(state); status('已匯出可離線執行的 cavedu-playable-game.html'); });
  on('project', saveProject);
  on('manifest', () => {
    dl('asset-manifest.json', JSON.stringify(exportManifest(state), null, 2), 'application/json');
    status('已匯出 asset-manifest.json');
  });

  mountGame({ showHitbox: false, sfx: true });
  on('hbToggle', (e) => {
    const gm = getGame();
    if (gm) gm.setShowHitbox(e.target.checked);
  }, 'change');
  on('stylePixel', () => {
    state.renderStyle = 'pixel';
    persist();
    document.getElementById('stylePixel')?.classList.add('active');
    document.getElementById('styleRig')?.classList.remove('active');
    status('已切換為 32×32 像素主角模式（匯出遊戲亦同步）。');
  });
  on('styleRig', () => {
    state.renderStyle = 'rig';
    persist();
    document.getElementById('styleRig')?.classList.add('active');
    document.getElementById('stylePixel')?.classList.remove('active');
    status('已切換為可動骨架裝甲模式：直接驅動 Lab 02/03 的四肢關鍵影格！');
  });
  on('sfxToggle', (e) => {
    const enabled = e.target.checked;
    const hb = document.getElementById('hbToggle')?.checked || false;
    mountGame({ showHitbox: hb, sfx: enabled });
    bindGameKeys(getGame);
  }, 'change');

  bindGameKeys(getGame);
}
