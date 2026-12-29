import { on } from '../core/utils.js?v=20261229-u5';

/* Lab 13：用中文點菜，AI 去 NVIDIA SimReady 素材庫搬道具。
   5 組預設 prompt 場景（復古角落／辦公室／市場攤位／廚房／車庫），
   每組 5 樣道具由 nvidia-simready-3d skill 實跑產出（中文 find →
   看縮圖挑 → kit 減面合併 → gpu KTX2），素材在 assets/simready/。
   復古角落另有低／中／高三檔面數可切換比品質與載入時間；
   其他場景只做低檔（控制 repo 大小，見面板說明）。
   載入時間預估＝實際下載位元組（KTX2 路徑）×8 ÷ 網速，
   10 Mbps 與 50 Mbps 兩種假設，不含解碼與伺服器延遲；
   狀態列另顯示這次實測耗時。three.js 走 jsDelivr CDN。 */

const est = (mb) => `約 ${(mb * 8 / 10).toFixed(1)} 秒（10 Mbps）／${(mb * 8 / 50).toFixed(2)} 秒（50 Mbps）`;

const TIERS = [
  { id: 'low', label: '低面數', kit: 'assets/simready/lab13/', faces: 5241, loadMB: 2.31, vram: '64 MB → KTX2 16 MB' },
  { id: 'mid', label: '中面數', kit: 'assets/simready/lab13-mid/', faces: 49434, loadMB: 9.60, vram: '64 MB → KTX2 16 MB' },
  { id: 'high', label: '高面數', kit: 'assets/simready/lab13-high/', faces: 112355, loadMB: 10.78, vram: '64 MB → KTX2 16 MB' }
];

