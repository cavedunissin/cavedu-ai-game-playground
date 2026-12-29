import { clamp } from './utils.js?v=20261229-u5';

export const BLENDSHAPE_FORMAT = 'cavedu-blendshape-pack-v1';

export const BLENDSHAPE_META = [
  { key: 'mouthSmile', label: '微笑 mouthSmile' },
  { key: 'jawOpen', label: '張嘴 jawOpen' },
  { key: 'browRaise', label: '抬眉 browRaise' },
  { key: 'eyeBlink', label: '眨眼 eyeBlink' }
];

/**
 * Generates a lightweight procedural low-poly stylized head mesh + 4 morph targets.
 * Honestly labeled as procedural demo geometry (NOT real Google GNM scan data).
 * Uses the exact same `cavedu-blendshape-pack-v1` schema so a real GNM-exported
 * low-poly head can be dropped in seamlessly via file upload or examples/gnm/.
 */
export function createProceduralHeadPack() {
  // Build a stylized low-poly head using layered rings + distinct facial feature quads
  const v = [];
  const f = [];

  // 0..7: Head shell (stylized octagonal prism tapering at chin and crown)
  // Top crown (index 0)
  v.push([0, -1.35, 0]);
  const rings = [
    { y: -1.0, rx: 0.72, rz: 0.74 },
    { y: -0.35, rx: 0.88, rz: 0.86 }, // brow/eye level
    { y: 0.25, rx: 0.82, rz: 0.80 },  // cheek level
    { y: 0.82, rx: 0.56, rz: 0.62 }   // jaw level
  ];
  const segs = 8;
  for (const r of rings) {
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2 + Math.PI / 8;
      v.push([Math.cos(a) * r.rx, r.y, Math.sin(a) * r.rz]);
    }
  }
  // Chin tip (last vertex of shell)
  const chinIdx = v.length;
  v.push([0, 1.18, 0.28]);

  // Crown fan
  for (let i = 0; i < segs; i++) {
    const a = 1 + i;
    const b = 1 + ((i + 1) % segs);
    f.push([0, b, a]);
  }
  // Ring strips
  for (let r = 0; r < rings.length - 1; r++) {
    const baseA = 1 + r * segs;
    const baseB = 1 + (r + 1) * segs;
    for (let i = 0; i < segs; i++) {
      const n = (i + 1) % segs;
      f.push([baseA + i, baseA + n, baseB + n]);
      f.push([baseA + i, baseB + n, baseB + i]);
    }
  }
  // Chin fan
  const lastRing = 1 + (rings.length - 1) * segs;
  for (let i = 0; i < segs; i++) {
    const n = (i + 1) % segs;
    f.push([lastRing + i, lastRing + n, chinIdx]);
  }

  // Facial feature indices (placed slightly in front of +Z face)
  // Left brow (4 verts)
  const lb = v.length;
  v.push([-0.46, -0.48, 0.85], [-0.14, -0.48, 0.90], [-0.14, -0.41, 0.90], [-0.46, -0.41, 0.85]);
  // Right brow (4 verts)
  const rb = v.length;
  v.push([0.14, -0.48, 0.90], [0.46, -0.48, 0.85], [0.46, -0.41, 0.85], [0.14, -0.41, 0.90]);
  // Left eye (4 verts)
  const le = v.length;
  v.push([-0.40, -0.26, 0.87], [-0.18, -0.26, 0.91], [-0.18, -0.10, 0.91], [-0.40, -0.10, 0.87]);
  // Right eye (4 verts)
  const re = v.length;
  v.push([0.18, -0.26, 0.91], [0.40, -0.26, 0.87], [0.40, -0.10, 0.87], [0.18, -0.10, 0.91]);
  // Mouth upper/lower corners (6 verts)
  const mo = v.length;
  v.push(
    [-0.28, 0.44, 0.84], // 0: left corner
    [0.0, 0.42, 0.88],   // 1: top center
    [0.28, 0.44, 0.84],  // 2: right corner
    [0.0, 0.50, 0.88]    // 3: bottom center
  );

  // Morph targets: sparse array of [vertexIndex, dx, dy, dz]
  const deltas = {
    mouthSmile: [
      [mo + 0, -0.06, -0.14, -0.02],
      [mo + 2, 0.06, -0.14, -0.02],
      [mo + 1, 0, -0.02, 0.02],
      [mo + 3, 0, 0.04, 0.02]
    ],
    jawOpen: [
      [chinIdx, 0, 0.24, -0.04],
      [mo + 3, 0, 0.28, -0.02],
      [mo + 1, 0, -0.05, 0.01],
      [mo + 0, 0.03, 0.06, 0],
      [mo + 2, -0.03, 0.06, 0]
    ],
    browRaise: [
      [lb + 0, 0, -0.16, 0],
      [lb + 1, 0, -0.20, 0],
      [lb + 2, 0, -0.18, 0],
      [lb + 3, 0, -0.14, 0],
      [rb + 0, 0, -0.20, 0],
      [rb + 1, 0, -0.16, 0],
      [rb + 2, 0, -0.14, 0],
      [rb + 3, 0, -0.18, 0]
    ],
    eyeBlink: [
      [le + 0, 0, 0.08, 0],
      [le + 1, 0, 0.08, 0],
      [le + 2, 0, -0.07, 0],
      [le + 3, 0, -0.07, 0],
      [re + 0, 0, 0.08, 0],
      [re + 1, 0, 0.08, 0],
      [re + 2, 0, -0.07, 0],
      [re + 3, 0, -0.07, 0]
    ]
  };

  return {
    format: BLENDSHAPE_FORMAT,
    source: 'procedural-demo',
    label: '程序式低面數頭模（示範）',
    license: 'CC0 / CAVEDU Educational Demo',
    vertices: v,
    faces: f,
    features: {
      leftBrow: [lb, lb + 1, lb + 2, lb + 3],
      rightBrow: [rb, rb + 1, rb + 2, rb + 3],
      leftEye: [le, le + 1, le + 2, le + 3],
      rightEye: [re, re + 1, re + 2, re + 3],
      mouth: [mo, mo + 1, mo + 2, mo + 3]
    },
    targets: deltas
  };
}

