import { W, H, TILE_SIZE, MAP_OFFSET_Y, tileColors, weapons } from './config.js?v=20261229-u5';
import { clamp } from './utils.js?v=20261229-u5';

export function resizePixels(pixels, targetSide = 32) {
  const srcSide = pixels && pixels.length === 1024 ? 32 : 16;
  if (srcSide === targetSide) return pixels.slice();
  const out = Array(targetSide * targetSide).fill('');
  for (let y = 0; y < targetSide; y++) {
    const sy = Math.min(srcSide - 1, Math.floor((y * srcSide) / targetSide));
    for (let x = 0; x < targetSide; x++) {
      const sx = Math.min(srcSide - 1, Math.floor((x * srcSide) / targetSide));
      out[y * targetSide + x] = pixels[sy * srcSide + sx] || '';
    }
  }
  return out;
}

/**
 * Clean 32x32 pixel-art canvas helper with automatic crisp 1px dark outline pass.
 */
function makePixelCanvas32() {
  const p = Array(1024).fill('');
  const set = (x, y, c) => {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix >= 0 && ix < 32 && iy >= 0 && iy < 32) p[iy * 32 + ix] = c;
  };
  const rect = (x, y, w, h, c) => {
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) set(i, j, c);
    }
  };
  const sym = (x, y, w, h, c) => {
    rect(x, y, w, h, c);
    rect(32 - x - w, y, w, h, c);
  };
  const outline = (outlineColor) => {
    const copy = p.slice();
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        if (copy[y * 32 + x]) continue;
        const hit =
          (x > 0 && copy[y * 32 + x - 1]) ||
          (x < 31 && copy[y * 32 + x + 1]) ||
          (y > 0 && copy[(y - 1) * 32 + x]) ||
          (y < 31 && copy[(y + 1) * 32 + x]);
        if (hit) p[y * 32 + x] = outlineColor;
      }
    }
  };
  return { p, set, rect, sym, outline };
}

function hero32GoldCloth() {
  const { p, set, rect, sym, outline } = makePixelCanvas32();
  const S = '#8c5310'; // deep gold shadow
  const G = '#d9961d'; // rich mid gold
  const B = '#f7c948'; // bright radiant gold
  const H = '#fff5b8'; // specular glint
  const R = '#991b1b'; // crimson cape shadow
  const C = '#dc2626'; // crimson cape mid
  const CR = '#f87171'; // cape edge glint
  const F = '#f4cca8'; // face skin
  const FS = '#d9a47c'; // face shade
  const E = '#5ff5ff'; // cosmos eye glow
  const W = '#ffffff'; // sparkle
  const HAIR = '#271a38'; // deep indigo saint hair

  // Flowing crimson cape behind shoulders and torso
  rect(4, 13, 24, 12, R);
  sym(3, 15, 2, 10, R);
  sym(5, 13, 3, 11, C);
  sym(6, 14, 1, 9, CR);
  rect(7, 22, 18, 4, R);

  // Legs / Golden greaves (sabatons)
  sym(10, 22, 4, 8, G);
  sym(10, 22, 2, 7, B);
  sym(13, 22, 1, 7, S);
  sym(10, 25, 4, 1, H); // knee crest
  sym(9, 28, 5, 2, B);  // armored foot
  sym(9, 28, 2, 1, H);
  sym(9, 30, 5, 1, S);

  // Tassets / armored waist skirt
  rect(9, 19, 14, 3, G);
  rect(10, 19, 12, 2, B);
  rect(14, 19, 4, 3, H);
  rect(15, 20, 2, 1, E); // waist gem
  sym(9, 20, 2, 3, S);
  sym(10, 20, 1, 2, B);

  // Arms / Golden gauntlets
  sym(4, 15, 4, 6, G);
  sym(4, 15, 2, 5, B);
  sym(4, 19, 4, 2, B); // gauntlet cuff
  sym(5, 19, 1, 1, H);
  sym(4, 21, 3, 2, F); // hands

  // Sculpted torso cuirass
  rect(9, 12, 14, 7, G);
  rect(10, 12, 12, 6, B);
  rect(12, 13, 8, 5, G);
  rect(13, 13, 6, 4, B);
  // Specular collarbone trim
  rect(10, 12, 12, 1, H);
  // Radiant diamond cosmos core
  rect(15, 14, 2, 3, E);
  rect(14, 15, 4, 1, E);
  set(15, 15, W);
  // Lower abs gold bevel
  rect(13, 17, 6, 2, S);
  rect(14, 17, 4, 1, B);

  // Soaring winged golden shoulder pauldrons
  sym(5, 11, 5, 4, B);
  sym(5, 11, 4, 1, H);
  sym(3, 9, 4, 3, B);
  sym(2, 8, 3, 2, H);
  sym(4, 13, 4, 2, S);
  sym(6, 12, 3, 1, G);

  // Hair & warm sculpted face
  rect(10, 4, 12, 7, HAIR);
  rect(11, 6, 10, 6, F);
  rect(11, 10, 10, 2, FS);
  // Side hair locks peeking under tiara
  sym(10, 7, 1, 5, HAIR);
  sym(11, 10, 1, 2, HAIR);
  // Fierce glowing cosmos eyes
  sym(12, 8, 3, 2, '#181028');
  sym(13, 8, 2, 2, E);
  sym(13, 8, 1, 1, W);
  // Determined mouth line
  rect(14, 11, 4, 1, '#a96b4e');

  // Iconic winged Gold Cloth tiara / crown
  rect(10, 4, 12, 2, B);
  rect(11, 4, 10, 1, H);
  // Center jewel crest
  rect(15, 1, 2, 5, B);
  rect(15, 1, 2, 2, H);
  set(15, 5, E);
  set(16, 5, E);
  // Twin soaring crown wings
  sym(8, 3, 3, 2, B);
  sym(6, 2, 3, 2, H);
  sym(5, 1, 2, 2, W);
  sym(7, 4, 2, 1, G);

  outline('#3b2108');
  return p;
}

