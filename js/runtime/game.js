/**
 * Shared Fixed-Timestep Game Runtime (P0)
 * Integrates:
 *  - Lab 01 character pixels / imported portrait
 *  - Lab 03 custom keyframe animation angles (interpolated)
 *  - Lab 04 weapon/shield visuals & combat stats
 *  - Lab 05 dual-world 20x12 tilemaps
 *  - Lab 06 fixed-timestep physics (1/60s accumulator), projectile terrain collision, optional hitbox debug
 *  - Lab 07 shared NPC quest contract (state.npc)
 *  - Lab 08 real VFX particle emitter on game events
 *  - Lab 09 real Web Audio synthesized SFX on game events
 */
import { createAudioPlayer } from '../core/audio-synth.js?v=20261229-u5';
import { interpol, pose } from '../core/geometry.js?v=20261229-u5';

export function runGame(c, project, notify = () => {}, options = {}) {
  const g = c.getContext('2d');
  const W = 20;
  const H = 12;
  const T = 32;
  const oy = 8;
  const FIXED_DT = 1 / 60;
  const keys = {};
  const maps = project.maps.map((m) => m.slice());
  const img = new Image();
  if (project.image) img.src = project.image;

  const audio = createAudioPlayer();
  const sfxEnabled = options.sfx !== false;
  let showHitbox = Boolean(options.showHitbox);

  let side = 0;
  const p = { x: 34, y: 290, w: 22, h: 29, vx: 0, vy: 0, ground: false, dir: 1 };
  let wasGround = true;
  let sx = 1;
  let sy = 1;
  const scarf = Array.from({ length: 6 }, () => ({ x: 45, y: 300 }));
  let coins = 0;
  let hp = 100;
  let enemy = 50;
  let hit = 0;
  let shots = [];
  let particles = [];
  let t = 0;
  let elapsed = 0;
  let acc = 0;
  let frame = 0;
  let last = performance.now();
  let running = true;
  let won = false;
  let portalLock = 0;
  let attLock = 0;
  let visits = 0;

  const stats = {
    sword: { power: 20, speed: 260, life: 0.18, color: '#b9e8ff' },
    staff: { power: 12, speed: 380, life: 0.65, color: '#7fe9ff' },
    axe: { power: 32, speed: 210, life: 0.22, color: '#f6d58e' },
    none: { power: 5, speed: 220, life: 0.14, color: '#dce4ef' }
  };

  const spawn = () => {
    p.x = 34;
    p.y = 250;
    p.vy = 0;
    p.vx = 0;
  };

  const playSfx = (kind) => {
    if (!sfxEnabled) return;
    const baseCfg = project.audio || { wave: 'square', freq: 440, duration: 0.2 };
    const wave = baseCfg.wave || 'square';
    const baseFreq = Number(baseCfg.freq) || 440;
    const baseDur = Math.min(0.35, Math.max(0.06, Number(baseCfg.duration) || 0.16));
    let freq = baseFreq;
    let dur = baseDur;
    if (kind === 'coin') { freq = baseFreq * 1.5; dur = Math.min(0.22, baseDur); }
    else if (kind === 'jump') { freq = Math.max(120, baseFreq * 0.72); dur = Math.min(0.18, baseDur); }
    else if (kind === 'hit') { freq = Math.max(100, baseFreq * 0.55); dur = 0.12; }
    else if (kind === 'portal') { freq = baseFreq * 1.25; dur = 0.26; }
    else if (kind === 'win') { freq = baseFreq * 1.8; dur = 0.35; }
    audio.play(wave, freq, dur, 0.35).catch(() => {});
  };

  const emitVfx = (x, y, overrideColor, countScale = 1) => {
    const vfx = project.vfx || { count: 40, spread: 3, color: '#ffb65c', gravity: 55 };
    const n = Math.max(4, Math.round((vfx.count || 30) * countScale * 0.35));
    const spread = (vfx.spread || 3) * 45;
    const color = overrideColor || vfx.color || '#ffb65c';
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random()) * spread;
      particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.25 + Math.random() * 0.55,
        maxLife: 0.8,
        r: 2 + Math.random() * 3.5,
        color
      });
    }
    if (particles.length > 350) particles = particles.slice(-350);
  };

  function down(e) {
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (['arrowleft', 'arrowright', 'arrowup', ' ', 'a', 'd', 'w', 'e', 'f'].includes(k)) {
      keys[k] = true;
      e.preventDefault();
    }
  }
  function up(e) { keys[e.key.toLowerCase()] = false; }
  function blur() { Object.keys(keys).forEach((k) => { keys[k] = false; }); }
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', blur);

  const key = (...list) => list.some((x) => keys[x]);
  const coll = (x, y) => x < 0 || x >= W || y >= H || (y >= 0 && maps[side][y * W + x] === 1);

  function collide() {
    const l = Math.floor(p.x / T);
    const r = Math.floor((p.x + p.w - 0.01) / T);
    const a = Math.floor((p.y - oy) / T);
    const b = Math.floor((p.y + p.h - oy - 0.01) / T);
    for (let y = a; y <= b; y++) {
      for (let x = l; x <= r; x++) {
        if (coll(x, y)) return true;
      }
    }
    return false;
  }

  function move(axis, d) {
    const steps = Math.ceil(Math.abs(d) / 3) || 1;
    const v = d / steps;
    for (let i = 0; i < steps; i++) {
      p[axis] += v;
      if (collide()) {
        p[axis] -= v;
        if (axis === 'y') {
          if (v > 0) p.ground = true;
          p.vy = 0;
        } else {
          p.vx = 0;
        }
        break;
      }
    }
  }

  function interact() {
    if (portalLock > 0) return;
    const cx = Math.floor((p.x + p.w / 2) / T);
    const cy = Math.floor((p.y + p.h / 2 - oy) / T);
    for (let j = -1; j <= 1; j++) {
      for (let i = -1; i <= 1; i++) {
        const x = cx + i;
        const y = cy + j;
        if (x >= 0 && x < W && y >= 0 && y < H && maps[side][y * W + x] === 3) {
          side = 1 - side;
          visits++;
          if (project.npc) project.npc.visits = Math.max(project.npc.visits || 0, visits);
          portalLock = 0.8;
          spawn();
          emitVfx(p.x + p.w / 2, p.y + p.h / 2, '#ad95ff', 1.4);
          playSfx('portal');
          notify('已穿越至' + (side ? '闇' : '光') + '之世界');
          if (options.onStateChange) options.onStateChange();
          return;
        }
      }
    }
    if (p.x < 85 && coins >= 2 && visits > 0 && enemy <= 0) {
      won = true;
      if (project.npc) {
        project.npc.asked = true;
        project.npc.done = true;
      }
      emitVfx(p.x + p.w / 2, p.y + 8, '#74e6bd', 2);
      playSfx('win');
      notify(`任務完成！耗時 ${elapsed.toFixed(1)} 秒，已收集星晶、穿越世界並擊敗守衛。`);
      if (options.onStateChange) options.onStateChange();
    } else if (p.x < 85) {
      if (project.npc) project.npc.asked = true;
      notify('守衛：' + project.quest + `（目前：星晶 ${coins}/2 · 穿越 ${visits} · 敵人 HP ${enemy}）`);
      if (options.onStateChange) options.onStateChange();
    } else {
      notify('靠近傳送門或起點守衛，再按 E。');
    }
  }

  function attack() {
    if (attLock > 0 || won) return;
    const w = stats[project.equipment] || stats.none;
    attLock = 0.32;
    hit = 0.18;
    shots.push({
      x: p.x + p.w / 2 + p.dir * 8,
      y: p.y + 13,
      v: p.dir * w.speed,
      life: w.life,
      color: w.color
    });
    playSfx('attack');
  }

  function fixedUpdate(dt) {
    t += dt;
    if (!won) elapsed += dt;
    portalLock = Math.max(0, portalLock - dt);
    attLock = Math.max(0, attLock - dt);
    hit = Math.max(0, hit - dt);

    const vfxGrav = project.vfx ? (project.vfx.gravity ?? 55) : 55;
    particles.forEach((pt) => {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += vfxGrav * dt;
    });
    particles = particles.filter((pt) => pt.life > 0);

    if (won) return;

    const d = (key('arrowright', 'd') ? 1 : 0) - (key('arrowleft', 'a') ? 1 : 0);
    p.vx = d * project.speed;
    if (d) p.dir = d;
    if (key('arrowup', 'w', ' ') && p.ground) {
      p.vy = -project.jump;
      p.ground = false;
      sx = 0.80;
      sy = 1.24;
      playSfx('jump');
    }
    p.vy = Math.min(650, p.vy + project.gravity * dt);
    move('x', p.vx * dt);
    p.ground = false;
    move('y', p.vy * dt);
    if (!wasGround && p.ground) {
      sx = 1.26;
      sy = 0.78;
    }
    wasGround = p.ground;
    sx += (1 - sx) * Math.min(1, dt * 14);
    sy += (1 - sy) * Math.min(1, dt * 14);
    // Flowing cape/scarf trail physics
    const anchorX = p.x + p.w / 2 - p.dir * 6;
    const anchorY = p.y + 12;
    scarf[0].x = anchorX;
    scarf[0].y = anchorY;
    for (let i = 1; i < scarf.length; i++) {
      const prev = scarf[i - 1];
      const windX = -p.dir * 3.8 + Math.sin(t * 9 + i * 0.9) * 1.4;
      const windY = 1.4 + Math.cos(t * 7 + i * 0.7) * 0.9 - p.vy * 0.004;
      scarf[i].x += (prev.x + windX - scarf[i].x) * Math.min(1, dt * 22);
      scarf[i].y += (prev.y + windY - scarf[i].y) * Math.min(1, dt * 22);
    }

    if (key('e')) { keys.e = false; interact(); }
    if (key('f')) attack();

    const cx = Math.floor((p.x + p.w / 2) / T);
    const cy = Math.floor((p.y + p.h / 2 - oy) / T);
    const idx = cy * W + cx;
    if (cx >= 0 && cx < W && cy >= 0 && cy < H) {
      if (maps[side][idx] === 2) {
        maps[side][idx] = 0;
        coins++;
        emitVfx(cx * T + 16, cy * T + oy + 16, null, 1.0);
        playSfx('coin');
        notify('星晶 +1（' + coins + '）');
      }
      if (maps[side][idx] === 4) {
        hp -= dt * (project.shield ? 20 : 40);
        if (hp <= 0) {
          hp = 100;
          spawn();
          notify('生命歸零，回到起點。');
        }
      }
    }

    const w = stats[project.equipment] || stats.none;
    shots.forEach((s) => {
      s.x += s.v * dt;
      s.life -= dt;
      const sx = Math.floor(s.x / T);
      const sy = Math.floor((s.y - oy) / T);
      if (coll(sx, sy)) {
        s.life = 0;
        emitVfx(s.x, s.y, s.color, 0.3);
        return;
      }
      if (side && enemy > 0 && Math.abs(s.x - 476) < 25 && Math.abs(s.y - 309) < 32) {
        enemy = Math.max(0, enemy - w.power);
        s.life = 0;
        emitVfx(476, 305, null, 1.1);
        playSfx('hit');
        notify('敵人 HP ' + enemy);
      }
    });
    shots = shots.filter((s) => s.life > 0);

    if (side && enemy > 0 && Math.abs(p.x - 462) < 24 && Math.abs(p.y - 290) < 34) {
      hp -= dt * (project.shield ? 15 : 32);
      if (hp <= 0) {
        hp = 100;
        spawn();
        notify('被闇世界守衛擊倒，回到起點。');
      }
    }
    if (p.y > 400) spawn();
  }

  function draw() {
    g.fillStyle = side ? '#241c3c' : '#102b3b';
    g.fillRect(0, 0, 640, 400);
    g.fillStyle = side ? '#372a55' : '#1a4350';
    for (let i = 0; i < 12; i++) {
      const x = i * 64;
      const y = 155 + ((i * 31) % 90);
      g.beginPath();
      g.moveTo(x, 320);
      g.lineTo(x + 30, y);
      g.lineTo(x + 70, 320);
      g.fill();
    }

    maps[side].forEach((v, i) => {
      const x = (i % W) * T;
      const y = Math.floor(i / W) * T + oy;
      if (v === 1) {
        g.fillStyle = side ? '#54456f' : '#426c61';
        g.fillRect(x, y, T, T);
        g.fillStyle = side ? '#9b84bf' : '#83b8a0';
        g.fillRect(x, y, T, 4);
        g.strokeStyle = '#283b4e';
        g.lineWidth = 0.6;
        g.strokeRect(x, y, T, T);
      } else if (v === 2) {
        const pulse = Math.sin(t * 4 + i) * 2;
        g.fillStyle = '#ffe08a';
        g.beginPath();
        g.moveTo(x + 16, y + 4 + pulse);
        g.lineTo(x + 26, y + 16 + pulse);
        g.lineTo(x + 16, y + 28 + pulse);
        g.lineTo(x + 6, y + 16 + pulse);
        g.closePath();
        g.fill();
      } else if (v === 3) {
        g.strokeStyle = '#b59aff';
        g.lineWidth = 5;
        g.strokeRect(x + 4, y + 3, 24, 29);
        g.fillStyle = '#9f78ff55';
        g.fillRect(x + 7, y + 6, 18, 24);
      } else if (v === 4) {
        g.fillStyle = '#ef7c89';
        for (let k = 0; k < 3; k++) {
          g.beginPath();
          g.moveTo(x + k * 10, y + 32);
          g.lineTo(x + k * 10 + 5, y + 8);
          g.lineTo(x + k * 10 + 10, y + 32);
          g.fill();
        }
      }
    });

    // Guard NPC (hooded cloak + glowing staff)
    g.fillStyle = 'rgba(0,0,0,0.32)';
    g.beginPath(); g.ellipse(16, 327, 13, 4, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#92400e';
    g.beginPath(); g.moveTo(4, 327); g.lineTo(10, 294); g.lineTo(22, 294); g.lineTo(27, 327); g.closePath(); g.fill();
    g.fillStyle = '#f5c542';
    g.beginPath(); g.roundRect(7, 289, 17, 15, 6); g.fill();
    g.fillStyle = '#0f1b28';
    g.fillRect(10, 294, 12, 6);
    g.fillStyle = '#7dd3fc';
    g.fillRect(12, 296, 3, 2); g.fillRect(17, 296, 3, 2);
    g.strokeStyle = '#cbd5e1'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(28, 327); g.lineTo(28, 288); g.stroke();
    g.fillStyle = '#fde047';
    g.beginPath(); g.arc(28, 285, 4 + Math.sin(t * 5) * 0.7, 0, Math.PI * 2); g.fill();

    // Dark world enemy (horned shadow fiend with glowing eyes + aura)
    if (side && enemy > 0) {
      const hover = Math.sin(t * 4) * 3;
      g.fillStyle = 'rgba(0,0,0,0.36)';
      g.beginPath(); g.ellipse(476, 327, 18, 4.5, 0, 0, Math.PI * 2); g.fill();
      g.save();
      g.translate(476, 308 + hover);
      const aura = g.createRadialGradient(0, 0, 4, 0, 0, 28);
      aura.addColorStop(0, 'rgba(232, 74, 128, 0.35)');
      aura.addColorStop(1, 'rgba(232, 74, 128, 0)');
      g.fillStyle = aura;
      g.beginPath(); g.arc(0, 0, 28, 0, Math.PI * 2); g.fill();
      // Horns
      g.fillStyle = '#4c1d45';
      g.beginPath(); g.moveTo(-12, -14); g.lineTo(-19, -27); g.lineTo(-5, -18); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(12, -14); g.lineTo(19, -27); g.lineTo(5, -18); g.closePath(); g.fill();
      // Jagged shadow body
      g.fillStyle = '#881337';
      g.beginPath(); g.roundRect(-15, -18, 30, 34, 9); g.fill();
      g.fillStyle = '#d74c7c';
      g.beginPath(); g.roundRect(-12, -15, 24, 26, 7); g.fill();
      // Glowing eyes
      g.fillStyle = '#fff1f2';
      g.shadowColor = '#fb7185'; g.shadowBlur = 8;
      g.fillRect(-8, -7, 5, 4); g.fillRect(3, -7, 5, 4);
      g.shadowBlur = 0;
      g.restore();
      g.fillStyle = '#212a39';
      g.fillRect(458, 274 + hover * 0.4, 36, 5);
      g.fillStyle = '#fb7185';
      g.fillRect(458, 274 + hover * 0.4, (36 * enemy) / 50, 5);
      if (showHitbox) {
        g.strokeStyle = '#ff6d91';
        g.lineWidth = 1.5;
        g.strokeRect(462, 290, 29, 38);
      }
    }

    // Player animation driven by Lab 03 frames + armor aura + scarf + squash-stretch
    const moving = p.ground && Math.abs(p.vx) > 0;
    const isGoldSuit = (project.pixels || []).includes('#f7c948');
    const isIronSuit = (project.pixels || []).includes('#dc2626') && (project.pixels || []).includes('#eab308');
    const animPose = project.frames && project.frames.length
      ? interpol(project.frames, moving ? (t * 2.2) % 1 : 0)
      : [0, 0, 0, 0, 0];
    const tiltRad = moving ? animPose[0] * 0.004 : 0;
    const breathe = moving ? 0 : Math.sin(t * 3.5) * 0.025;
    const bob = moving ? Math.sin(t * 18) * 1.8 + (animPose[3] || 0) * 0.03 : 0;

    // Ground contact shadow (shrinks with jump height)
    const groundDist = Math.max(0, 298 - p.y);
    const shScale = Math.max(0.45, 1 - groundDist / 160);
    g.fillStyle = `rgba(0,0,0,${(0.36 * shScale).toFixed(2)})`;
    g.beginPath();
    g.ellipse(p.x + p.w / 2, p.y + p.h + 1, 16 * shScale, 4.2 * shScale, 0, 0, Math.PI * 2);
    g.fill();

    // Flowing scarf / cape ribbon behind hero
    const scarfColor = isGoldSuit ? '#dc2626' : (isIronSuit ? '#eab308' : '#64d8d1');
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = scarfColor;
    for (let i = 1; i < scarf.length; i++) {
      g.globalAlpha = 1 - i * 0.12;
      g.lineWidth = Math.max(2, 8 - i * 1.1);
      g.beginPath();
      g.moveTo(scarf[i - 1].x, scarf[i - 1].y);
      g.lineTo(scarf[i].x, scarf[i].y);
      g.stroke();
    }
    g.restore();

    g.save();
    g.translate(p.x + p.w / 2, p.y + p.h + bob);
    g.scale(p.dir * sx, sy + breathe);
    g.translate(0, -p.h / 2);
    g.rotate(tiltRad);

    // Subtle cosmos / arc aura for Gold Cloth & Iron Suit
    if (isGoldSuit || isIronSuit) {
      const auraColor = isGoldSuit ? 'rgba(250, 204, 21, 0.32)' : 'rgba(56, 189, 248, 0.30)';
      const ag = g.createRadialGradient(0, 0, 4, 0, 0, 30);
      ag.addColorStop(0, auraColor);
      ag.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = ag;
      g.beginPath();
      g.arc(0, 0, 30 + Math.sin(t * 7) * 2, 0, Math.PI * 2);
      g.fill();
    }

    if (project.image && img.complete && img.naturalWidth) {
      g.drawImage(img, -22, -26, 44, 44);
    } else if (project.renderStyle === 'rig') {
      // Articulated FK armor rig driven directly by Lab 02/03 joints & keyframes!
      let rigPose;
      if (hit > 0) {
        rigPose = [12, -72, -32, 16, -16];
      } else if (!p.ground) {
        rigPose = [-6, -54, -18, -26, 22];
      } else if (moving) {
        rigPose = animPose;
      } else {
        const idleBase = (project.rig && project.rig.length === 5) ? project.rig : [0, -20, 15, 0, 0];
        rigPose = [idleBase[0], idleBase[1] + Math.sin(t * 3) * 4, idleBase[2], idleBase[3], idleBase[4]];
      }
      pose(g, rigPose, project, false, 0, -3, 0.22, false);
    } else {
      const pSide = project.pixels && project.pixels.length === 1024 ? 32 : 16;
      const k = 42.4 / pSide;
      project.pixels.forEach((v, i) => {
        if (v) {
          g.fillStyle = v;
          g.fillRect(-21.2 + (i % pSide) * k, -26 + Math.floor(i / pSide) * k, k + 0.12, k + 0.12);
        }
      });
    }

    // Draw equipped weapon (Lab 04)
    const swing = hit > 0 ? -0.9 : (moving ? (animPose[1] || 0) * 0.006 : -0.15);
    g.save();
    g.translate(10, 4);
    g.rotate(swing);
    if (project.equipment === 'sword') {
      g.strokeStyle = '#f6d58e';
      g.lineWidth = 3;
      g.beginPath(); g.moveTo(-4, 0); g.lineTo(4, 0); g.stroke();
      g.fillStyle = '#b9e8ff';
      g.fillRect(-2, -20, 4, 19);
    } else if (project.equipment === 'staff') {
      g.strokeStyle = '#af8d65';
      g.lineWidth = 3;
      g.beginPath(); g.moveTo(0, 5); g.lineTo(0, -21); g.stroke();
      g.fillStyle = '#7fe9ff';
      g.beginPath(); g.arc(0, -22, 4.5, 0, Math.PI * 2); g.fill();
    } else if (project.equipment === 'axe') {
      g.strokeStyle = '#b68d66';
      g.lineWidth = 3;
      g.beginPath(); g.moveTo(0, 4); g.lineTo(0, -18); g.stroke();
      g.fillStyle = '#bdcddd';
      g.fillRect(-2, -20, 11, 10);
    }
    g.restore();

    if (hit > 0) {
      g.strokeStyle = '#f6d58e';
      g.lineWidth = 4;
      g.beginPath();
      g.arc(8, 0, 25, -1.1, 1.1);
      g.stroke();
    }
    if (project.shield) {
      g.strokeStyle = '#77d7f7';
      g.lineWidth = 2;
      g.strokeRect(-17, -1, 8, 15);
    }
    g.restore();

    if (showHitbox) {
      g.strokeStyle = '#74e6bd';
      g.lineWidth = 1.5;
      g.strokeRect(p.x, p.y, p.w, p.h);
    }

    // Projectiles
    shots.forEach((s) => {
      g.fillStyle = s.color || '#f8d285';
      g.fillRect(s.x - 4, s.y - 3, 8, 6);
      if (showHitbox) {
        g.strokeStyle = '#ffc478';
        g.lineWidth = 1;
        g.strokeRect(s.x - 4, s.y - 3, 8, 6);
      }
    });

    // Lab 08 VFX Particles
    for (const pt of particles) {
      g.globalAlpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
      g.fillStyle = pt.color;
      g.beginPath();
      g.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;

    // HUD
    g.fillStyle = '#0a1423df';
    g.fillRect(0, 0, 640, 34);
    g.font = 'bold 13px system-ui';
    g.fillStyle = '#eef5ff';
    const atk = (stats[project.equipment] || stats.none).power;
    g.fillText(
      `${side ? '闇' : '光'}之世界  ·  HP ${Math.ceil(hp)}  ·  星晶 ${coins}  ·  ATK ${atk}  ·  ${elapsed.toFixed(1)}s`,
      12, 22
    );

    if (won) {
      g.fillStyle = '#0a1423dd';
      g.fillRect(0, 140, 640, 110);
      g.fillStyle = '#74e6bd';
      g.font = 'bold 28px system-ui';
      g.textAlign = 'center';
      g.fillText('任務完成！', 320, 192);
      g.font = '14px system-ui';
      g.fillStyle = '#eef5ff';
      g.fillText(`總耗時 ${elapsed.toFixed(1)} 秒 · 星晶 ${coins} · 穿越 ${visits} 次`, 320, 222);
      g.textAlign = 'start';
    }
  }

  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    acc += dt;
    while (acc >= FIXED_DT) {
      fixedUpdate(FIXED_DT);
      acc -= FIXED_DT;
    }
    draw();
    frame = requestAnimationFrame(loop);
  }

  frame = requestAnimationFrame(loop);

  return {
    press: (k, v) => { keys[k] = v; },
    reset: () => {
      side = 0; coins = 0; hp = 100; enemy = 50; won = false;
      visits = 0; elapsed = 0; acc = 0; shots = []; particles = [];
      maps.forEach((m, i) => m.splice(0, m.length, ...project.maps[i]));
      spawn();
      notify('已重新開始，計時歸零。');
    },
    setShowHitbox: (v) => { showHitbox = Boolean(v); },
    interact,
    attack,
    stop: () => {
      running = false;
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
      audio.close();
    },
    getStats: () => ({
      side, coins, hp, enemy, won, x: p.x, y: p.y, visits, elapsed,
      particles: particles.length
    })
  };
}
