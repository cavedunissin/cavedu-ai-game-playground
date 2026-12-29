import { pixelTemplate } from './core/geometry.js?v=20261229-u5';

/* CAVEDU AI Game per-lab mischievous easter eggs (daily batches).
   AI Game is a single-page app: app.js calls mountFunEgg(meta.id) on every
   setLab(), and the button mounts in its own row under .workhead so mobile
   header buttons stay horizontal. Effects are reversible / auto-reverting
   and never touch lab state. A lab counts as done only when its entry below
   exists AND its button was verified to trigger on the public page. */

// Batch 2026-12-27: AI Game all 12 labs. Themes rotate per lab
// (duck fall / boom / Saint-Seiya-style cloth / Iron-Man-style HUD /
// neon / jelly / particle rain) — not one gag repeated.
const EGGS = {
  character: { label: '✨ 角色聖衣著裝', sound: 'cloth', effect: 'cloth', quote: '燃燒吧小宇宙！16×16 像素聖衣著裝，256 格每一格都是你畫的 ✨🎨' },
  rigging: { label: '🍮 骨架果凍抖', sound: 'boing', effect: 'jelly', quote: '肩膀一轉、手肘跟著ㄉㄨㄞ！子骨骼跟隨父骨骼就是 FK 的本事 🍮🦴' },
  motion: { label: '🌀 關鍵影格大迴旋', sound: 'boing', effect: 'spin', quote: '兩個關鍵影格之間全靠插值！轉一圈回來，動作就這樣被補出來 🌀🎞️' },
  equipment: { label: '💥 裝備試射大爆發', sound: 'boom', effect: 'boom', quote: '砰！射程＝彈速×存續時間，能量杖打得到遠靶、星光劍打不到（卡通版）💥🏹' },
  world: { label: '🗺️ 星晶地圖雨', sound: 'quack', effect: 'rain', glyphs: ['⭐', '💎', '🦆', '🗺️'], quote: '同一個 seed 永遠生同一張圖！星晶雨下完，記得跑可達性檢查 🗺️⭐' },
  physics: { label: '🦆 重力鴨子跌倒', sound: 'fall', effect: 'fall', quote: '重力拉太大，鴨子跳起來就跌倒！固定步長 1/60s，跌也要跌得一致 🦆🍎' },
  npc: { label: '🦾 NPC 掃描 HUD', sound: 'power', effect: 'ironman', quote: 'J.A.R.V.I.S.：NPC 掃描完成，規則式代理不會在沒通關時亂宣告勝利！' },
  vfx: { label: '🎆 粒子霓虹全開', sound: 'laser', effect: 'neon', quote: '粒子霓虹全開！數量、擴散、重力、alpha 衰減，生命週期全在你手上 🎆🌈' },
  audio: { label: '🎵 音符雨', sound: 'chime', effect: 'rain', glyphs: ['🎵', '🎶', '🦆', '🔊'], quote: '四種波形下成音符雨！sine 溫柔、square 復古，包絡決定它多快消失 🎵〰️' },
  mesh: { label: '🌀 3D 模型大迴旋', sound: 'boing', effect: 'spin', quote: '頂點、三角面、法線轉一圈！匯出的 GLB 拿去 Blender 也轉得動 🌀🧊' },
  mocap: { label: '📹 影格差分大搖晃', sound: 'boom', effect: 'shake', quote: '前後影格一相減，動的地方全現形！搖晃的是差分質心，不是 Pose AI 📹〰️' },
  composer: { label: '🎉 通關煙火大爆發', sound: 'boom', effect: 'boom', quote: '砰！角色、世界、NPC、特效、音效全組裝好了，這才是真的能玩的遊戲（卡通版）🎉🎮' },
  simready: { label: '🍎 蘋果道具雨', sound: 'quack', effect: 'rain', glyphs: ['🍎', '🪑', '🚲', '🦆'], quote: '中文點菜、AI 搬道具！621,899 面減到 5,241 面，蘋果下雨也不怕卡 🍎🪑' }
};

let rainTimer = null;
let toastTimer = null;
let audioCtx = null;

