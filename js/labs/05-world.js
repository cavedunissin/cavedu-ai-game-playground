import { $, on, dl, base, point, setupHiDPI } from '../core/utils.js?v=20261229-u5';
import { W, H, TILE_SIZE, MAP_OFFSET_Y, tileNames } from '../core/config.js?v=20261229-u5';
import { mapGen, tileDraw } from '../core/geometry.js?v=20261229-u5';
import { floodFill, validateWorldMap } from '../core/world-check.js?v=20261229-u5';

export function renderWorld(ctx) {
  const { state, persist, status, controls, setLab } = ctx;
  const c = $('#cv');
  const g = setupHiDPI(c, 640, 400);
  let tile = 1;
  let tool = 'paint'; // 'paint' | 'fill'
  const undoStack = [];
  const redoStack = [];
  let strokeDirty = false;

  controls(`
    <h3>20 × 12 Tilemap</h3>
    <div class="row">
      <button id="light" class="${state.side === 0 ? 'active' : ''}">光之世界</button>
      <button id="dark" class="${state.side === 1 ? 'active' : ''}">闇之世界</button>
    </div>
    <label>種子碼 <input type="number" id="seed" value="${state.seed}"></label>
    <button id="gen">依種子生成雙世界</button>
    <div class="row tiles">
      ${tileNames.map((n, i) => `<button data-tile="${i}" class="${i === 1 ? 'active' : ''}">${n}</button>`).join('')}
    </div>
    <div class="row">
      <button id="toolPaint" class="active">筆刷</button>
      <button id="toolFill">油漆桶填滿</button>
      <button id="undo">復原</button>
      <button id="redo">重做</button>
    </div>
    <div id="reachBox" class="validation-box"></div>
    <button id="export" class="primary">匯出雙世界 JSON</button>
    <small>點選或拖曳編輯地圖。系統會自動檢查起點阻塞與傳送門跳躍可達性。</small>
  `);

  function snapshot() {
    undoStack.push(state.maps[state.side].slice());
    if (undoStack.length > 40) undoStack.shift();
    redoStack.length = 0;
  }

  function updateValidation() {
    const res = validateWorldMap(state.maps[state.side], {
      gravity: state.gravity,
      jump: state.jump,
      speed: state.speed
    }, state.side);
    const box = $('#reachBox');
    if (!box) return;
    box.className = 'validation-box ' + (res.ok ? 'ok' : 'warn');
    const lines = [];
    if (res.ok) {
      lines.push(`✓ 可達性通過（跳高 ${res.stats.maxJumpTilesY} 格 / 水平 ${res.stats.maxJumpTilesX} 格）`);
      lines.push(`星晶 ${res.stats.reachableCoins}/${res.stats.coins} 可達 · 傳送門 ${res.stats.reachablePortals}/${res.stats.portals}`);
    } else {
      res.errors.forEach((e) => lines.push(`✗ ${e}`));
    }
    res.warnings.forEach((w) => lines.push(`! ${w}`));
    box.innerHTML = lines.map((l) => `<div>${l}</div>`).join('');
  }

  function draw() {
    base(g);
    tileDraw(g, state.maps[state.side], state.side);
    // Subtle spawn marker
    g.strokeStyle = '#74e6bd88';
    g.lineWidth = 2;
    g.setLineDash([4, 3]);
    g.strokeRect(1 * TILE_SIZE + 3, 8 * TILE_SIZE + MAP_OFFSET_Y + 3, TILE_SIZE - 6, TILE_SIZE * 2 - 6);
    g.setLineDash([]);
    updateValidation();
    status(`${state.side ? '闇' : '光'}之世界 / 種子 ${state.seed} / ${tool === 'fill' ? '填滿模式' : '筆刷模式'}`);
  }

  function applyAt(e) {
    const [x, y] = point(e, c);
    const i = Math.floor(x / TILE_SIZE);
    const j = Math.floor((y - MAP_OFFSET_Y) / TILE_SIZE);
    if (i < 0 || i >= W || j < 0 || j >= H) return;
    if (tool === 'fill') {
      snapshot();
      state.maps[state.side] = floodFill(state.maps[state.side], i, j, tile);
      persist();
      draw();
      return;
    }
    const idx = j * W + i;
    if (state.maps[state.side][idx] !== tile) {
      if (!strokeDirty) {
        snapshot();
        strokeDirty = true;
      }
      state.maps[state.side][idx] = tile;
      persist();
      draw();
    }
  }

  c.onpointerdown = (e) => {
    strokeDirty = false;
    c.setPointerCapture(e.pointerId);
    applyAt(e);
  };
  c.onpointermove = (e) => {
    if (e.buttons && tool === 'paint') applyAt(e);
  };
  c.onpointerup = () => { strokeDirty = false; };

  document.querySelectorAll('[data-tile]').forEach((b) => {
    b.onclick = () => {
      tile = +b.dataset.tile;
      document.querySelectorAll('[data-tile]').forEach((v) => v.classList.toggle('active', v === b));
    };
  });

  on('toolPaint', () => {
    tool = 'paint';
    $('#toolPaint').classList.add('active');
    $('#toolFill').classList.remove('active');
    draw();
  });
  on('toolFill', () => {
    tool = 'fill';
    $('#toolFill').classList.add('active');
    $('#toolPaint').classList.remove('active');
    draw();
  });
  on('undo', () => {
    if (!undoStack.length) return status('沒有可復原的步驟');
    redoStack.push(state.maps[state.side].slice());
    state.maps[state.side] = undoStack.pop();
    persist();
    draw();
    status('已復原一步');
  });
  on('redo', () => {
    if (!redoStack.length) return status('沒有可重做的步驟');
    undoStack.push(state.maps[state.side].slice());
    state.maps[state.side] = redoStack.pop();
    persist();
    draw();
    status('已重做一步');
  });

  on('light', () => { state.side = 0; persist(); setLab(4); });
  on('dark', () => { state.side = 1; persist(); setLab(4); });
  on('gen', () => {
    snapshot();
    state.seed = (+$('#seed').value || 0) >>> 0;
    state.maps = [mapGen(state.seed, 0), mapGen(state.seed + 100, 1)];
    persist();
    draw();
  });
  on('export', () => {
    dl('world.json', JSON.stringify({
      width: W,
      height: H,
      seed: state.seed,
      maps: state.maps
    }, null, 2), 'application/json');
    status('已匯出 world.json');
  });

  draw();
}
