import { $, esc, on, dl, slider, bindRange, base, setupHiDPI } from '../core/utils.js?v=20261229-u5';
import { jointNames } from '../core/config.js?v=20261229-u5';
import { pose, interpol } from '../core/geometry.js?v=20261229-u5';
import { defaults } from '../core/state.js?v=20261229-u5';
import { exportMotionToAssetStudioClip } from '../core/adapter.js?v=20261229-u5';
import { generateMotion } from '../core/providers.js?v=20261229-u5';

export function renderMotion(ctx) {
  const { state, persist, status, controls, startLoop } = ctx;
  const g = setupHiDPI($('#cv'), 640, 400);
  let playing = true;
  let t = 0;
  let editing = state.rig.slice();

  controls(`
    <h3>1 秒動畫時間軸</h3>
    ${slider('time', '時間', 0, 1, 0.01, 0)}
    <div class="row">
      <button id="play">暫停 / 播放</button>
      <button id="walk">行走範例</button>
      <button id="attack">攻擊範例</button>
    </div>
    ${editing.map((v, i) => slider('m' + i, jointNames[i], -90, 90, 1, v)).join('')}
    <div class="row">
      <button id="key" class="primary">新增 / 覆寫影格</button>
      <button id="delkey">刪除影格</button>
    </div>
    <div id="keys" class="muted"></div>
    <div class="row">
      <button id="export">匯出動作 JSON</button>
      <button id="exportBridge">匯出 Studio 橋接檔</button>
    </div>
    <div class="divider"></div>
    <label>文字轉動作（受約束關鍵影格）
      <input id="motionPrompt" type="text" placeholder="例如：攻擊 / 跳躍 / 衝刺 / 揮手">
    </label>
    <button id="genMotion">產生動作影格</button>
    <div id="motionProv" class="provenance">模式：<strong>procedural</strong>（規則模板；可選接遠端 API）</div>
    <a class="btn-link" href="asset-studio.html" target="_blank" rel="noopener">進階動畫編輯器 ↗</a>
    <small>此動作關鍵影格會即時驅動 Lab 12 遊戲角色的移動姿勢與揮動。</small>
  `);

  function list() {
    $('#keys').textContent = '關鍵影格：' + state.frames.map((f) => f.t.toFixed(2) + 's').join(' / ');
  }

  function syncSliders() {
    playing = false;
    for (let i = 0; i < 5; i++) {
      $('#m' + i).value = editing[i];
      $('#m' + i + 'v').textContent = Number(editing[i]).toFixed(1);
    }
  }

  bindRange('time', (v) => {
    t = v;
    editing = interpol(state.frames, t).slice();
    syncSliders();
  });

  editing.forEach((_, i) => {
    bindRange('m' + i, (v) => { playing = false; editing[i] = v; });
  });

  on('play', () => { playing = !playing; });
  on('walk', () => { state.frames = defaults().frames; list(); playing = true; persist(); status('已套用行走預設'); });
  on('attack', () => {
    state.frames = [
      { t: 0, a: [0, -30, 10, 0, 0] },
      { t: 0.35, a: [-12, 75, 40, -12, 12] },
      { t: 0.6, a: [15, -65, -40, 10, -10] },
      { t: 1, a: [0, -30, 10, 0, 0] }
    ];
    list();
    playing = true;
    persist();
    status('已套用攻擊預設');
  });

  on('key', () => {
    playing = false;
    state.frames = state.frames.filter((f) => Math.abs(f.t - t) > 0.005);
    state.frames.push({ t: +t.toFixed(2), a: editing.slice() });
    state.frames.sort((a, b) => a.t - b.t);
    list();
    persist();
    status(`已保存 ${t.toFixed(2)}s 關鍵影格`);
  });

  on('delkey', () => {
    if (state.frames.length > 1) {
      const next = state.frames.filter((f) => Math.abs(f.t - t) > 0.005);
      if (next.length) {
        state.frames = next;
        list();
        persist();
        status(`已刪除 ${t.toFixed(2)}s 關鍵影格`);
      }
    }
  });

  on('export', () => {
    dl('motion.json', JSON.stringify(state.frames, null, 2), 'application/json');
    status('已匯出 motion.json');
  });
  on('exportBridge', () => {
    dl('motion-studio-bridge.json', JSON.stringify(exportMotionToAssetStudioClip(state), null, 2), 'application/json');
    status('已匯出 motion-studio-bridge.json（radian 轉換格式）');
  });

  on('genMotion', async () => {
    const prompt = $('#motionPrompt').value.trim() || '行走';
    const res = await generateMotion(prompt, state.rig);
    if (res.data?.frames?.length) {
      state.frames = res.data.frames;
      list();
      playing = true;
      persist();
      status(`已由「${prompt}」產生 ${res.data.frames.length} 個受約束關鍵影格`);
    }
    const box = $('#motionProv');
    if (box) {
      box.innerHTML = `來源：<strong>${esc(res.mode)}</strong> · ${esc(res.modelId)} · ${res.latencyMs}ms${res.fallbackReason ? '（' + esc(res.fallbackReason) + '）' : ''}`;
    }
  });

  list();
  startLoop((_, dt) => {
    if (playing) {
      t = (t + dt) % 1;
      const ti = $('#time');
      const tv = $('#timev');
      if (ti) ti.value = t;
      if (tv) tv.textContent = t.toFixed(2);
    }
    base(g);
    pose(g, playing ? interpol(state.frames, t) : editing, state, true);
    g.fillStyle = '#20374a';
    g.fillRect(50, 355, 540, 5);
    state.frames.forEach((f) => {
      g.fillStyle = '#ffc478';
      g.fillRect(48 + f.t * 540, 350, 5, 15);
    });
    g.fillStyle = '#74e6bd';
    g.fillRect(48 + t * 540, 344, 4, 25);
  });
}
