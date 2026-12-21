import { $, on, dl, base, setupHiDPI } from '../core/utils.js';
import { weapons } from '../core/config.js';
import { pose } from '../core/geometry.js';

export function renderEquipment(ctx) {
  const { state, persist, status, controls } = ctx;
  const g = setupHiDPI($('#cv'), 640, 400);

  controls(`
    <h3>裝備與掛點</h3>
    <label>武器
      <select id="weapon">
        ${Object.entries(weapons).map(([k, v]) => `<option value="${k}" ${k === state.equipment ? 'selected' : ''}>${v.name}（ATK ${v.power}）</option>`).join('')}
      </select>
    </label>
    <label class="check-row">
      <input type="checkbox" id="shield" ${state.shield ? 'checked' : ''}>
      <span>裝備護盾（DEF +15，減半陷阱與守衛傷害）</span>
    </label>
    <div class="metric" id="stats"></div>
    <button id="export" class="primary">匯出裝備 JSON</button>
    <small>裝備造型與攻防數值會同步帶入 Lab 06 / Lab 12 遊戲 runtime。</small>
  `);

  function draw() {
    base(g);
    pose(g, [0, -30, 0, 0, 0], state, false, 320, 184, 1, true);
    const w = weapons[state.equipment] || weapons.none;
    $('#stats').textContent = `ATK ${w.power} / DEF ${state.shield ? 15 : 0}`;
    status(`已裝備：${w.name}${state.shield ? ' + 護盾' : ''}`);
  }

  on('weapon', (e) => { state.equipment = e.target.value; persist(); draw(); }, 'change');
  on('shield', (e) => { state.shield = e.target.checked; persist(); draw(); }, 'change');
  on('export', () => {
    const w = weapons[state.equipment] || weapons.none;
    dl('equipment.json', JSON.stringify({
      weapon: state.equipment,
      name: w.name,
      attack: w.power,
      shield: state.shield,
      defense: state.shield ? 15 : 0
    }, null, 2), 'application/json');
    status('已匯出 equipment.json');
  });

  draw();
}