function ensureChrome() {
  if (document.querySelector('.game-fun-toast')) return;
  const st = document.createElement('style');
  st.textContent =
    '.game-fun-egg-row{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}' +
    '.game-fun-egg-btn{white-space:nowrap;flex:none;display:inline-flex;align-items:center;gap:6px;padding:6px 14px;border-radius:999px;background:rgba(15,23,42,.92);border:2px solid rgba(250,204,21,.65);color:#fef08a;font:700 13px "Noto Sans TC",sans-serif;cursor:pointer;transition:transform .15s,background .15s}' +
    '.game-fun-egg-btn:hover{transform:translateY(-1px)}' +
    '.game-fun-egg-btn.active{background:linear-gradient(135deg,#b45309,#facc15);color:#1c1917;border-color:#fef08a}' +
    '.game-fun-toast{position:fixed;right:18px;bottom:24px;z-index:10000;max-width:min(340px,88vw);padding:11px 16px;border-radius:12px;background:#1e1330;border:1.5px solid #fbbf24;color:#ffffff;font-size:13.5px;font-weight:600;line-height:1.5;box-shadow:0 12px 32px rgba(0,0,0,.55);opacity:0;transform:translateY(8px);pointer-events:none;transition:opacity .18s,transform .18s}' +
    '.game-fun-toast.show{opacity:1;transform:translateY(0)}' +
    '.game-fun-particle{position:fixed;top:-28px;z-index:9998;pointer-events:none;font-size:22px;animation:game-fun-fall 3s linear forwards}' +
    '@keyframes game-fun-fall{to{transform:translateY(105vh) rotate(360deg);opacity:.2}}' +
    'body.game-fun-neon canvas{filter:hue-rotate(155deg) saturate(1.5) contrast(1.08)}' +
    '.game-fun-fall{animation:game-fun-fallover 1.9s ease-in-out}' +
    '@keyframes game-fun-fallover{0%{transform:rotate(0)}18%{transform:rotate(-7deg) translateY(4px)}32%{transform:rotate(72deg) translateY(26px)}55%{transform:rotate(78deg) translateY(30px)}72%{transform:rotate(-6deg)}86%{transform:rotate(3deg)}100%{transform:rotate(0)}}' +
    '.game-fun-shake{animation:game-fun-shake .7s ease-in-out}' +
    '@keyframes game-fun-shake{0%,100%{transform:translate(0)}15%{transform:translate(-9px,5px) rotate(-1.2deg)}30%{transform:translate(8px,-6px) rotate(1.2deg)}45%{transform:translate(-7px,-4px)}60%{transform:translate(6px,5px)}78%{transform:translate(-3px,2px)}}' +
    '.game-fun-jelly{animation:game-fun-jelly .9s ease-in-out}' +
    '@keyframes game-fun-jelly{0%,100%{transform:scale(1,1)}25%{transform:scale(1.04,.94)}50%{transform:scale(.96,1.05)}75%{transform:scale(1.02,.98)}}' +
    '.game-fun-spin{animation:game-fun-spin 1.1s ease-in-out}' +
    '@keyframes game-fun-spin{0%{transform:rotate(0) scale(1)}55%{transform:rotate(300deg) scale(1.03)}100%{transform:rotate(360deg) scale(1)}}' +
    '.game-fun-flash{position:fixed;inset:0;z-index:9997;pointer-events:none;background:radial-gradient(circle at 50% 45%,rgba(254,240,138,.95),rgba(249,115,22,.55) 42%,transparent 72%);animation:game-fun-flash .65s ease-out forwards}' +
    '@keyframes game-fun-flash{from{opacity:1}to{opacity:0}}' +
    '.game-fun-bang{position:fixed;left:50%;top:42%;z-index:9999;pointer-events:none;font-size:96px;transform:translate(-50%,-50%);animation:game-fun-pop .9s ease-out forwards}' +
    '@keyframes game-fun-pop{0%{transform:translate(-50%,-50%) scale(.3);opacity:0}35%{opacity:1}100%{transform:translate(-50%,-58%) scale(1.5) rotate(10deg);opacity:0}}' +
    '.game-fun-cloth-piece{position:fixed;z-index:9999;pointer-events:none;font-size:34px;filter:drop-shadow(0 0 10px gold);transition:all .85s cubic-bezier(.2,.9,.25,1.2)}' +
    '.game-fun-cosmos{position:fixed;inset:0;z-index:9996;pointer-events:none;background:radial-gradient(circle at 50% 45%,rgba(250,204,21,.38),rgba(30,27,75,.35) 55%,transparent 78%);animation:game-fun-flash 1.6s ease-out forwards}' +
    '.game-fun-hud{position:fixed;inset:12px;z-index:9996;pointer-events:none;border:2px solid rgba(56,189,248,.75);border-radius:18px;box-shadow:inset 0 0 60px rgba(56,189,248,.25);color:#7dd3fc;font:700 13px monospace;padding:14px}' +
    '.game-fun-reactor{position:fixed;left:50%;top:44%;z-index:9999;pointer-events:none;width:74px;height:74px;margin:-37px;border-radius:50%;background:radial-gradient(circle,#fff 0 18%,#bae6fd 32%,#0284c7 58%,transparent 72%);box-shadow:0 0 42px 14px rgba(56,189,248,.8);animation:game-fun-pop 1.5s ease-out forwards}' +
    'canvas.game-fun-aura-gold{box-shadow:0 0 28px 6px rgba(250,204,21,.65),inset 0 0 24px rgba(250,204,21,.22)!important;border-radius:6px}' +
    'canvas.game-fun-aura-iron{box-shadow:0 0 28px 6px rgba(56,189,248,.65),inset 0 0 24px rgba(220,38,38,.25)!important;border-radius:6px}';
  document.head.append(st);
  const toast = document.createElement('div');
  toast.className = 'game-fun-toast';
  toast.setAttribute('role', 'status');
  document.body.append(toast);
}