function hero32IronSuit() {
  const { p, set, rect, sym, outline } = makePixelCanvas32();
  const D = '#7f1d1d'; // crimson shadow
  const R = '#dc2626'; // crimson primary
  const L = '#ff5f56'; // crimson highlight
  const GS = '#b47412'; // gold shadow
  const G = '#eab308'; // gold mid
  const H = '#fef08a'; // gold glint
  const A = '#0284c7'; // arc outer ring
  const C = '#7dd3fc'; // arc inner glow
  const W = '#ffffff'; // reactor core

  // Legs (gold thighs + crimson shin armor + repulsor boots)
  sym(10, 22, 4, 4, G);
  sym(10, 22, 2, 3, H);
  sym(13, 22, 1, 4, GS);
  sym(10, 26, 4, 3, R);
  sym(10, 26, 2, 2, L);
  sym(9, 29, 5, 2, R);
  sym(9, 29, 2, 1, L);
  sym(10, 30, 3, 1, C); // boot thruster glow

  // Waist / hip plates
  rect(9, 19, 14, 3, D);
  rect(10, 19, 12, 2, R);
  sym(9, 19, 3, 2, G);
  rect(14, 20, 4, 2, G);
  rect(15, 20, 2, 1, H);

  // Arms (gold bicep + crimson forearm + glowing repulsor palm)
  sym(4, 14, 4, 4, G);
  sym(4, 14, 2, 3, H);
  sym(4, 18, 4, 3, R);
  sym(4, 18, 2, 2, L);
  sym(4, 21, 4, 2, D);
  sym(5, 21, 2, 1, C); // repulsor glow
  set(5, 21, W);

  // Sculpted crimson & gold torso armor
  rect(9, 12, 14, 7, D);
  rect(10, 12, 12, 6, R);
  rect(10, 12, 4, 5, L);
  rect(12, 12, 8, 1, H); // gold collar trim
  sym(9, 13, 2, 4, G);   // gold ribs

  // Iconic circular Arc Reactor (crisp 6x6 glow)
  rect(13, 13, 6, 5, A);
  rect(14, 13, 4, 5, C);
  rect(13, 14, 6, 3, C);
  rect(14, 14, 4, 3, W);

  // Rounded crimson/gold shoulder pauldrons
  sym(5, 11, 5, 4, R);
  sym(5, 11, 4, 1, L);
  sym(6, 12, 3, 2, G);
  sym(6, 12, 2, 1, H);

  // Iconic rounded crimson helmet with gold faceplate
  rect(10, 3, 12, 9, D);
  rect(11, 2, 10, 9, R);
  rect(11, 2, 5, 3, L); // glossy top highlight
  rect(13, 2, 6, 1, H); // gold crown seam

  // Sculpted gold faceplate mask
  rect(11, 5, 10, 6, G);
  rect(12, 5, 8, 2, H);
  rect(13, 10, 6, 2, GS); // chin plate
  rect(14, 9, 4, 1, D);   // mouth slit

  // Glowing fierce cyan eyes
  sym(12, 7, 3, 1, A);
  sym(12, 7, 2, 1, C);
  set(13, 7, W);
  set(18, 7, W);

  outline('#260a0e');
  return p;
}

