import { on } from '../core/utils.js';

/* Lab 13：用中文點菜，AI 去 NVIDIA SimReady 素材庫搬道具。
   道具由 nvidia-simready-3d skill 實跑產出（中文 find → 看縮圖挑 →
   kit 減面合併 → gpu KTX2），素材在 assets/simready/lab13/。
   three.js 走 jsDelivr CDN（importmap 在 index.html），載入失敗會在
   狀態列誠實顯示，不假裝成功。 */

const PROPS = [
  { key: 'chair', zh: '木椅', query: '椅子', name: 'furniture_chair_wooden_old_a01', tri0: 36786, tri: 520, size: '0.54×0.91×0.44 m', focus: [-1.15, 0.45, 0.15] },
  { key: 'table', zh: '復古邊桌', query: '桌子', name: 'furniture_sideTable_woodenVintage_a01', tri0: 35186, tri: 427, size: '0.53×0.60×0.53 m', focus: [-0.25, 0.35, -0.1] },
  { key: 'crate', zh: '藍色塑膠籃', query: '木箱', name: 'crate_blue_a01', tri0: 60744, tri: 28, size: '0.61×0.25×0.41 m', focus: [0.55, 0.2, 0.45] },
  { key: 'apple', zh: '蘋果', query: '蘋果', name: 'food_produce_apple_c01', tri0: 9000, tri: 125, size: '0.07 m', focus: [-0.25, 0.64, -0.1] },
  { key: 'bike', zh: '綠色腳踏車', query: '腳踏車', name: 'vehicle_bicycle_green_a01', tri0: 480183, tri: 4141, size: '1.67×0.94×0.61 m', focus: [1.35, 0.5, -0.55] }
];