function showToast(msg) {
  const toast = document.querySelector('.game-fun-toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3600);
}

function tone(type, f0, f1, dur, gainVal, delay) {
  const t0 = audioCtx.currentTime + (delay || 0);
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t0 + dur);
  g.gain.setValueAtTime(gainVal, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur + 0.02);
  osc.connect(g).connect(audioCtx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.04);
}

function playSound(kind) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    if (kind === 'quack') { tone('sawtooth', 340, 190, 0.11, 0.13, 0); tone('sawtooth', 340, 190, 0.11, 0.13, 0.15); }
    else if (kind === 'boom') tone('sine', 160, 38, 0.48, 0.3, 0);
    else if (kind === 'fall') { tone('triangle', 620, 140, 0.44, 0.15, 0); tone('sawtooth', 340, 190, 0.11, 0.12, 0.62); }
    else if (kind === 'cloth') [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone('triangle', f, f, 0.32, 0.13, i * 0.11));
    else if (kind === 'power') tone('sawtooth', 90, 720, 0.6, 0.1, 0);
    else if (kind === 'laser') tone('triangle', 880, 160, 0.24, 0.14, 0);
    else if (kind === 'boing') tone('sine', 180, 520, 0.2, 0.17, 0);
    else [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone('sine', f, f, 0.24, 0.11, i * 0.08));
  } catch (_) {}
}

function spawnParticle(glyphs) {
  const el = document.createElement('span');
  el.className = 'game-fun-particle';
  el.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
  el.style.left = Math.random() * 94 + 2 + 'vw';
  el.style.animationDuration = 2.2 + Math.random() * 1.6 + 's';
  document.body.append(el);
  setTimeout(() => el.remove(), 4000);
}