function hero32StarMech(col = '#64d8d1') {
  const { p, set, rect, sym, outline } = makePixelCanvas32();
  const main = /^#[0-9a-f]{6}$/i.test(col) ? col : '#64d8d1';
  const D = '#1c3147'; // deep slate shadow
  const M = '#31506b'; // metallic slate
  const T = main;      // primary teal armor
  const H = '#ccfff8'; // specular glint
  const V = '#081421'; // visor recess
  const E = '#5ff5ff'; // cyan glow
  const A = '#ffc478'; // amber trim
  const W = '#ffffff';

  // Thruster legs & jet boots
  sym(10, 22, 4, 6, M);
  sym(10, 22, 2, 5, T);
  sym(13, 22, 1, 5, D);
  sym(10, 25, 4, 1, A); // knee joint accent
  sym(9, 28, 5, 2, T);
  sym(9, 28, 2, 1, H);
  sym(10, 30, 3, 1, E); // jet sole glow

  // Waist belt & hip armor
  rect(9, 19, 14, 3, D);
  rect(10, 19, 12, 2, A);
  rect(14, 19, 4, 2, H);
  set(15, 20, E);
  set(16, 20, E);

  // Arms & energy gauntlets
  sym(4, 15, 4, 5, M);
  sym(4, 15, 2, 4, T);
  sym(4, 20, 4, 2, T);
  sym(5, 20, 2, 1, H);
  sym(5, 22, 2, 1, E);

  // Beveled chest armor + diamond energy core
  rect(9, 12, 14, 7, D);
  rect(10, 12, 12, 6, T);
  rect(11, 13, 10, 4, M);
  rect(10, 12, 12, 1, H);
  rect(15, 13, 2, 4, E);
  rect(14, 14, 4, 2, E);
  set(15, 14, W);
  rect(12, 17, 8, 2, D);

  // Angular mech shoulder pauldrons
  sym(5, 11, 5, 4, T);
  sym(5, 11, 4, 1, H);
  sym(6, 13, 3, 2, D);
  sym(4, 12, 1, 2, A);

  // Antenna crest
  rect(15, 0, 2, 4, T);
  set(15, 0, W);
  set(16, 0, E);
  sym(12, 2, 3, 2, A);

  // Angular visor helmet
  rect(10, 4, 12, 8, D);
  rect(11, 3, 10, 8, T);
  rect(11, 3, 6, 2, H);
  // Wide glowing visor with specular sweep
  rect(11, 6, 10, 4, V);
  rect(12, 7, 8, 2, E);
  rect(13, 7, 3, 1, W);
  rect(17, 7, 2, 1, W);
  rect(12, 6, 5, 1, '#a8f8ff');

  outline('#0d1926');
  return p;
}

/**
 * 3 iconic pixel protagonists (default 32x32 high-detail, with 16x16 compat):
 *  0 = 星界機甲 (Star Mech)
 *  1 = 黃金聖衣 (Gold Cloth)
 *  2 = 鋼鐵戰甲 (Mark Suit)
 */
