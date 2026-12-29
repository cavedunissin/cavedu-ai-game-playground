import { $, esc, on, dl, png, base, pixelDraw, imageFor, drawChar, point, setupHiDPI } from '../core/utils.js?v=20261229-u5';
import { pixelTemplate, resizePixels } from '../core/geometry.js?v=20261229-u5';
import { registerAsset, putAssetBlob } from '../core/assets.js?v=20261229-u5';
import { generateImage } from '../core/providers.js?v=20261229-u5';

export function renderCharacter(ctx) {
  const { state, persist, status, controls, promptbar } = ctx;
  const c = $('#cv');
  const g = setupHiDPI(c, 640, 400);
  let ink = '#64d8d1';
  let erase = false;
  let img = imageFor(state.image);

  controls(`
    <h3>像素角色工作台</h3>
    <div class="row">
      <button id="robot">星界機甲</button>
      <button id="knight">黃金聖衣</button>
      <button id="space">鋼鐵戰甲</button>
    </div>
    <div class="row">
      <button id="res32" class="${state.pixels.length === 1024 ? 'active' : ''}">32×32 高精細</button>
      <button id="res16" class="${state.pixels.length === 256 ? 'active' : ''}">16×16 復古</button>
    </div>
    <label>畫筆顏色 <input type="color" id="ink" value="${ink}"></label>
    <div class="row">
      <button id="brush" class="active">畫筆</button>
      <button id="erase">橡皮擦</button>
      <button id="clear">清空</button>
    </div>
    <button id="import">匯入 PNG / JPG / WebP</button>
    <input id="imageFile" type="file" accept="image/png,image/jpeg,image/webp">
    <button id="remove">移除匯入立繪</button>
    <button id="export" class="primary">匯出角色 PNG</button>
    <div class="divider"></div>
    <a class="btn-link" href="asset-studio.html" target="_blank" rel="noopener">送往 Asset Studio v0.2 拆圖 ↗</a>
    <small id="assetCount">資產庫：${(state.assetsMeta || []).length} 筆登錄。未設定遠端 API 時不會在瀏覽器下載生圖模型。</small>
  `);

  // Prompt area lives in the wide strip under the stage, not at the
  // bottom of the controls column (first-screen fit, 2026-12-29).
  promptbar(`
    <label class="prompt-label">生圖提示詞（複製至外部 AI 或呼叫遠端 Provider）
      <textarea id="prompt" rows="2">全身正面 2D 遊戲角色，${esc(state.name)}，四肢分開，透明背景，無文字，清晰輪廓，適合骨架綁定。</textarea>
    </label>
    <div class="prompt-actions">
      <button id="aiGenChar">優化提示詞 / 呼叫 Provider</button>
      <div id="charProv" class="provenance">模式：<strong>procedural</strong>（零下載本地提示詞模板）</div>
    </div>
  `);

  const getSide = () => (state.pixels.length === 1024 ? 32 : 16);

  function draw() {
    const side = getSide();
    const cell = 320 / side;
    base(g);
    g.fillStyle = '#192c3d';
    g.fillRect(32, 32, 320, 320);
    pixelDraw(g, state.pixels, 32, 32, 320);
    g.strokeStyle = side === 32 ? '#34495c55' : '#34495c';
    g.lineWidth = side === 32 ? 0.45 : 0.7;
    for (let i = 0; i <= side; i++) {
      g.beginPath();
      g.moveTo(32 + i * cell, 32);
      g.lineTo(32 + i * cell, 352);
      g.stroke();
      g.beginPath();
      g.moveTo(32, 32 + i * cell);
      g.lineTo(352, 32 + i * cell);
      g.stroke();
    }
    drawChar(g, state, 400, 107, 200, img);
    g.fillStyle = '#a3b2c6';
    g.font = '15px system-ui';
    g.fillText(`${side} × ${side} 編輯`, 32, 378);
    g.fillText(state.image ? '匯入立繪預覽' : '遊戲角色預覽', 400, 335);
    const b32 = $('#res32');
    const b16 = $('#res16');
    if (b32) b32.classList.toggle('active', side === 32);
    if (b16) b16.classList.toggle('active', side === 16);
  }

  function paint(e) {
    const side = getSide();
    const cell = 320 / side;
    const [x, y] = point(e, c);
    const i = Math.floor((x - 32) / cell);
    const j = Math.floor((y - 32) / cell);
    if (i >= 0 && i < side && j >= 0 && j < side) {
      state.pixels[j * side + i] = erase ? '' : ink;
      state.image = '';
      state.activeAssetId = null;
      persist();
      draw();
      status('像素已更新（並即時同步至遊戲角色）');
    }
  }

  c.onpointerdown = (e) => { c.setPointerCapture(e.pointerId); paint(e); };
  c.onpointermove = (e) => { if (e.buttons) paint(e); };

  ['robot', 'knight', 'space'].forEach((k, idx) => {
    on(k, () => {
      const side = getSide();
      state.pixels = pixelTemplate(idx, ink, side);
      state.image = '';
      state.activeAssetId = null;
      persist();
      draw();
      status(`已套用「${k}」${side}×${side} 模板`);
    });
  });

  on('res32', () => {
    if (getSide() === 32) return;
    state.pixels = resizePixels(state.pixels, 32);
    persist();
    draw();
    status('已升級至 32×32（1,024 格）高精細畫布');
  });
  on('res16', () => {
    if (getSide() === 16) return;
    state.pixels = resizePixels(state.pixels, 16);
    persist();
    draw();
    status('已切換至 16×16（256 格）復古畫布');
  });

  on('ink', (e) => { ink = e.target.value; }, 'input');
  on('brush', () => { erase = false; $('#brush').classList.add('active'); $('#erase').classList.remove('active'); });
  on('erase', () => { erase = true; $('#erase').classList.add('active'); $('#brush').classList.remove('active'); });
  on('clear', () => { state.pixels.fill(''); state.image = ''; state.activeAssetId = null; draw(); persist(); status('已清空畫布'); });
  on('import', () => $('#imageFile').click());
  on('imageFile', (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 10 * 1024 * 1024) {
      status('圖片超過 10 MB 上限，請縮小後再匯入。');
      return;
    }
    const r = new FileReader();
    r.onload = () => {
      const im = imageFor(r.result);
      im.onload = async () => {
        const cv = document.createElement('canvas');
        cv.width = cv.height = 256;
        const a = cv.getContext('2d');
        const k = Math.min(256 / im.width, 256 / im.height);
        a.drawImage(im, (256 - im.width * k) / 2, (256 - im.height * k) / 2, im.width * k, im.height * k);
        const dataUrl = cv.toDataURL('image/png');
        const rec = registerAsset(state, {
          name: f.name,
          kind: 'character-image',
          source: 'local-upload',
          license: 'user-provided',
          width: 256,
          height: 256
        });
        await putAssetBlob(rec.id, dataUrl);
        state.image = dataUrl;
        state.activeAssetId = rec.id;
        img = imageFor(state.image);
        img.onload = draw;
        persist();
        const cnt = $('#assetCount');
        if (cnt) cnt.textContent = `資產庫：${state.assetsMeta.length} 筆登錄（已儲存至本地 IndexedDB）。`;
        status(`立繪已匯入並登錄（ID: ${rec.id}），像素畫仍保留。`);
      };
      im.onerror = () => status('圖片解碼失敗，請確認檔案格式為 PNG / JPG / WebP。');
    };
    r.readAsDataURL(f);
    e.target.value = '';
  }, 'change');

  on('remove', () => { state.image = ''; state.activeAssetId = null; draw(); persist(); status('已切回像素畫角色。'); });
  on('export', () => {
    const t = document.createElement('canvas');
    t.width = t.height = 256;
    drawChar(t.getContext('2d'), state, 0, 0, 256, img);
    png(t, 'character.png');
    status('已匯出 character.png（256×256）');
  });

  on('aiGenChar', async () => {
    const box = $('#charProv');
    const res = await generateImage($('#prompt').value);
    if (res.data?.prompt) $('#prompt').value = res.data.prompt;
    if (res.data?.image) {
      state.image = res.data.image;
      img = imageFor(state.image);
      img.onload = draw;
      persist();
    }
    if (box) {
      box.innerHTML = `來源：<strong>${esc(res.mode)}</strong> · ${esc(res.modelId)} · ${res.latencyMs}ms${res.fallbackReason ? '（' + esc(res.fallbackReason) + '）' : ''}`;
    }
    status(res.data?.image ? '已由遠端 Provider 生成並套用角色立繪。' : '已優化角色提示詞（目前為零下載本地模式）。');
  });

  img.onload = draw;
  const onCharChanged = () => {
    img = imageFor(state.image);
    img.onload = draw;
    draw();
  };
  window.addEventListener('cavedu:character-changed', onCharChanged);
  if (ctx.setCleanup) ctx.setCleanup(() => window.removeEventListener('cavedu:character-changed', onCharChanged));
  draw();
}
