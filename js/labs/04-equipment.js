import { $, on, dl, slider, bindRange, base, clamp, setupHiDPI } from '../core/utils.js?v=20261229-u5';
import { weapons } from '../core/config.js?v=20261229-u5';
import { pose } from '../core/geometry.js?v=20261229-u5';

// 與 Lab 12 runtime（js/runtime/game.js）同一組數值：
// 投射物以 speed px/s 飛行、存續 life 秒後消失，敵人 HP 50、每發扣 power。
export const TARGET_HP = 50;
export const weaponReach = (w) => Math.round(w.speed * w.life);
export const shotsToDefeat = (w, hp = TARGET_HP) => Math.ceil(hp / w.power);
export const shotHits = (w, distance) => distance <= weaponReach(w);

const ORIGIN_X = 150; // 投射物起點（角色手部附近）
const SHOT_Y = 196;
const GROUND_Y = 330;

export function renderEquipment(ctx) {
  const { state, persist, status, controls, startLoop } = ctx;
  const cv = $('#cv');
  const g = setupHiDPI(cv, 640, 400);
  let distance = 120; // 靶的距離 px（本頁試射設定，不寫入專案）
  let targetHp = TARGET_HP;
  let shots = 0;
  let hits = 0;
  let shot = null; // { x, life, w } 飛行中的投射物
  let flash = 0; // 命中閃爍計時
  let lastResult = '';

  const weapon = () => weapons[state.equipment] || weapons.none;

  controls(`
    <h3>裝備試射場</h3>
    <p style="font-size:13px;line-height:1.6;margin:0">
      換武器不只是換造型：<strong>打多痛、飛多遠</strong>都不一樣。
      選一把武器、拉開靶的距離，按「試射」看它打不打得到——
      射程 = 彈速 × 存續時間，飛不到就是飛不到。
    </p>
    <label>武器
      <select id="weapon">
        ${Object.entries(weapons).map(([k, v]) => `<option value="${k}" ${k === state.equipment ? 'selected' : ''}>${v.name}（ATK ${v.power} · 射程 ${weaponReach(v)}px）</option>`).join('')}
      </select>
    </label>
    <div class="chip-grid" id="compare" aria-label="四把武器比較"></div>
    ${slider('dist', '靶的距離 px', 30, 260, 5, distance)}
    <div class="row">
      <button id="fire" class="primary">試射（也可點畫布）</button>
      <button id="resetTarget">靶重置</button>
    </div>
    <div class="metric" id="stats"></div>
    <div id="verdict" style="font-size:13px;line-height:1.6" aria-live="polite"></div>
    <label class="check-row">
      <input type="checkbox" id="shield" ${state.shield ? 'checked' : ''}>
      <span>裝備護盾（Lab 12 實際效果：陷阱傷害 40→20/秒、守衛傷害 32→15/秒）</span>
    </label>
    <button id="export">匯出裝備 JSON</button>
    <small>試射場是示意場景，但 ATK／彈速／存續／靶 HP 50 都與 Lab 06 / Lab 12 遊戲 runtime 用同一組數值，選好的裝備會直接帶進遊戲。</small>
  `);

  function refreshPanel() {
    const w = weapon();
    const reach = weaponReach(w);
    $('#compare').innerHTML = Object.entries(weapons).map(([k, v]) =>
      `<span class="chip ${k === state.equipment ? 'ok' : ''}">${v.name} ATK ${v.power} · ${weaponReach(v)}px · ${shotsToDefeat(v)} 發</span>`
    ).join('');
    $('#stats').textContent = `ATK ${w.power} · 射程 ${reach}px`;
    const canHit = shotHits(w, distance);
    $('#verdict').innerHTML =
      `${w.name}：彈速 ${w.speed}px/s × 存續 ${w.life}s = 射程 <strong>${reach}px</strong>；` +
      `靶在 ${distance}px，${canHit ? '打得到' : `<strong>打不到</strong>（${state.equipment === 'staff' ? '這已經是最遠的武器，把靶拉近' : '換能量杖，或把靶拉近'}）`}。` +
      `打倒 HP ${TARGET_HP} 的靶要 ${shotsToDefeat(w)} 發全中。` +
      (lastResult ? `<br>${lastResult}` : '');
  }

  function fire() {
    if (shot) return;
    if (targetHp <= 0) {
      status('靶已經倒了，按「靶重置」再試。');
      return;
    }
    shots++;
    shot = { x: ORIGIN_X, life: weapon().life, w: weapon() };
    status(`試射第 ${shots} 發：${weapon().name} 飛向 ${distance}px 外的靶…`);
  }

  function resolveShot() {
    const w = shot.w;
    if (shotHits(w, distance)) {
      hits++;
      targetHp = Math.max(0, targetHp - w.power);
      flash = 0.35;
      lastResult = targetHp <= 0
        ? `🎯 打倒了！共試射 ${shots} 發、命中 ${hits} 發。換一把武器或拉遠距離再挑戰。`
        : `命中！靶 HP 剩 ${targetHp}（已試射 ${shots} 發、命中 ${hits} 發）。`;
    } else {
      lastResult = `沒打到：投射物飛了 ${weaponReach(w)}px 就消失，靶在 ${distance}px（已試射 ${shots} 發、命中 ${hits} 發）。`;
    }
    status(lastResult);
    shot = null;
    refreshPanel();
  }

  function draw() {
    const w = weapon();
    const reach = weaponReach(w);
    const targetX = ORIGIN_X + distance;
    base(g);

    // 地面與距離尺
    g.fillStyle = '#1a3049';
    g.fillRect(0, GROUND_Y, 640, 400 - GROUND_Y);
    g.strokeStyle = '#3a5a78';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(ORIGIN_X, GROUND_Y + 26);
    g.lineTo(targetX, GROUND_Y + 26);
    g.stroke();
    g.fillStyle = '#9fc3dd';
    g.font = '13px system-ui';
    g.textAlign = 'center';
    g.fillText(`${distance}px`, (ORIGIN_X + targetX) / 2, GROUND_Y + 46);

    // 射程上限標記：投射物最遠飛到這裡
    const reachX = ORIGIN_X + reach;
    g.strokeStyle = shotHits(w, distance) ? '#74e6bd' : '#ce687a';
    g.setLineDash([5, 5]);
    g.beginPath();
    g.moveTo(reachX, 120);
    g.lineTo(reachX, GROUND_Y);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = shotHits(w, distance) ? '#74e6bd' : '#e59aa7';
    g.fillText(`射程上限 ${reach}px`, clamp(reachX, 70, 570), 108);

    // 角色（裝備掛在手部掛點）
    pose(g, [0, -30, 0, 0, 0], state, false, 100, 228, 0.85, true);

    // 靶（HP 50，同 Lab 12 闇世界敵人）
    const down = targetHp <= 0;
    g.save();
    g.translate(targetX, GROUND_Y);
    if (down) g.rotate(Math.PI / 2.4);
    g.fillStyle = flash > 0 ? '#f2f7fb' : '#5b4a78';
    g.beginPath();
    g.roundRect(-18, -86, 36, 86, 10);
    g.fill();
    g.fillStyle = '#2a2140';
    g.fillRect(-12, -74, 24, 14);
    g.fillStyle = '#e8f7fe';
    g.fillRect(-8, -69, 5, 5);
    g.fillRect(3, -69, 5, 5);
    g.restore();
    // HP 條
    g.fillStyle = '#22384f';
    g.fillRect(targetX - 30, GROUND_Y - 108, 60, 8);
    g.fillStyle = down ? '#5a6b7a' : '#74e6bd';
    g.fillRect(targetX - 30, GROUND_Y - 108, (60 * targetHp) / TARGET_HP, 8);
    g.fillStyle = '#cfe6f5';
    g.fillText(down ? '靶已倒下' : `靶 HP ${targetHp} / ${TARGET_HP}`, targetX, GROUND_Y - 116);

    // 飛行中的投射物
    if (shot) {
      g.fillStyle = shot.w.color;
      g.beginPath();
      g.arc(shot.x, SHOT_Y, 7, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 0.35;
      g.beginPath();
      g.arc(shot.x - 16, SHOT_Y, 5, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;
    }
    g.textAlign = 'left';
  }

  on('weapon', (e) => {
    state.equipment = e.target.value;
    persist();
    lastResult = '';
    refreshPanel();
    status(`已裝備：${weapon().name}（ATK ${weapon().power} · 射程 ${weaponReach(weapon())}px）${state.shield ? ' + 護盾' : ''}`);
  }, 'change');
  on('shield', (e) => {
    state.shield = e.target.checked;
    persist();
    status(state.shield ? '護盾已裝備：陷阱 40→20/秒、守衛 32→15/秒（Lab 12）。' : '護盾已卸下。');
  }, 'change');
  bindRange('dist', (v) => { distance = v; refreshPanel(); });
  on('fire', fire);
  cv.onpointerdown = fire;
  on('resetTarget', () => {
    targetHp = TARGET_HP;
    shots = 0;
    hits = 0;
    shot = null;
    lastResult = '';
    refreshPanel();
    status('靶已重置（HP 50），試射次數歸零。');
  });
  on('export', () => {
    const w = weapon();
    dl('equipment.json', JSON.stringify({
      weapon: state.equipment,
      name: w.name,
      attack: w.power,
      projectileSpeedPxPerSec: w.speed,
      projectileLifeSec: w.life,
      reachPx: weaponReach(w),
      shotsToDefeatHp50: shotsToDefeat(w),
      shield: state.shield,
      shieldDamagePerSec: state.shield
        ? { trap: 20, guard: 15 }
        : { trap: 40, guard: 32 }
    }, null, 2), 'application/json');
    status('已匯出 equipment.json（含射程與護盾實際傷害）');
  });

  refreshPanel();
  status(`已裝備：${weapon().name}（ATK ${weapon().power} · 射程 ${weaponReach(weapon())}px）。拉距離、按試射。`);
  startLoop((_, dt) => {
    if (flash > 0) flash -= dt;
    if (shot) {
      shot.x += shot.w.speed * dt;
      shot.life -= dt;
      if (shot.x >= ORIGIN_X + distance && shotHits(shot.w, distance)) resolveShot();
      else if (shot.life <= 0) resolveShot();
    }
    draw();
  });
}