export function pixelTemplate(kind = 0, col = '#64d8d1', side = 32) {
  let hi;
  if (kind === 1) hi = hero32GoldCloth();
  else if (kind === 2) hi = hero32IronSuit();
  else hi = hero32StarMech(col);
  return side === 16 ? resizePixels(hi, 16) : hi;
}

export function mapGen(seed, side = 0) {
  let x = (seed >>> 0) || 1;
  const rand = () => (((x = (Math.imul(x, 1664525) + 1013904223) >>> 0)) / 4294967296);
  const m = Array(W * H).fill(0);
  for (let j = 10; j < H; j++) {
    for (let i = 0; i < W; i++) m[j * W + i] = 1;
  }
  // Staircase-constrained platforms: max 1 tile rise per step across 2-tile gap
  // so every generated crystal & portal is effortlessly reachable in real jump kinematics.
  let prevBlockY = 9;
  for (let i = 3; i <= 15; i += 4) {
    const minY = Math.max(6, prevBlockY - 1);
    const maxY = Math.min(8, prevBlockY + 1);
    const y = minY + Math.floor(rand() * (maxY - minY + 1));
    for (let k = i; k < i + 2; k++) m[y * W + k] = 1;
    m[(y - 1) * W + i] = 2;
    prevBlockY = y;
  }
  m[9 * W + 17] = 3;
  m[9 * W + 9] = 2;
  if (side) {
    m[9 * W + 5] = 4;
    m[9 * W + 13] = 4;
  }
  return m;
}

export function interpol(frames, t) {
  if (!Array.isArray(frames) || frames.length === 0) return [0, 0, 0, 0, 0];
  const a = frames.slice().sort((x, y) => x.t - y.t);
  if (t <= a[0].t) return a[0].a.slice();
  if (t >= a[a.length - 1].t) return a[a.length - 1].a.slice();
  const i = a.findIndex((f) => f.t >= t);
  const prev = a[i - 1];
  const next = a[i];
  const u = clamp((t - prev.t) / (next.t - prev.t || 1), 0, 1);
  return prev.a.map((v, j) => v + (next.a[j] - v) * u);
}

export function drawGear(g, w, shield, x, y, k = 1) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  g.lineCap = 'round';
  if (w === 'sword') {
    g.strokeStyle = '#f6d58e';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(-7, 0);
    g.lineTo(7, 0);
    g.stroke();
    g.fillStyle = '#b9e8ff';
    g.beginPath();
    g.moveTo(-4, -3);
    g.lineTo(-5, -45);
    g.lineTo(0, -55);
    g.lineTo(5, -45);
    g.lineTo(4, -3);
    g.fill();
  } else if (w === 'staff') {
    g.strokeStyle = '#af8d65';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(0, 12);
    g.lineTo(0, -52);
    g.stroke();
    g.fillStyle = '#7fe9ff';
    g.beginPath();
    g.arc(0, -55, 10, 0, Math.PI * 2);
    g.fill();
  } else if (w === 'axe') {
    g.strokeStyle = '#b68d66';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(0, 8);
    g.lineTo(0, -44);
    g.stroke();
    g.fillStyle = '#bdcddd';
    g.fillRect(-4, -49, 24, 24);
  }
  if (shield) {
    g.translate(-65, 0);
    g.fillStyle = '#4b89a9';
    g.beginPath();
    g.moveTo(-14, -16);
    g.lineTo(14, -16);
    g.lineTo(12, 8);
    g.lineTo(0, 20);
    g.lineTo(-12, 8);
    g.closePath();
    g.fill();
    g.strokeStyle = '#bde8f5';
    g.lineWidth = 2;
    g.stroke();
  }
  g.restore();
}