const SCENES = [
  {
    id: 'retro', title: '復古角落', tiers: true,
    prompt: '幫我組一個復古角落：木椅、復古邊桌、藍色塑膠籃、蘋果、綠色腳踏車',
    faces0: 621899, faces: 5241, loadMB: 2.31,
    items: [
      { zh: '木椅', query: '椅子', name: 'furniture_chair_wooden_old_a01', tri0: 36786, tri: [520, 3631, 7594], size: '0.54×0.91×0.44 m', focus: [-1.15, 0.45, 0.15] },
      { zh: '復古邊桌', query: '桌子', name: 'furniture_sideTable_woodenVintage_a01', tri0: 35186, tri: [427, 2476, 5768], size: '0.53×0.60×0.53 m', focus: [-0.25, 0.35, -0.1] },
      { zh: '藍色塑膠籃', query: '木箱', name: 'crate_blue_a01', tri0: 60744, tri: [28, 6886, 15031], size: '0.61×0.25×0.41 m', focus: [0.55, 0.2, 0.45] },
      { zh: '蘋果', query: '蘋果', name: 'food_produce_apple_c01', tri0: 9000, tri: [125, 1586, 4766], size: '0.07 m', focus: [-0.25, 0.64, -0.1] },
      { zh: '綠色腳踏車', query: '腳踏車', name: 'vehicle_bicycle_green_a01', tri0: 480183, tri: [4141, 34855, 79196], size: '1.67×0.94×0.61 m', focus: [1.35, 0.5, -0.55] }
    ],
    place: [
      { n: 'chair_wooden', x: -1.15, z: 0.15, ry: 0.5 },
      { n: 'sideTable', x: -0.25, z: -0.1, ry: 0.15 },
      { n: 'apple', x: -0.25, y: 0.60, z: -0.1 },
      { n: 'apple', x: -0.38, y: 0.60, z: 0.02, tint: [1.1, 0.85, 0.8] },
      { n: 'crate_blue', x: 0.55, z: 0.45, ry: -0.35 },
      { n: 'apple', x: 0.45, y: 0.26, z: 0.42 },
      { n: 'apple', x: 0.62, y: 0.26, z: 0.55, tint: [0.9, 1.05, 0.85] },
      { n: 'bicycle', x: 1.35, z: -0.55, ry: 2.55 }
    ]
  },
  {
    id: 'office', title: '辦公室', kit: 'assets/simready/office/',
    prompt: '幫我組一間辦公室：書桌、辦公椅、螢幕、鍵盤、印表機',
    faces0: 376139, faces: 3288, loadMB: 1.93,
    items: [
      { zh: '書桌', query: '書桌', name: 'desk_a01', tri0: 277118, tri: [567], size: '0.80×0.76×1.80 m', focus: [0, 0.4, 0] },
      { zh: '辦公椅', query: '椅子', name: 'chair_office_amf_black_a01', tri0: 32253, tri: [794], size: '0.54×0.81×0.57 m', focus: [-0.3, 0.4, 0.85] },
      { zh: '螢幕', query: '螢幕', name: 'computer_monitor_office_a01', tri0: 10867, tri: [507], size: '0.54×0.39×0.17 m', focus: [-0.3, 0.95, -0.15] },
      { zh: '鍵盤', query: '鍵盤', name: 'computer_keyboard_a01', tri0: 27378, tri: [560], size: '0.44×0.02×0.14 m', focus: [-0.3, 0.78, 0.18] },
      { zh: '印表機', query: '電腦', name: 'computer_printer_office_a01', tri0: 28523, tri: [860], size: '0.41×0.43×0.50 m', focus: [0.62, 0.95, -0.05] }
    ],
    place: [
      { n: 'desk_a01', x: 0, z: 0, ry: 1.57 },
      { n: 'monitor_office', x: -0.3, y: 0.76, z: -0.15, ry: -1.57 },
      { n: 'keyboard', x: -0.3, y: 0.76, z: 0.18, ry: 0.05 },
      { n: 'chair_office', x: -0.3, z: 0.9, ry: 1.57 },
      { n: 'printer_office', x: 0.62, y: 0.76, z: -0.05, ry: -1.2 }
    ]
  },
  {
    id: 'market', title: '市場攤位', kit: 'assets/simready/market/',
    prompt: '幫我組一個市場攤位：黑色塑膠籃、香蕉、番茄、復古秤、麵包',
    faces0: 492108, faces: 8541, loadMB: 3.04,
    items: [
      { zh: '黑色塑膠籃', query: '木箱', name: 'crate_black_a02', tri0: 58612, tri: [3785], size: '0.61×0.24×0.41 m', focus: [-0.75, 0.2, 0.25] },
      { zh: '香蕉', query: '香蕉', name: 'food_produce_banana_a01', tri0: 7996, tri: [508], size: '0.12×0.03×0.16 m', focus: [-0.7, 0.28, 0.3] },
      { zh: '番茄', query: '番茄', name: 'food_produce_tomato_a01', tri0: 9996, tri: [534], size: '0.06 m', focus: [-0.85, 0.28, 0.18] },
      { zh: '復古秤', query: '秤', name: 'appliance_scale_vintage_a01', tri0: 115440, tri: [2429], size: '0.33×0.32×0.27 m', focus: [0, 0.2, -0.25] },
      { zh: '麵包', query: '麵包', name: 'grocery_bakery_bread_a01', tri0: 300064, tri: [1285], size: '0.22×0.06×0.09 m', focus: [0.75, 0.3, 0.3] }
    ],
    place: [
      { n: 'crate_black', x: -0.75, z: 0.25, ry: 0.2 },
      { n: 'crate_black', x: 0.75, z: 0.3, ry: -0.25 },
      { n: 'tomato', x: -0.88, y: 0.22, z: 0.16 },
      { n: 'tomato', x: -0.74, y: 0.22, z: 0.3, tint: [1.05, 0.9, 0.85] },
      { n: 'banana', x: -0.62, y: 0.24, z: 0.36, ry: 0.7 },
      { n: 'scale_vintage', x: 0, z: -0.25, ry: -1.57 },
      { n: 'banana', x: 0, y: 0.33, z: -0.25, ry: -0.4 },
      { n: 'bread_a01', x: 0.64, y: 0.24, z: 0.24, ry: 0.4 },
      { n: 'bread_a01', x: 0.88, y: 0.24, z: 0.42, ry: -0.5, tint: [1.05, 0.95, 0.85] }
    ]
  },
  {
    id: 'kitchen', title: '廚房', kit: 'assets/simready/kitchen/',
    prompt: '幫我組一間廚房：冰箱、爐連烤箱、銅鍋、水槽櫃、玻璃瓶',
    faces0: 2262641, faces: 3760, loadMB: 2.06,
    items: [
      { zh: '冰箱', query: '冰箱', name: 'refrigerator_a01', tri0: 944378, tri: [1090], size: '0.62×1.42×1.22 m', focus: [-1.3, 0.7, -0.5] },
      { zh: '爐連烤箱', query: '烤箱', name: 'appliance_oven_stove_combo_a01', tri0: 804141, tri: [1400], size: '0.71×0.91×0.76 m', focus: [-0.35, 0.5, -0.55] },
      { zh: '銅鍋', query: '鍋子', name: 'cookware_pot_copper_c01', tri0: 110420, tri: [512], size: '0.24×0.14×0.32 m', focus: [-0.35, 0.98, -0.55] },
      { zh: '水槽櫃', query: '水槽', name: 'fixture_cabinet_underSink_a01', tri0: 382000, tri: [556], size: '0.65×0.90×1.67 m', focus: [0.65, 0.45, -0.6] },
      { zh: '玻璃瓶', query: '瓶子', name: 'kitchenware_bottle_glass_a01', tri0: 21702, tri: [202], size: '0.06×0.22×0.06 m', focus: [1.1, 1.0, -0.6] }
    ],
    place: [
      { n: 'refrigerator', x: -1.3, z: -0.5, ry: -1.57 },
      { n: 'oven_stove', x: -0.35, z: -0.55, ry: -1.57 },
      { n: 'pot_copper', x: -0.35, y: 0.91, z: -0.55 },
      { n: 'cabinet_underSink', x: 0.65, z: -0.6, ry: -1.57 },
      { n: 'bottle_glass', x: 1.12, y: 0.9, z: -0.6 },
      { n: 'bottle_glass', x: 0.95, y: 0.9, z: -0.45, tint: [0.9, 1.05, 0.9] }
    ]
  },
  {
    id: 'garage', title: '車庫修理角', kit: 'assets/simready/garage/',
    prompt: '幫我組一個車庫修理角：白色機車、工具箱、輪胎、油桶、滅火器',
    faces0: 1719320, faces: 7268, loadMB: 2.55,
    items: [
      { zh: '白色機車', query: '機車', name: 'vehicle_scooter_white_a01', tri0: 725480, tri: [5185], size: '1.63×0.97×0.61 m', focus: [0.1, 0.5, -0.35] },
      { zh: '工具箱', query: '工具箱', name: 'storage_toolbox_standard_hardCase_d01', tri0: 292752, tri: [587], size: '0.31×0.28×0.53 m', focus: [-0.95, 0.2, 0.55] },
      { zh: '輪胎', query: '輪胎', name: 'wheelAssembly_tire_a01', tri0: 499844, tri: [673], size: '0.69×0.69×0.25 m', focus: [1.15, 0.35, 0.35] },
      { zh: '油桶', query: '油桶', name: 'drum_steel_a01', tri0: 100452, tri: [353], size: '0.62×0.87×0.64 m', focus: [-1.35, 0.45, -0.65] },
      { zh: '滅火器', query: '滅火器', name: 'fireExtinguisher_abc_a03', tri0: 100792, tri: [470], size: '0.14×0.54×0.19 m', focus: [1.35, 0.3, -0.55] }
    ],
    place: [
      { n: 'scooter', x: 0.1, z: -0.35, ry: -0.35 },
      { n: 'toolbox', x: -0.95, z: 0.55, ry: 0.4 },
      { n: 'tire', x: 1.15, z: 0.35, ry: 0.3 },
      { n: 'tire', x: 1.0, z: -0.2, ry: 0.95 },
      { n: 'drum_steel', x: -1.35, z: -0.65 },
      { n: 'fireExtinguisher', x: 1.4, z: -0.6, ry: -0.5 }
    ]
  }
];

