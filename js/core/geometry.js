import { W, H, TILE_SIZE, MAP_OFFSET_Y, tileColors, weapons } from './config.js';
import { clamp } from './utils.js';

export function pixelTemplate(kind = 0, col = '#64d8d1') {
  const p = Array(256).fill('');
  const rect = (x, y, w, h, c) => {
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) p[j * 16 + i] = c;
    }
  };
  const d = '#26374d';
  const a = col;
  const b = '#e4eff7';
  rect(5, 1, 6, 1, d);
  rect(4, 2, 8, 5, d);
  rect(5, 2, 6, 3, a);
  rect(5, 5, 6, 1, '#142536');
  rect(6, 5, 1, 1, b);
  rect(9, 5, 1, 1, b);
  rect(5, 7, 6, 5, a);
  rect(6, 8, 4, 2, d);
  rect(2, 7, 3, 4, d);
  rect(11, 7, 3, 4, d);
  rect(3, 8, 1, 3, a);
  rect(12, 8, 1, 3, a);
  rect(5, 12, 2, 3, d);
  rect(9, 12, 2, 3, d);
  rect(4, 14, 3, 1, a);
  rect(9, 14, 3, 1, a);
  if (kind === 1) {
    rect(4, 1, 8, 1, '#ffce79');
    rect(3, 7, 2, 5, '#b78b55');
    rect(11, 7, 2, 5, '#b78b55');
  }
  if (kind === 2) {
    rect(4, 2, 8, 4, '#dce4ef');
    rect(5, 3, 6, 2, '#3a738b');
    rect(6, 7, 4, 4, '#dce4ef');
  }
  return p;
}

export function mapGen(seed, side = 0) {
  let x = (seed >>> 0) || 1;
  const rand = () => (((x = (Math.imul(x, 1664525) + 1013904223) >>> 0)) / 4294967296);
  const m = Array(W * H).fill(0);
  for (let j = 10; j < H; j++) {
    for (let i = 0; i < W; i++) m[j * W + i] = 1;
  }
  for (let i = 4; i < 17; i += 4) {
    const y = 6 + Math.floor(rand() * 3);
    for (let k = i; k < i + 2; k++) m[y * W + k] = 1;
    m[(y - 1) * W + i] = 2;
  }
  m[9 * W + 17] = 3;
  m[9 * W + 9] = 2;
  if (side) {
    m[9 * W + 5] = 4;
    m[9 * W + 14] = 4;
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

export function pose(g, a, state, show = true, x = 320, y = 184, scale = 1, gear = false) {
  const r = Math.PI / 180;
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);

  function seg(sx, sy, len, ang, c) {
    const X = sx + Math.sin(ang * r) * len;
    const Y = sy + Math.cos(ang * r) * len;
    g.lineCap = 'round';
    g.strokeStyle = c;
    g.lineWidth = 24;
    g.beginPath();
    g.moveTo(sx, sy);
    g.lineTo(X, Y);
    g.stroke();
    if (show) {
      g.strokeStyle = '#f7c37b';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(X, Y);
      g.stroke();
      g.fillStyle = '#6be2b8';
      g.beginPath();
      g.arc(sx, sy, 5, 0, Math.PI * 2);
      g.fill();
    }
    return [X, Y];
  }

  const color = state.pixels.find((c) => c && c !== '#26374d') || '#74e6bd';
  g.save();
  g.rotate((a[0] || 0) * r);
  seg(-18, 47, 55, a[3] || 0, color);
  seg(18, 47, 55, a[4] || 0, color);
  let p = seg(-38, -36, 40, a[1] || 0, color);
  seg(p[0], p[1], 39, (a[1] || 0) + (a[2] || 0), color);
  p = seg(38, -36, 40, -(a[1] || 0), color);
  const q = seg(p[0], p[1], 39, -(a[1] || 0) - (a[2] || 0), color);

  g.fillStyle = color;
  g.beginPath();
  g.roundRect(-35, -50, 70, 103, 15);
  g.fill();
  g.fillStyle = '#1a2b3c';
  g.fillRect(-22, -30, 44, 44);
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(-37, -112, 74, 55, 14);
  g.fill();
  g.fillStyle = '#102331';
  g.fillRect(-25, -98, 50, 20);
  g.fillStyle = '#e8f7fe';
  g.fillRect(-17, -93, 10, 6);
  g.fillRect(7, -93, 10, 6);

  if (show) {
    g.strokeStyle = '#f7c37b';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, -75);
    g.lineTo(0, 45);
    g.stroke();
    g.fillStyle = '#6be2b8';
    [[-38, -36], [38, -36], [0, 45], [0, -50]].forEach(([jx, jy]) => {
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