export function detectArmorTheme(pixels) {
  const nonEmpty = (pixels || []).filter(Boolean);
  if (nonEmpty.includes('#dc2626') && nonEmpty.includes('#eab308')) {
    return {
      kind: 'iron',
      primary: '#dc2626',
      shade: '#7f1d1d',
      accent: '#eab308',
      trim: '#fef08a',
      core: '#7dd3fc',
      cape: null,
      crest: 'iron'
    };
  }
  if (nonEmpty.includes('#f7c948') && nonEmpty.includes('#d9961d')) {
    return {
      kind: 'gold',
      primary: '#f7c948',
      shade: '#a96b10',
      accent: '#fff5b8',
      trim: '#ffe066',
      core: '#5ff5ff',
      cape: '#b91c1c',
      crest: 'gold'
    };
  }
  const color = nonEmpty.find((c) => c !== '#121e2e' && c !== '#26374d' && c !== '#ffffff') || '#64d8d1';
  return {
    kind: 'mech',
    primary: color,
    shade: '#263f57',
    accent: '#ffc478',
    trim: '#c4fff7',
    core: '#5ff5ff',
    cape: '#2563eb55',
    crest: 'mech'
  };
}

export function pose(g, a, state, show = true, x = 320, y = 184, scale = 1, gear = false) {
  const r = Math.PI / 180;
  const theme = detectArmorTheme(state.pixels);
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);

  function seg(sx, sy, len, ang, fill, outline = '#0f1b28', width = 22) {
    const X = sx + Math.sin(ang * r) * len;
    const Y = sy + Math.cos(ang * r) * len;
    g.lineCap = 'round';
    // Crisp dark armor silhouette outline
    g.strokeStyle = outline;
    g.lineWidth = width + 5;
    g.beginPath();
    g.moveTo(sx, sy);
    g.lineTo(X, Y);
    g.stroke();
    // Main armored limb
    g.strokeStyle = fill;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(sx, sy);
    g.lineTo(X, Y);
    g.stroke();
    // Specular edge strip
    g.strokeStyle = 'rgba(255,255,255,0.22)';
    g.lineWidth = Math.max(3, width * 0.22);
    g.beginPath();
    g.moveTo(sx - 2, sy);
    g.lineTo(X - 2, Y);
    g.stroke();
    return [X, Y];
  }

  function boneLine(sx, sy, ex, ey) {
    if (!show) return;
    g.strokeStyle = '#f7c37b';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(sx, sy);
    g.lineTo(ex, ey);
    g.stroke();
    g.fillStyle = '#6be2b8';
    g.beginPath();
    g.arc(sx, sy, 5, 0, Math.PI * 2);
    g.fill();
  }

  g.save();
  g.rotate((a[0] || 0) * r);

  // Flowing cape / wings behind torso (Gold Cloth crimson cape or subtle mech stabilizer)
  if (theme.kind === 'gold') {
    g.fillStyle = '#991b1b';
    g.beginPath();
    g.moveTo(-40, -44);
    g.lineTo(40, -44);
    g.lineTo(58, 96);
    g.lineTo(0, 82);
    g.lineTo(-58, 96);
    g.closePath();
    g.fill();
    g.strokeStyle = '#f7c94855';
    g.lineWidth = 2;
    g.stroke();
  } else if (theme.kind === 'iron') {
    g.fillStyle = '#b4741244';
    g.beginPath();
    g.moveTo(-44, -40);
    g.lineTo(-60, -10);
    g.lineTo(-32, 16);
    g.closePath();
    g.moveTo(44, -40);
    g.lineTo(60, -10);
    g.lineTo(32, 16);
    g.closePath();
    g.fill();
  }

  // Ground contact shadow
  g.fillStyle = 'rgba(0,0,0,0.32)';
  g.beginPath();
  g.ellipse(0, 118, 52, 9, 0, 0, Math.PI * 2);
  g.fill();

  // Legs with boot cuffs
  const lf = seg(-19, 47, 56, a[3] || 0, theme.shade, '#0f1b28', 22);
  const rf = seg(19, 47, 56, a[4] || 0, theme.primary, '#0f1b28', 22);
  [lf, rf].forEach(([fx, fy]) => {
    g.fillStyle = theme.kind === 'iron' ? theme.primary : theme.accent;
    g.beginPath();
    g.roundRect(fx - 14, fy - 7, 28, 16, 6);
    g.fill();
  });

  // Back arm (darker for depth separation)
  const lb0 = seg(-40, -34, 40, a[1] || 0, theme.shade, '#0f1b28', 20);
  const lb1 = seg(lb0[0], lb0[1], 39, (a[1] || 0) + (a[2] || 0), theme.shade, '#0f1b28', 18);

  // Sculpted torso armor plate
  g.fillStyle = '#0f1b28';
  g.beginPath();
  g.roundRect(-39, -54, 78, 108, 16);
  g.fill();
  g.fillStyle = theme.primary;
  g.beginPath();
  g.roundRect(-35, -50, 70, 100, 13);
  g.fill();
  // Chest plate dark bevel
  g.fillStyle = theme.shade;
  g.beginPath();
  g.moveTo(-27, -40);
  g.lineTo(27, -40);
  g.lineTo(20, 12);
  g.lineTo(-20, 12);
  g.closePath();
  g.fill();
  // Glowing chest core / Arc Reactor
  const coreGrad = g.createRadialGradient(0, -16, 2, 0, -16, 20);
  coreGrad.addColorStop(0, '#ffffff');
  coreGrad.addColorStop(0.45, theme.core);
  coreGrad.addColorStop(1, 'rgba(95,245,255,0)');
  g.fillStyle = coreGrad;
  g.beginPath();
  g.arc(0, -16, 20, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#ffffff';
  g.beginPath();
  if (theme.kind === 'gold') {
    g.moveTo(0, -25); g.lineTo(9, -16); g.lineTo(0, -7); g.lineTo(-9, -16); g.closePath();
  } else {
    g.arc(0, -16, 8, 0, Math.PI * 2);
  }
  g.fill();
  // Belt / waist armor
  g.fillStyle = theme.accent;
  g.beginPath();
  g.roundRect(-35, 32, 70, 14, 5);
  g.fill();
  g.fillStyle = '#0f1b28';
  g.fillRect(-10, 34, 20, 10);
  g.fillStyle = theme.core;
  g.fillRect(-6, 36, 12, 6);

  // Winged / sculpted shoulder pauldrons
  [-38, 38].forEach((sx, idx) => {
    const dir = idx === 0 ? -1 : 1;
    g.fillStyle = '#0f1b28';
    g.beginPath();
    g.roundRect(sx - 20, -56, 40, 28, 10);
    g.fill();
    g.fillStyle = theme.kind === 'gold' ? theme.accent : theme.primary;
    g.beginPath();
    g.roundRect(sx - 17, -53, 34, 22, 8);
    g.fill();
    if (theme.kind === 'gold') {
      g.fillStyle = theme.primary;
      g.beginPath();
      g.moveTo(sx + dir * 10, -50);
      g.lineTo(sx + dir * 32, -68);
      g.lineTo(sx + dir * 18, -38);
      g.closePath();
      g.fill();
    }
  });

  // Sculpted helmet & crest
  g.fillStyle = '#0f1b28';
  g.beginPath();
  g.roundRect(-41, -116, 82, 62, 18);
  g.fill();
  g.fillStyle = theme.primary;
  g.beginPath();
  g.roundRect(-37, -112, 74, 54, 15);
  g.fill();

  if (theme.crest === 'gold') {
    // Winged Gold Cloth tiara / crown
    g.fillStyle = '#fff5b8';
    g.beginPath();
    g.moveTo(-22, -108); g.lineTo(-42, -138); g.lineTo(-10, -112); g.closePath();
    g.moveTo(22, -108); g.lineTo(42, -138); g.lineTo(10, -112); g.closePath();
    g.moveTo(0, -134); g.lineTo(9, -110); g.lineTo(-9, -110); g.closePath();
    g.fill();
    g.strokeStyle = '#a96b10';
    g.lineWidth = 2;
    g.stroke();
  } else if (theme.crest === 'iron') {
    // Gold faceplate mask
    g.fillStyle = theme.accent;
    g.beginPath();
    g.roundRect(-26, -102, 52, 42, 10);
    g.fill();
    g.fillStyle = '#7f1d1d';
    g.fillRect(-10, -68, 20, 4);
  } else {
    // Mech antenna fin
    g.fillStyle = theme.trim;
    g.beginPath();
    g.moveTo(0, -136); g.lineTo(8, -110); g.lineTo(-8, -110); g.closePath();
    g.fill();
  }

  // Glowing visor & eyes
  if (theme.kind === 'iron') {
    g.fillStyle = '#e0f7ff';
    g.shadowColor = '#5ff5ff';
    g.shadowBlur = 10;
    g.fillRect(-20, -90, 14, 6);
    g.fillRect(6, -90, 14, 6);
    g.shadowBlur = 0;
  } else {
    g.fillStyle = '#0c1c2c';
    g.beginPath();
    g.roundRect(-27, -96, 54, 21, 7);
    g.fill();
    g.fillStyle = theme.core;
    g.shadowColor = theme.core;
    g.shadowBlur = 8;
    g.beginPath();
    g.roundRect(-19, -91, 13, 8, 3);
    g.roundRect(6, -91, 13, 8, 3);
    g.fill();
    g.shadowBlur = 0;
    // Specular visor glint
    g.fillStyle = 'rgba(255,255,255,0.65)';
    g.fillRect(-22, -94, 16, 2);
  }

  // Foreground arm & gauntlet
  const rf0 = seg(40, -34, 40, -(a[1] || 0), theme.primary, '#0f1b28', 20);
  const q = seg(rf0[0], rf0[1], 39, -(a[1] || 0) - (a[2] || 0), theme.kind === 'iron' ? theme.primary : theme.accent, '#0f1b28', 18);
  // Repulsor / fist glow dot
  if (theme.kind === 'iron' || theme.kind === 'gold') {
    g.fillStyle = theme.core;
    g.beginPath();
    g.arc(q[0], q[1], 4.5, 0, Math.PI * 2);
    g.fill();
  }

  // FK skeleton overlay on top when enabled
  if (show) {
    boneLine(-19, 47, lf[0], lf[1]);
    boneLine(19, 47, rf[0], rf[1]);
    boneLine(-40, -34, lb0[0], lb0[1]);
    boneLine(lb0[0], lb0[1], lb1[0], lb1[1]);
    boneLine(40, -34, rf0[0], rf0[1]);
    boneLine(rf0[0], rf0[1], q[0], q[1]);
    boneLine(0, -75, 0, 45);
    g.fillStyle = '#6be2b8';
    [[-40, -34], [40, -34], [0, 45], [0, -50]].forEach(([jx, jy]) => {
      g.beginPath();
      g.arc(jx, jy, 5, 0, Math.PI * 2);
      g.fill();
    });
  }
  if (gear) {
    drawGear(g, state.equipment, state.shield, q[0], q[1], 1);
  }
  g.restore();
  g.restore();
}

