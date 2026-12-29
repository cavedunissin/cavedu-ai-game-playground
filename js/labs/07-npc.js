import { $, esc, on, base, setupHiDPI } from '../core/utils.js?v=20261229-u5';
import { pose } from '../core/geometry.js?v=20261229-u5';
import { defaults } from '../core/state.js?v=20261229-u5';
import { npcRespond } from '../core/providers.js?v=20261229-u5';

export function renderNpc(ctx) {
  const { state, persist, controls, setLab } = ctx;
  const g = setupHiDPI($('#cv'), 640, 400);

  controls(`
    <h3>星界守衛 · 規則式代理</h3>
    <div class="chat" id="chat" aria-live="polite"></div>
    <div class="row">
      <button id="ask">詢問任務</button>
      <button id="report">回報完成</button>
      <button id="explore">模擬探索</button>
    </div>
    <label>自由文字（關鍵字判斷）
      <input id="msg" placeholder="任務 / 世界 / 你好">
    </label>
    <div class="row">
      <button id="send" class="primary">送出</button>
      <button id="resetnpc">清空 NPC 記憶</button>
    </div>
    <div id="npcProv" class="provenance">來源：<strong>procedural</strong>（rule-fsm-v1；遊戲狀態為唯一 truth source）</div>
    <small>此代理使用 state.npc 契約（與遊戲 runtime 共用）。未設定遠端 API 時為規則式代理，非 LLM；遠端模型亦無法繞過通關條件。</small>
  `);

  function say(who, msg) {
    const p = document.createElement('p');
    const b = document.createElement('b');
    b.textContent = who + '：';
    p.append(b, document.createTextNode(msg));
    const chat = $('#chat');
    chat.append(p);
    chat.scrollTop = chat.scrollHeight;
  }

  function draw() {
    base(g);
    pose(g, [0, 0, 0, 0, 0], state, false, 320, 184, 0.95);
    g.fillStyle = '#162c3d';
    g.fillRect(60, 320, 520, 55);
    g.fillStyle = '#74e6bd';
    g.font = '16px system-ui';
    g.fillText(
      `記憶：${state.npc.asked ? '已接任務' : '未接任務'} / 探索 ${state.npc.visits} / ${state.npc.done ? '已完成' : '進行中'}`,
      80, 352
    );
  }

  function ask() {
    state.npc.asked = true;
    say('守衛', state.quest);
    persist();
    draw();
  }

  function report() {
    if (state.npc.asked && state.npc.visits >= 2) {
      state.npc.done = true;
      say('守衛', '教學模擬任務完成！（正式通關仍請於 Lab 12 完成實際挑戰）');
    } else {
      say('守衛', '請先接受任務，再模擬探索至少兩次。');
    }
    persist();
    draw();
  }

  on('ask', ask);
  on('report', report);
  on('explore', () => {
    state.npc.visits++;
    say('系統', `模擬探索 +1（累計 ${state.npc.visits}）`);
    persist();
    draw();
  });
  on('send', async () => {
    const m = $('#msg').value.trim();
    if (!m) return;
    say('你', m);
    $('#msg').value = '';
    const res = await npcRespond(m, { npc: state.npc, quest: state.quest });
    if (res.data?.intent === 'ask_quest') {
      state.npc.asked = true;
      persist();
      draw();
    } else if (res.data?.intent === 'report_ok' && res.data.allowComplete) {
      state.npc.done = true;
      persist();
      draw();
    }
    say('守衛', res.data?.reply || '暫時無法回應。');
    const box = $('#npcProv');
    if (box) {
      box.innerHTML = `來源：<strong>${esc(res.mode)}</strong> · ${esc(res.modelId)} · ${res.latencyMs}ms${res.fallbackReason ? '（' + esc(res.fallbackReason) + '）' : ''}`;
    }
  });
  on('resetnpc', () => {
    state.npc = defaults().npc;
    persist();
    setLab(6);
  });

  say('守衛', '旅人，歡迎回來。' + (state.npc.asked ? '你已接受任務。' : '你需要任務嗎？'));
  draw();
}