const ALL_NAMES = SCENES.flatMap((s) => s.items.map((i) => i.name)).join('、');

export function renderSimReady(ctx) {
  const { status, controls, setCleanup } = ctx;
  let disposed = false;
  let renderer = null;
  let controls3d = null;
  let camera = null;
  let scene3d = null;
  let placeFn = null;
  let loadKitFn = null;
  let currentGroup = null;
  let currentMaterial = null;
  let currentWorld = null;
  let collidersCtor = null;
  let resizeObs = null;
  let avatarGroup = null;
  let walkMode = false;
  const walkKeys = new Set();
  const avatarPos = { x: 0, y: 0, z: 1.65 };
  let focusTarget = null;
  let sceneIdx = 0;
  let tierIdx = 0;
  let loadToken = 0;
  const loadedUrls = new Set();

  controls(`
    <h3>中文點菜 · AI 搬道具</h3>
    <p style="font-size:12px;color:var(--muted);line-height:1.6;margin:0">
      選一句 prompt，AI 就去 NVIDIA SimReady 素材庫（3,285 樣）用中文找道具、
      看縮圖挑選、減面合併，再擺進 three.js 場景。拖曳轉動、滾輪縮放。
    </p>
    <div id="srScenes" style="display:flex;flex-direction:column;gap:6px">
      ${SCENES.map((s, i) => `
        <button type="button" data-scene="${i}" style="text-align:left;cursor:pointer;line-height:1.5">
          <b>${s.title}</b>「${s.prompt}」<br>
          <span style="font-size:11px;opacity:.75">5 樣道具 · 面數 ${s.faces0.toLocaleString()} → ${s.faces.toLocaleString()} · 下載 ${s.loadMB.toFixed(2)} MB · 預估載入 ${est(s.loadMB)}</span>
        </button>`).join('')}
    </div>
    <div class="divider"></div>
    <p style="font-size:12px;color:var(--muted);line-height:1.6;margin:0">
      <b>面數三檔</b>（只在「復古角落」比：同一組道具、同一鏡頭角度，品質差異最明顯；
      其他場景只做低檔，控制下載量）。切換時鏡頭不重置，開線框模式看三角面密度。
    </p>
    <div id="srTiers" style="display:flex;flex-direction:column;gap:6px">
      ${TIERS.map((t, i) => `
        <button type="button" data-tier="${i}" style="text-align:left;cursor:pointer;line-height:1.5">
          <b>${t.label}</b> ${t.faces.toLocaleString()} 面 · 下載 ${t.loadMB.toFixed(2)} MB · 預估載入 ${est(t.loadMB)}
        </button>`).join('')}
    </div>
    <div class="chip-grid" id="srChips"></div>
    <div class="validation-box" id="srInfo">點上面的中文關鍵字，看 AI 搬回來的道具和它的面數變化。</div>
    <div class="row">
      <label class="check-row"><input type="checkbox" id="srSpin"><span>自動旋轉</span></label>
      <label class="check-row"><input type="checkbox" id="srWire"><span>線框模式（看三角面）</span></label>
    </div>
    <div class="row">
      <button id="srReset" type="button">回到全景</button>
      <button id="srWalk" type="button" class="primary">🚶 走進場景碰撞試玩</button>
    </div>
    <div id="srWalkPad" class="row keys hidden">
      <button type="button" data-wkey="w">▲ 前</button>
      <button type="button" data-wkey="s">▼ 後</button>
      <button type="button" data-wkey="a">◀ 左</button>
      <button type="button" data-wkey="d">▶ 右</button>
      <small style="width:100%">WASD 或方向鍵走動，親自撞撞看 SimReady 減面碰撞體（Colliders.slide）！</small>
    </div>
    <div class="divider"></div>
    <div class="validation-box ok" id="srStats"></div>
    <p style="font-size:11px;color:var(--muted);line-height:1.6;margin:0">
      載入預估＝下載位元組（KTX2 路徑）×8 ÷ 網速，不含解碼與伺服器延遲；
      KTX2 檔案比 JPG 大、下載較慢，但進顯卡不展開、記憶體只剩四分之一。
      狀態列會顯示這次實測耗時（第二次切回已快取，會標明）。
    </p>
    <p style="font-size:11px;color:var(--muted);line-height:1.6;margin:0">
      3D 素材：NVIDIA SimReady Assets（NVIDIA），CC BY 4.0 授權，有修改（減面、貼圖重新整理）。
      <a href="https://huggingface.co/datasets/nvidia/simready-assets" target="_blank" rel="noopener">素材來源</a> ·
      <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">授權條款</a><br>
      用到 25 樣：${ALL_NAMES}。
      工具：<a href="https://github.com/typeu910722-gife/nvidia-simready-3d" target="_blank" rel="noopener">nvidia-simready-3d</a>（MIT）
    </p>
  `);

  const stage = document.getElementById('stage');
  if (stage) stage.innerHTML = '<div id="srView" style="width:100%;aspect-ratio:16/10;min-height:250px"></div>';
  status('載入 SimReady 道具中…（three.js 走 CDN，需要網路）');

  const cur = () => SCENES[sceneIdx];
  const curKit = () => cur().tiers ? TIERS[tierIdx] : { kit: cur().kit, faces: cur().faces, loadMB: cur().loadMB, label: '低面數' };

  function refreshButtons() {
    document.querySelectorAll('[data-scene]').forEach((b) => {
      b.classList.toggle('chip', true);
      b.classList.toggle('ok', Number(b.dataset.scene) === sceneIdx);
    });
    document.querySelectorAll('[data-tier]').forEach((b) => {
      b.classList.toggle('chip', true);
      b.classList.toggle('ok', !!cur().tiers && Number(b.dataset.tier) === tierIdx);
      b.disabled = !cur().tiers;
      b.style.opacity = cur().tiers ? '' : '.45';
    });
    const chips = document.getElementById('srChips');
    if (chips) chips.innerHTML = cur().items.map((p, i) =>
      `<button type="button" class="chip" data-prop="${i}" style="cursor:pointer">🔎 ${p.query}</button>`).join('');
    chips?.querySelectorAll('[data-prop]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = cur().items[Number(btn.dataset.prop)];
        const tri = p.tri[cur().tiers ? tierIdx : 0];
        const pct = (tri / p.tri0 * 100).toFixed(1);
        const info = document.getElementById('srInfo');
        if (info) info.innerHTML =
          `<span><b>${p.zh}</b>（${p.name}）</span>` +
          `<span>面數 ${p.tri0.toLocaleString()} → <b>${tri.toLocaleString()}</b>（剩 ${pct}%）· 尺寸 ${p.size}</span>`;
        focusTarget = p.focus;
        status(`find ${p.query} → 搬回「${p.zh}」，鏡頭對準它了`);
      });
    });
    const stats = document.getElementById('srStats');
    if (stats) {
      const k = curKit();
      stats.innerHTML =
        `<span>${cur().title}${cur().tiers ? ' · ' + TIERS[tierIdx].label : ''}：面數 <b>${cur().faces0.toLocaleString()} → ${k.faces.toLocaleString()}</b></span>` +
        `<span>下載 ${k.loadMB.toFixed(2)} MB · 預估載入 ${est(k.loadMB)}</span>` +
        `<span>貼圖合併成 3 張；顯卡記憶體 64 MB → KTX2 <b>16 MB</b></span>`;
    }
  }

  async function loadCurrent() {
    if (!loadKitFn || disposed) return;
    const token = ++loadToken;
    const s = cur();
    const k = curKit();
    const cached = loadedUrls.has(k.kit);
    status(`載入「${s.title}」${s.tiers ? TIERS[tierIdx].label : ''}中…預估 ${est(k.loadMB)}`);
    const t0 = performance.now();
    try {
      const kit = await loadKitFn(k.kit, { renderer });
      if (disposed || token !== loadToken) return;
      loadedUrls.add(k.kit);
      const secs = (performance.now() - t0) / 1000;
      if (currentGroup) {
        scene3d.remove(currentGroup);
        currentGroup.traverse((o) => {
          if (o.isMesh && o.geometry) o.geometry.dispose();
        });
      }
      currentMaterial = kit.material;
      const wire = document.getElementById('srWire');
      if (wire) currentMaterial.wireframe = wire.checked;
      const { group, solids } = placeFn([kit], s.place);
      currentWorld = collidersCtor ? new collidersCtor(solids) : null;
      avatarPos.x = 0;
      avatarPos.y = 0;
      avatarPos.z = 1.65;
      if (currentWorld) currentWorld.slide(avatarPos, 0.25);
      if (avatarGroup) avatarGroup.position.set(avatarPos.x, 0, avatarPos.z);
      group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      currentGroup = group;
      scene3d.add(group);
      status(`載入成功：「${s.title}」${s.tiers ? TIERS[tierIdx].label + '、' : ''}${kit.items.length} 樣道具、${kit.saved.faces.toLocaleString()} 面、${kit.compressed ? 'KTX2 壓縮版' : 'JPG 版'}——實測 ${secs.toFixed(2)} 秒${cached ? '（已快取）' : ''}，預估 ${est(k.loadMB)}`);
      window.__lab13 = { ok: true, scene: s.id, tier: s.tiers ? TIERS[tierIdx].id : 'low', compressed: kit.compressed, faces: kit.saved.faces, items: kit.items.map((i) => i.name) };
    } catch (e) {
      if (disposed || token !== loadToken) return;
      status('載入失敗：' + e.message + '（請確認網路後再點一次）');
      window.__lab13 = { ok: false, error: String(e) };
      console.error(e);
    }
  }

  document.querySelectorAll('[data-scene]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sceneIdx = Number(btn.dataset.scene);
      focusTarget = null;
      refreshButtons();
      loadCurrent();
    });
  });
  document.querySelectorAll('[data-tier]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!cur().tiers) return;
      tierIdx = Number(btn.dataset.tier);
      focusTarget = null;
      refreshButtons();
      loadCurrent();
    });
  });

  function onWalkKeyDown(e) {
    if (!walkMode) return;
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      walkKeys.add(k);
      e.preventDefault();
    }
  }
  function onWalkKeyUp(e) {
    walkKeys.delete(e.key.toLowerCase());
  }
  function onWalkBlur() { walkKeys.clear(); }
  window.addEventListener('keydown', onWalkKeyDown);
  window.addEventListener('keyup', onWalkKeyUp);
  window.addEventListener('blur', onWalkBlur);

  document.querySelectorAll('[data-wkey]').forEach((b) => {
    b.onpointerdown = (e) => { b.setPointerCapture(e.pointerId); walkKeys.add(b.dataset.wkey); };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => walkKeys.delete(b.dataset.wkey);
  });

  on('srWalk', () => {
    walkMode = !walkMode;
    walkKeys.clear();
    const btn = document.getElementById('srWalk');
    const pad = document.getElementById('srWalkPad');
    if (btn) {
      btn.classList.toggle('active', walkMode);
      btn.textContent = walkMode ? '🎥 切回自由鏡頭' : '🚶 走進場景碰撞試玩';
    }
    if (pad) pad.classList.toggle('hidden', !walkMode);
    if (avatarGroup) avatarGroup.visible = walkMode;
    if (walkMode) {
      avatarPos.x = 0; avatarPos.y = 0; avatarPos.z = 1.65;
      if (currentWorld) currentWorld.slide(avatarPos, 0.25);
      if (avatarGroup) avatarGroup.position.set(avatarPos.x, 0, avatarPos.z);
      status('已進入場景試玩！按 WASD 或方向鍵走動，試試撞桌子、腳踏車與木箱的真實碰撞體。');
    } else {
      focusTarget = [0, 0.5, 0];
      status('已切回自由鏡頭檢視模式。');
    }
  });

  on('srReset', () => { focusTarget = [0, 0.5, 0]; status('回到全景：5 樣道具一次看'); });
  on('srSpin', (e) => { if (controls3d) controls3d.autoRotate = e.target.checked; }, 'change');
  on('srWire', (e) => { if (currentMaterial) currentMaterial.wireframe = e.target.checked; }, 'change');

  refreshButtons();
  setCleanup(() => {
    disposed = true;
    walkKeys.clear();
    window.removeEventListener('keydown', onWalkKeyDown);
    window.removeEventListener('keyup', onWalkKeyUp);
    window.removeEventListener('blur', onWalkBlur);
    if (resizeObs) { resizeObs.disconnect(); resizeObs = null; }
    if (currentGroup) {
      currentGroup.traverse((o) => { if (o.isMesh && o.geometry) o.geometry.dispose(); });
      currentGroup = null;
    }
    if (renderer) { renderer.setAnimationLoop(null); renderer.dispose(); }
    if (controls3d) controls3d.dispose();
  });

  (async () => {
    try {
      const THREE = await import('three');
      const { OrbitControls } = await import('three/addons/controls/OrbitControls.js');
      const props = await import('../../assets/simready/props.js?v=20261229-u5');
      if (disposed) return;
      loadKitFn = props.loadKit;
      placeFn = props.place;
      collidersCtor = props.Colliders;
      const view = document.getElementById('srView');
      if (!view) return;

      renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      view.appendChild(renderer.domElement);

      scene3d = new THREE.Scene();
      scene3d.background = new THREE.Color(0x101418);
      scene3d.fog = new THREE.Fog(0x101418, 8, 20);
      camera = new THREE.PerspectiveCamera(45, 16 / 10, 0.1, 100);
      camera.position.set(3.2, 2.2, 4.2);
      controls3d = new OrbitControls(camera, renderer.domElement);
      controls3d.target.set(0, 0.5, 0);
      controls3d.enableDamping = true;
      controls3d.maxPolarAngle = Math.PI / 2.05;
      const spin = document.getElementById('srSpin');
      if (spin) controls3d.autoRotate = spin.checked;

      scene3d.add(new THREE.HemisphereLight(0xdfeaff, 0x33402e, 1.1));
      const sun = new THREE.DirectionalLight(0xffffff, 2.2);
      sun.position.set(4, 6, 3);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      scene3d.add(sun);
      const ground = new THREE.Mesh(
        new THREE.CircleGeometry(4, 64),
        new THREE.MeshStandardMaterial({ color: 0x27313d, roughness: 0.95 })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      scene3d.add(ground);

      // Stylized 3D Star Mech explorer avatar for walkthrough collider mode
      avatarGroup = new THREE.Group();
      const bodyMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.18, 0.42, 6, 12),
        new THREE.MeshStandardMaterial({ color: 0x64d8d1, roughness: 0.35, metalness: 0.3 })
      );
      bodyMesh.position.y = 0.42;
      bodyMesh.castShadow = true;
      const visorMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.10, 0.16),
        new THREE.MeshStandardMaterial({ color: 0x5ff5ff, emissive: 0x38bdf8, emissiveIntensity: 0.9 })
      );
      visorMesh.position.set(0, 0.56, 0.12);
      const ringMesh = new THREE.Mesh(
        new THREE.RingGeometry(0.22, 0.27, 24),
        new THREE.MeshBasicMaterial({ color: 0xf7c948, side: THREE.DoubleSide })
      );
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.y = 0.01;
      avatarGroup.add(bodyMesh, visorMesh, ringMesh);
      avatarGroup.position.set(avatarPos.x, 0, avatarPos.z);
      avatarGroup.visible = walkMode;
      scene3d.add(avatarGroup);

      const resize = () => {
        const w = view.clientWidth || 640;
        const h = view.clientHeight || 400;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      resize();
      resizeObs = new ResizeObserver(resize);
      resizeObs.observe(view);

      await loadCurrent();

      let prevNow = performance.now();
      const fwd = new THREE.Vector3();
      const right = new THREE.Vector3();
      renderer.setAnimationLoop((now) => {
        const dt = Math.min(0.05, Math.max(0, (now - prevNow) / 1000));
        prevNow = now;
        if (walkMode && avatarGroup) {
          const mvF = (walkKeys.has('w') || walkKeys.has('arrowup') ? 1 : 0) - (walkKeys.has('s') || walkKeys.has('arrowdown') ? 1 : 0);
          const mvR = (walkKeys.has('d') || walkKeys.has('arrowright') ? 1 : 0) - (walkKeys.has('a') || walkKeys.has('arrowleft') ? 1 : 0);
          if (mvF !== 0 || mvR !== 0) {
            camera.getWorldDirection(fwd);
            fwd.y = 0;
            if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, -1);
            fwd.normalize();
            right.set(-fwd.z, 0, fwd.x);
            const dx = fwd.x * mvF + right.x * mvR;
            const dz = fwd.z * mvF + right.z * mvR;
            const len = Math.hypot(dx, dz) || 1;
            const spd = 2.1 * dt;
            avatarPos.x += (dx / len) * spd;
            avatarPos.z += (dz / len) * spd;
            const rad = Math.hypot(avatarPos.x, avatarPos.z);
            if (rad > 3.65) {
              avatarPos.x *= 3.65 / rad;
              avatarPos.z *= 3.65 / rad;
            }
            const hit = currentWorld ? currentWorld.slide(avatarPos, 0.24, 1.5, 0.15) : false;
            avatarGroup.position.set(avatarPos.x, Math.abs(Math.sin(now * 0.012)) * 0.035, avatarPos.z);
            avatarGroup.rotation.y = Math.atan2(dx, dz);
            if (hit) status('💥 碰撞體生效！主角正沿著 SimReady 道具邊緣滑動（Colliders.slide）');
          } else {
            avatarGroup.position.y = 0;
          }
          controls3d.target.lerp(new THREE.Vector3(avatarPos.x, 0.55, avatarPos.z), 0.12);
        } else if (focusTarget) {
          controls3d.target.lerp(new THREE.Vector3(...focusTarget), 0.08);
          if (controls3d.target.distanceTo(new THREE.Vector3(...focusTarget)) < 0.01) focusTarget = null;
        }
        controls3d.update();
        renderer.render(scene3d, camera);
      });
    } catch (e) {
      if (disposed) return;
      status('載入失敗：' + e.message + '（three.js 走 CDN，請確認網路後重新整理）');
      window.__lab13 = { ok: false, error: String(e) };
      console.error(e);
    }
  })();
}