export function tileDraw(g, m, side, cw = TILE_SIZE, ch = TILE_SIZE, ox = 0, oy = MAP_OFFSET_Y) {
  g.fillStyle = side ? '#231d39' : '#102638';
  g.fillRect(ox, oy, W * cw, H * ch);
  m.forEach((v, i) => {
    const x = ox + (i % W) * cw;
    const y = oy + Math.floor(i / W) * ch;
    g.strokeStyle = side ? '#32294c' : '#203a4c';
    g.lineWidth = 0.5;
    g.strokeRect(x, y, cw, ch);
    if (v === 1) {
      g.fillStyle = side ? '#51466f' : '#416963';
      g.fillRect(x, y, cw, ch);
      g.fillStyle = side ? '#8c79b1' : '#75a393';
      g.fillRect(x, y, cw, 4);
    } else if (v === 2) {
      g.fillStyle = tileColors[v];
      g.beginPath();
      g.moveTo(x + cw * 0.5, y + ch * 0.12);
      g.lineTo(x + cw * 0.83, y + ch * 0.5);
      g.lineTo(x + cw * 0.5, y + ch * 0.88);
      g.lineTo(x + cw * 0.17, y + ch * 0.5);
      g.closePath();
      g.fill();
    } else if (v === 3) {
      g.strokeStyle = '#ad95ff';
      g.lineWidth = 4;
      g.strokeRect(x + 5, y + 4, cw - 10, ch - 4);
    } else if (v === 4) {
      g.fillStyle = '#db7b82';
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        g.moveTo(x + (k * cw) / 3, y + ch);
        g.lineTo(x + ((k + 0.5) * cw) / 3, y + ch * 0.2);
        g.lineTo(x + ((k + 1) * cw) / 3, y + ch);
        g.fill();
      }
    }
  });
}