/**
 * Validates an imported `cavedu-blendshape-pack-v1` JSON (e.g., exported from Google GNM).
 * Throws a descriptive Error if malformed.
 */
export function validateBlendshapePack(obj) {
  if (!obj || typeof obj !== 'object') {
    throw new Error('不是合法的 JSON 物件');
  }
  if (obj.format !== BLENDSHAPE_FORMAT) {
    throw new Error(`格式不符，需要 format: "${BLENDSHAPE_FORMAT}"`);
  }
  if (!Array.isArray(obj.vertices) || obj.vertices.length < 4 || obj.vertices.length > 5000) {
    throw new Error('vertices 必須為長度 4..5000 的 [x,y,z] 陣列');
  }
  for (const pt of obj.vertices) {
    if (!Array.isArray(pt) || pt.length !== 3 || !pt.every(Number.isFinite)) {
      throw new Error('vertices 內每個頂點必須是 3 個有限數值');
    }
  }
  if (!Array.isArray(obj.faces) || obj.faces.length < 1 || obj.faces.length > 10000) {
    throw new Error('faces 必須為長度 1..10000 的三角面索引陣列');
  }
  const nVerts = obj.vertices.length;
  for (const tri of obj.faces) {
    if (!Array.isArray(tri) || tri.length !== 3 || !tri.every((i) => Number.isInteger(i) && i >= 0 && i < nVerts)) {
      throw new Error('faces 內包含越界或非整數的頂點索引');
    }
  }
  if (!obj.targets || typeof obj.targets !== 'object') {
    throw new Error('缺少 targets morph target 定義');
  }
  const cleanTargets = {};
  for (const [k, list] of Object.entries(obj.targets)) {
    if (!Array.isArray(list)) continue;
    cleanTargets[k] = list
      .filter((d) => Array.isArray(d) && d.length === 4 && Number.isInteger(d[0]) && d[0] >= 0 && d[0] < nVerts && Number.isFinite(d[1]) && Number.isFinite(d[2]) && Number.isFinite(d[3]))
      .slice(0, 5000);
  }
  return {
    format: BLENDSHAPE_FORMAT,
    source: String(obj.source || 'imported-gnm').slice(0, 60),
    label: String(obj.label || '匯入的 GNM 頭模').slice(0, 80),
    license: String(obj.license || 'user-provided').slice(0, 80),
    vertices: obj.vertices.map((p) => p.slice()),
    faces: obj.faces.map((tri) => tri.slice()),
    features: obj.features && typeof obj.features === 'object' ? obj.features : null,
    targets: cleanTargets
  };
}

/**
 * Evaluates linear blendshape combination:
 *   v' = v_base + Σ clamp(w_k, 0, 1) * Δ_k
 */
export function evaluateBlendshapes(pack, weights = {}, scale = 1) {
  const out = pack.vertices.map((p) => [p[0], p[1], p[2]]);
  for (const [key, deltas] of Object.entries(pack.targets || {})) {
    const w = clamp(Number(weights[key]) || 0, 0, 1);
    if (w <= 0) continue;
    for (const [idx, dx, dy, dz] of deltas) {
      if (out[idx]) {
        out[idx][0] += dx * w;
        out[idx][1] += dy * w;
        out[idx][2] += dz * w;
      }
    }
  }
  if (scale !== 1) {
    for (const p of out) {
      p[0] *= scale;
      p[1] *= scale;
      p[2] *= scale;
    }
  }
  return { v: out, f: pack.faces };
}