export function renderSimReady(ctx) {
  const { status, controls, setCleanup } = ctx;
  let disposed = false;
  let renderer = null;
  let controls3d = null;
  let material = null;
  let camera = null;
  let focusTarget = null;

  controls(`
    <h3>中文點菜 · AI 搬道具</h3>
    <p style="font-size:12px;color:var(--muted);line-height:1.6;margin:0">
      流程實跑：<code>find 椅子</code> 中文搜尋 3,285 樣素材 → 看縮圖挑選 →
      寫清單 → <code>kit</code> 減面合併 → 擺進 three.js 場景。拖曳轉動、滾輪縮放。
    </p>
    <div class="chip-grid" id="srChips">
      ${PROPS.map((p) => `<button type="button" class="chip" data-prop="${p.key}" style="cursor:pointer">🔎 ${p.query}</button>`).join('')}
    </div>
    <div class="validation-box" id="srInfo">點上面的中文關鍵字，看 AI 搬回來的道具和它的面數變化。</div>
    <div class="row">
      <label class="check-row"><input type="checkbox" id="srSpin"><span>自動旋轉</span></label>
      <label class="check-row"><input type="checkbox" id="srWire"><span>線框模式（看三角面）</span></label>
    </div>
    <button id="srReset" type="button">回到全景</button>
    <div class="divider"></div>
    <div class="validation-box ok">
      <span>5 樣道具合計：面數 <b>621,899 → 5,241</b>（剩 0.8%）</span>
      <span>貼圖 15 張 → 3 張；顯卡記憶體 788 MB → 64 MB → KTX2 <b>16 MB</b></span>
      <span>整套約 1.2 MB（原廠檔合計約 161 MB）</span>
    </div>
    <p style="font-size:11px;color:var(--muted);line-height:1.6;margin:0">
      3D 素材：NVIDIA SimReady Assets（NVIDIA），CC BY 4.0 授權，有修改（減面、貼圖重新整理）。
      <a href="https://huggingface.co/datasets/nvidia/simready-assets" target="_blank" rel="noopener">素材來源</a> ·
      <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">授權條款</a><br>
      用到 5 樣：crate_blue_a01、food_produce_apple_c01、furniture_chair_wooden_old_a01、
      furniture_sideTable_woodenVintage_a01、vehicle_bicycle_green_a01。
      工具：<a href="https://github.com/typeu910722-gife/nvidia-simready-3d" target="_blank" rel="noopener">nvidia-simready-3d</a>（MIT）
    </p>
  `);

  const stage = document.getElementById('stage');
  if (stage) stage.innerHTML = '<div id="srView" style="width:100%;aspect-ratio:16/10;min-height:250px"></div>';
  status('載入 SimReady 道具中…（three.js 走 CDN，需要網路）');

  document.querySelectorAll('[data-prop]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = PROPS.find((x) => x.key === btn.dataset.prop);
      const pct = (p.tri / p.tri0 * 100).toFixed(1);
      const info = document.getElementById('srInfo');
      if (info) info.innerHTML =
        `<span><b>${p.zh}</b>（${p.name}）</span>` +
        `<span>面數 ${p.tri0.toLocaleString()} → <b>${p.tri.toLocaleString()}</b>（剩 ${pct}%）· 尺寸 ${p.size}</span>`;
      focusTarget = p.focus;
      status(`find ${p.query} → 搬回「${p.zh}」，鏡頭對準它了`);
    });
  });

  on('srReset', () => { focusTarget = [0, 0.5, 0]; status('回到全景：5 樣道具一次看'); });
  on('srSpin', (e) => { if (controls3d) controls3d.autoRotate = e.target.checked; }, 'change');
  on('srWire', (e) => { if (material) material.wireframe = e.target.checked; }, 'change');

  setCleanup(() => {
    disposed = true;
    if (renderer) { renderer.setAnimationLoop(null); renderer.dispose(); }
    if (controls3d) controls3d.dispose();
  });

  (async () => {
    try {
      const THREE = await import('three');
      const { OrbitControls } = await import('three/addons/controls/OrbitControls.js');
      const { loadKit, place } = await import('../../assets/simready/props.js');
      if (disposed) return;
      const view = document.getElementById('srView');
      if (!view) return;

      renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      view.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x101418);
      scene.fog = new THREE.Fog(0x101418, 8, 20);
      camera = new THREE.PerspectiveCamera(45, 16 / 10, 0.1, 100);
      camera.position.set(3.2, 2.2, 4.2);
      controls3d = new OrbitControls(camera, renderer.domElement);
      controls3d.target.set(0, 0.5, 0);
      controls3d.enableDamping = true;
      controls3d.maxPolarAngle = Math.PI / 2.05;
      const spin = document.getElementById('srSpin');
      if (spin) controls3d.autoRotate = spin.checked;

      scene.add(new THREE.HemisphereLight(0xdfeaff, 0x33402e, 1.1));
      const sun = new THREE.DirectionalLight(0xffffff, 2.2);
      sun.position.set(4, 6, 3);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      scene.add(sun);
      const ground = new THREE.Mesh(
        new THREE.CircleGeometry(4, 64),
        new THREE.MeshStandardMaterial({ color: 0x27313d, roughness: 0.95 })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      scene.add(ground);

      const resize = () => {
        const w = view.clientWidth || 640;
        const h = view.clientHeight || 400;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      resize();
      new ResizeObserver(resize).observe(view);

      const kit = await loadKit('assets/simready/lab13/', { renderer });
      if (disposed) return;
      material = kit.material;
      const wire = document.getElementById('srWire');
      if (wire) material.wireframe = wire.checked;
      const { group } = place([kit], [
        { n: 'chair_wooden', x: -1.15, z: 0.15, ry: 0.5 },
        { n: 'sideTable', x: -0.25, z: -0.1, ry: 0.15 },
        { n: 'apple', x: -0.25, y: 0.60, z: -0.1 },
        { n: 'apple', x: -0.38, y: 0.60, z: 0.02, tint: [1.1, 0.85, 0.8] },
        { n: 'crate_blue', x: 0.55, z: 0.45, ry: -0.35 },
        { n: 'apple', x: 0.45, y: 0.26, z: 0.42 },
        { n: 'apple', x: 0.62, y: 0.26, z: 0.55, tint: [0.9, 1.05, 0.85] },
        { n: 'bicycle', x: 1.35, z: -0.55, ry: 2.55 }
      ]);
      group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      scene.add(group);
      status(`載入成功：${kit.items.length} 樣道具、${kit.saved.faces.toLocaleString()} 面、${kit.compressed ? 'KTX2 壓縮版' : 'JPG 版'}——拖曳轉動看看`);
      window.__lab13 = { ok: true, compressed: kit.compressed, items: kit.items.map((i) => i.name) };

      renderer.setAnimationLoop(() => {
        if (focusTarget) {
          controls3d.target.lerp(new THREE.Vector3(...focusTarget), 0.08);
          if (controls3d.target.distanceTo(new THREE.Vector3(...focusTarget)) < 0.01) focusTarget = null;
        }
        controls3d.update();
        renderer.render(scene, camera);
      });
    } catch (e) {
      if (disposed) return;
      status('載入失敗：' + e.message + '（three.js 走 CDN，請確認網路後重新整理）');
      window.__lab13 = { ok: false, error: String(e) };
      console.error(e);
    }
  })();
}
