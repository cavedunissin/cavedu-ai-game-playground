import { clamp } from './utils.js?v=20261229-u5';

/**
 * Bidirectional adapter between legacy Asset Studio v1 (`cavedu-asset-studio-v1`)
 * and AI Game Development Lab v2 state. Never mixes the two schemas directly.
 */
const RAD_TO_DEG = 180 / Math.PI;
const DEG_TO_RAD = Math.PI / 180;

export function isAssetStudioV1(obj) {
  return Boolean(obj && typeof obj === 'object' && obj.format === 'cavedu-asset-studio-v1');
}

/**
 * Convert an Asset Studio v1 JSON payload into a safe patch for Lab v2 state.
 * Maps 15-bone radians → 5-joint teaching rig degrees:
 *   [0] torso/spine  ← spine / chest
 *   [1] shoulder     ← upper_arm_R
 *   [2] elbow        ← forearm_R
 *   [3] left leg     ← thigh_L
 *   [4] right leg    ← thigh_R
 */
export function importFromAssetStudio(studioObj) {
  if (!isAssetStudioV1(studioObj)) {
    throw new Error('不是合法的 Asset Studio v1 專案（缺少 format: cavedu-asset-studio-v1）');
  }
  const mapRot = (rot = {}) => [
    clamp(Math.round(((rot.spine || rot.chest || 0) * RAD_TO_DEG)), -90, 90),
    clamp(Math.round(((rot.upper_arm_R || rot.upper_arm_L || 0) * RAD_TO_DEG)), -90, 90),
    clamp(Math.round(((rot.forearm_R || rot.forearm_L || 0) * RAD_TO_DEG)), -90, 90),
    clamp(Math.round(((rot.thigh_L || 0) * RAD_TO_DEG)), -90, 90),
    clamp(Math.round(((rot.thigh_R || 0) * RAD_TO_DEG)), -90, 90)
  ];

  const sourceImage = typeof studioObj.source === 'string' &&
    /^data:image\/(png|jpeg|webp);base64,/i.test(studioObj.source)
    ? studioObj.source
    : '';

  const rawKeys = Array.isArray(studioObj.keys) ? studioObj.keys : [];
  const maxT = rawKeys.reduce((m, k) => Math.max(m, Number(k?.t) || 0), 2) || 2;
  const frames = rawKeys
    .filter((k) => k && Number.isFinite(k.t) && k.rot && typeof k.rot === 'object')
    .slice(0, 60)
    .map((k) => ({
      t: +clamp(k.t / maxT, 0, 1).toFixed(2),
      a: mapRot(k.rot)
    }))
    .sort((a, b) => a.t - b.t);

  const rig = frames.length > 0 ? frames[0].a.slice() : [0, -20, 15, 0, 0];

  return {
    name: String(studioObj.name || studioObj.sourceName || 'Asset Studio 匯入角色').slice(0, 60),
    image: sourceImage,
    rig,
    frames: frames.length > 0 ? frames : [{ t: 0, a: rig }, { t: 1, a: rig }],
    meta: {
      sourceFormat: 'cavedu-asset-studio-v1',
      sourceName: String(studioObj.sourceName || 'character').slice(0, 60),
      boneCount: studioObj.joints ? Object.keys(studioObj.joints).length : 0,
      importedFrames: frames.length,
      method: String(studioObj.method || 'unknown')
    }
  };
}

/**
 * Export Lab v2 teaching motion/rig back into an Asset Studio v1-compatible motion clip fragment.
 * (Does not fabricate missing image or bone topology.)
 */
export function exportMotionToAssetStudioClip(state) {
  const frames = Array.isArray(state.frames) ? state.frames : [];
  const keys = frames.map((f) => ({
    t: +(clamp(f.t, 0, 1) * 2).toFixed(2),
    dy: 0,
    rot: {
      spine: +((f.a[0] || 0) * DEG_TO_RAD).toFixed(4),
      upper_arm_R: +((f.a[1] || 0) * DEG_TO_RAD).toFixed(4),
      forearm_R: +((f.a[2] || 0) * DEG_TO_RAD).toFixed(4),
      upper_arm_L: +((-(f.a[1] || 0)) * DEG_TO_RAD).toFixed(4),
      forearm_L: +((-(f.a[2] || 0)) * DEG_TO_RAD).toFixed(4),
      thigh_L: +((f.a[3] || 0) * DEG_TO_RAD).toFixed(4),
      thigh_R: +((f.a[4] || 0) * DEG_TO_RAD).toFixed(4)
    }
  }));
  return {
    format: 'cavedu-motion-bridge-v1',
    duration: 2,
    sourceName: state.name,
    keys
  };
}