export function mountFunEgg(labId) {
  // Switching labs must not leave a previous lab's toggle effect running.
  clearInterval(rainTimer);
  rainTimer = null;
  document.body.classList.remove('game-fun-neon');
  document.querySelectorAll('.game-fun-hud,.game-fun-reactor,.game-fun-cosmos').forEach((el) => el.remove());
  document.querySelectorAll('canvas').forEach((cv) => cv.classList.remove('game-fun-aura-gold', 'game-fun-aura-iron'));

  const egg = EGGS[labId];
  if (!egg) return;
  ensureChrome();

  const row = document.createElement('div');
  row.className = 'game-fun-egg-row';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'game-fun-egg-btn';
  btn.textContent = egg.label;
  btn.title = '惡趣味小彩蛋（可復原，不影響實驗）';
  row.append(btn);
  const head = document.querySelector('.workhead');
  if (head && head.parentNode) head.after(row);
  else (document.querySelector('#work') || document.body).prepend(row);

  let active = false;
  let clothStage = 0; // 0: original, 1: 黃金聖衣, 2: 鋼鐵戰甲
  let savedPixels = null;
  let savedImage = '';
  btn.addEventListener('click', () => {
    const stage = document.querySelector('.workgrid .panel') || document.querySelector('#stage') || document.querySelector('canvas');

    // Special multi-stage real armor-up for Lab 01 Character Studio
    if (egg.effect === 'cloth') {
      const labApi = window.__CAVEDU_LAB__;
      const st = labApi ? labApi.getState() : null;
      const cv = document.querySelector('#cv');
      const rect = cv ? cv.getBoundingClientRect() : null;
      const cx = rect ? (rect.left + rect.width * 0.72) : window.innerWidth * 0.5;
      const cy = rect ? (rect.top + rect.height * 0.5) : window.innerHeight * 0.45;

      clothStage = (clothStage + 1) % 3;
      document.querySelectorAll('.game-fun-hud,.game-fun-reactor,.game-fun-cosmos').forEach((el) => el.remove());
      if (cv) cv.classList.remove('game-fun-aura-gold', 'game-fun-aura-iron');

      if (clothStage === 1) {
        // Save original character before transforming
        if (st) {
          savedPixels = st.pixels.slice();
          savedImage = st.image || '';
          const side = st.pixels.length === 1024 ? 32 : 16;
          st.pixels = pixelTemplate(1, '#f7c948', side);
          st.image = '';
          window.dispatchEvent(new CustomEvent('cavedu:character-changed'));
        }
        playSound('cloth');
        btn.classList.add('active');
        btn.textContent = '🦾 切換鋼鐵戰甲';
        if (cv) cv.classList.add('game-fun-aura-gold');
        showToast('燃燒吧小宇宙！已著裝「黃金聖衣」（點一下切換鋼鐵戰甲）✨⚜️');
        const glow = document.createElement('div');
        glow.className = 'game-fun-cosmos';
        document.body.append(glow);
        setTimeout(() => glow.remove(), 1700);
        ['👑', '🛡️', '⚜️', '✨', '⭐', '🥾', '🧤', '🔥'].forEach((glyph, i) => {
          const el = document.createElement('span');
          el.className = 'game-fun-cloth-piece';
          el.textContent = glyph;
          const ang = (i / 8) * Math.PI * 2;
          el.style.left = (cx + Math.cos(ang) * 260) + 'px';
          el.style.top = (cy + Math.sin(ang) * 200) + 'px';
          document.body.append(el);
          requestAnimationFrame(() => {
            el.style.left = (cx - 16) + 'px';
            el.style.top = (cy - 16) + 'px';
            el.style.transform = 'scale(1.25) rotate(360deg)';
          });
          setTimeout(() => { el.style.opacity = '0'; }, 900);
          setTimeout(() => el.remove(), 1350);
        });
      } else if (clothStage === 2) {
        if (st) {
          const side = st.pixels.length === 1024 ? 32 : 16;
          st.pixels = pixelTemplate(2, '#dc2626', side);
          st.image = '';
          window.dispatchEvent(new CustomEvent('cavedu:character-changed'));
        }
        playSound('power');
        btn.classList.add('active');
        btn.textContent = '🔓 卸下戰甲還原';
        if (cv) cv.classList.add('game-fun-aura-iron');
        showToast('J.A.R.V.I.S.：鋼鐵戰甲着裝完畢！Arc Reactor 100%（再點還原）🦾');
        const hud = document.createElement('div');
        hud.className = 'game-fun-hud';
        hud.textContent = 'MARK SUIT // ARC REACTOR 100% // REPULSORS ONLINE';
        const reactor = document.createElement('div');
        reactor.className = 'game-fun-reactor';
        reactor.style.left = cx + 'px';
        reactor.style.top = cy + 'px';
        document.body.append(hud, reactor);
        setTimeout(() => reactor.remove(), 1500);
      } else {
        if (st && savedPixels) {
          st.pixels = savedPixels.slice();
          st.image = savedImage;
          savedPixels = null;
          savedImage = '';
          window.dispatchEvent(new CustomEvent('cavedu:character-changed'));
        }
        btn.classList.remove('active');
        btn.textContent = egg.label;
        showToast('已卸下戰甲，完整還原原本的角色！');
      }
      return;
    }

    playSound(egg.sound);

    if (egg.effect === 'boom' || egg.effect === 'fall' || egg.effect === 'shake' || egg.effect === 'jelly' || egg.effect === 'spin') {
      showToast(egg.quote);
      if (stage) {
        const cls = egg.effect === 'fall' ? 'game-fun-fall'
          : egg.effect === 'jelly' ? 'game-fun-jelly'
          : egg.effect === 'spin' ? 'game-fun-spin' : 'game-fun-shake';
        stage.classList.remove(cls);
        void stage.offsetWidth;
        stage.classList.add(cls);
        setTimeout(() => stage.classList.remove(cls), 2000);
      }
      if (egg.effect === 'boom') {
        const flash = document.createElement('div');
        flash.className = 'game-fun-flash';
        const bang = document.createElement('div');
        bang.className = 'game-fun-bang';
        bang.textContent = '💥';
        document.body.append(flash, bang);
        setTimeout(() => { flash.remove(); bang.remove(); }, 950);
        for (let i = 0; i < 10; i++) setTimeout(() => spawnParticle(['💥', '✨', '🦆', '⭐']), i * 70);
      }
      return;
    }

    active = !active;
    btn.classList.toggle('active', active);
    showToast(active ? egg.quote : '已恢復正常嚴肅科學家模式 🔬');

    if (egg.effect === 'neon') {
      document.body.classList.toggle('game-fun-neon', active);
    } else if (egg.effect === 'rain') {
      clearInterval(rainTimer);
      if (active) {
        const glyphs = egg.glyphs || ['🦆', '✨', '⭐'];
        for (let i = 0; i < 10; i++) setTimeout(() => spawnParticle(glyphs), i * 90);
        rainTimer = setInterval(() => spawnParticle(glyphs), 450);
        setTimeout(() => { clearInterval(rainTimer); if (active && btn.isConnected) btn.click(); }, 6000);
      }
    } else if (active && egg.effect === 'cloth') {
      const glow = document.createElement('div');
      glow.className = 'game-fun-cosmos';
      document.body.append(glow);
      setTimeout(() => glow.remove(), 1700);
      ['🪖', '🛡️', '⚜️', '✨', '👑', '🥾', '🧤', '⭐'].forEach((glyph, i) => {
        const el = document.createElement('span');
        el.className = 'game-fun-cloth-piece';
        el.textContent = glyph;
        const ang = i / 8 * Math.PI * 2;
        el.style.left = 50 + Math.cos(ang) * 44 + 'vw';
        el.style.top = 45 + Math.sin(ang) * 40 + 'vh';
        document.body.append(el);
        requestAnimationFrame(() => {
          el.style.left = 50 + Math.cos(ang) * 7 + 'vw';
          el.style.top = 45 + Math.sin(ang) * 8 + 'vh';
          el.style.transform = 'scale(1.35) rotate(360deg)';
        });
        setTimeout(() => { el.style.opacity = '0'; }, 1050);
        setTimeout(() => el.remove(), 1500);
      });
    } else if (active && egg.effect === 'ironman') {
      const hud = document.createElement('div');
      hud.className = 'game-fun-hud';
      hud.textContent = 'J.A.R.V.I.S. // ARC REACTOR 100% // TARGET LOCK';
      const reactor = document.createElement('div');
      reactor.className = 'game-fun-reactor';
      document.body.append(hud, reactor);
      setTimeout(() => reactor.remove(), 1600);
    } else if (!active && egg.effect === 'ironman') {
      document.querySelectorAll('.game-fun-hud,.game-fun-reactor').forEach((el) => el.remove());
    }
  });
}