export function geometry(type, size = 1) {
  let v = [];
  let f = [];
  if (type === 'box') {
    v = [
      [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
      [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]
    ];
    f = [
      [0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7],
      [0, 1, 5], [0, 5, 4], [3, 7, 6], [3, 6, 2],
      [1, 2, 6], [1, 6, 5], [0, 4, 7], [0, 7, 3]
    ];
  } else if (type === 'crystal') {
    v = [[0, -1.6, 0], [0, 1.6, 0], [-1, 0, 0], [0, 0, -1], [1, 0, 0], [0, 0, 1]];
    for (let i = 2; i < 6; i++) {
      const j = i === 5 ? 2 : i + 1;
      f.push([0, j, i], [1, i, j]);
    }
  } else {
    v = [[0, -1.5, 0], [0, 1, 0]];
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      v.push([Math.cos(a), 0.5, Math.sin(a)]);
    }
    for (let i = 0; i < 12; i++) {
      const a = 2 + i;
      const b = 2 + ((i + 1) % 12);
      f.push([0, a, b], [1, b, a]);
    }
  }
  return { v: v.map((arr) => arr.map((x) => x * size)), f };
}

export function encodeGLB(geo, color = '#74e6bd') {
  const positions = [];
  const normals = [];
  for (const face of geo.f) {
    const a = geo.v[face[0]];
    const b = geo.v[face[1]];
    const c = geo.v[face[2]];
    const u = b.map((x, i) => x - a[i]);
    const v = c.map((x, i) => x - a[i]);
    let n = [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0]
    ];
    const len = Math.hypot(...n) || 1;
    n = n.map((x) => x / len);
    face.forEach((idx) => {
      positions.push(...geo.v[idx]);
      normals.push(...n);
    });
  }
  const pos = new Float32Array(positions);
  const nor = new Float32Array(normals);
  const bin = new Uint8Array(pos.byteLength + nor.byteLength);
  bin.set(new Uint8Array(pos.buffer));
  bin.set(new Uint8Array(nor.buffer), pos.byteLength);
  const min = [0, 1, 2].map((i) => Math.min(...geo.v.map((p) => p[i])));
  const max = [0, 1, 2].map((i) => Math.max(...geo.v.map((p) => p[i])));
  const hex = /^#[0-9a-f]{6}$/i.test(color) ? color : '#74e6bd';
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const j = {
    asset: { version: '2.0', generator: 'CAVEDU' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1 }, material: 0 }] }],
    materials: [{
      pbrMetallicRoughness: {
        baseColorFactor: [...rgb, 1],
        metallicFactor: 0,
        roughnessFactor: 0.7
      },
      doubleSided: true
    }],
    buffers: [{ byteLength: bin.length }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: pos.byteLength, target: 34962 },
      { buffer: 0, byteOffset: pos.byteLength, byteLength: nor.byteLength, target: 34962 }
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: pos.length / 3, type: 'VEC3', min, max },
      { bufferView: 1, componentType: 5126, count: nor.length / 3, type: 'VEC3' }
    ]
  };
  const raw = new TextEncoder().encode(JSON.stringify(j));
  const paddedLen = Math.ceil(raw.length / 4) * 4;
  const out = new ArrayBuffer(12 + 8 + paddedLen + 8 + bin.length);
  const dv = new DataView(out);
  const u8 = new Uint8Array(out);
  dv.setUint32(0, 0x46546c67, true); // glTF
  dv.setUint32(4, 2, true);
  dv.setUint32(8, out.byteLength, true);
  dv.setUint32(12, paddedLen, true);
  dv.setUint32(16, 0x4e4f534a, true); // JSON
  u8.fill(32, 20, 20 + paddedLen);
  u8.set(raw, 20);
  dv.setUint32(20 + paddedLen, bin.length, true);
  dv.setUint32(24 + paddedLen, 0x004e4942, true); // BIN\0
  u8.set(bin, 28 + paddedLen);
  return out;
}

export { weapons };
