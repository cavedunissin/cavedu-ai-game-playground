import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

import { defaults, migrateAndValidate } from '../js/core/state.js';
import { createAssetRecord, registerAsset, exportManifest } from '../js/core/assets.js';
import { isAssetStudioV1, importFromAssetStudio, exportMotionToAssetStudioClip } from '../js/core/adapter.js';
import { floodFill, validateWorldMap } from '../js/core/world-check.js';
import { mapGen, interpol, geometry, encodeGLB } from '../js/core/geometry.js';
import { renderSamples, encodeWAV } from '../js/core/audio-synth.js';
import { W, H, LABS } from '../js/core/config.js';
import { TOUR_STEPS } from '../js/core/tour.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log('PASS', name);
}

test('All 13 labs have complete metadata (tech, task, principle, limit)', () => {
  assert.equal(LABS.length, 13);
  for (const lab of LABS) {
    assert.ok(lab.id && lab.titleZh && lab.titleEn);
    assert.ok(lab.tech && lab.task && lab.principle && lab.limit);
  }
});

test('Defaults conform to v2 schema and pass migrateAndValidate', () => {
  const d = defaults();
  assert.equal(d.v, 2);
  const v = migrateAndValidate(d);
  assert.equal(v.v, 2);
  assert.equal(v.maps.length, 2);
  assert.equal(v.maps[0].length, 240);
  assert.equal(v.pixels.length, 1024);
});

test('Real v1 fixture examples/demo-project.json migrates cleanly to v2', () => {
  const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/demo-project.json'), 'utf8'));
  assert.equal(raw.v, 1);
  const migrated = migrateAndValidate(raw);
  assert.equal(migrated.v, 2);
  assert.equal(migrated.name, raw.name);
  assert.equal(migrated.equipment, raw.equipment);
  assert.equal(migrated.seed, raw.seed);
  assert.ok(Array.isArray(migrated.assetsMeta));
});

test('migrateAndValidate clamps out-of-range physics and rejects invalid payloads', () => {
  const d = defaults();
  d.gravity = 99999;
  d.jump = 1;
  d.speed = 9999;
  const clamped = migrateAndValidate(d);
  assert.equal(clamped.gravity, 1600);
  assert.equal(clamped.jump, 150);
  assert.equal(clamped.speed, 300);

  assert.throws(() => migrateAndValidate({ v: 99 }));
  assert.throws(() => migrateAndValidate({ ...defaults(), pixels: ['bad'] }));
  assert.throws(() => migrateAndValidate({ ...defaults(), image: 'javascript:alert(1)' }));
  assert.throws(() => migrateAndValidate({ ...defaults(), maps: [[0]] }));
});

test('Unified Asset Registry tracks stable ID, license, and exports manifest', () => {
  const s = defaults();
  const rec = registerAsset(s, {
    name: 'hero.png',
    kind: 'character-image',
    source: 'local-upload',
    license: 'CC0',
    width: 256,
    height: 256
  });
  assert.ok(rec.id.startsWith('ast-'));
  assert.equal(rec.schemaVersion, 1);
  assert.equal(s.assetsMeta.length, 1);
  const manifest = exportManifest(s);
  assert.equal(manifest.format, 'cavedu-asset-manifest-v1');
  assert.equal(manifest.assets.length, 1);
  assert.equal(manifest.assets[0].name, 'hero.png');
  assert.ok(createAssetRecord({}).createdAt);
});

test('Legacy Asset Studio adapter imports real legacy/demo-project.json cleanly', () => {
  const studio = JSON.parse(fs.readFileSync(path.join(ROOT, 'legacy/demo-project.json'), 'utf8'));
  assert.equal(isAssetStudioV1(studio), true);
  const patch = importFromAssetStudio(studio);
  assert.equal(patch.rig.length, 5);
  assert.ok(patch.rig.every(Number.isFinite));
  assert.ok(patch.frames.length >= 2);
  assert.ok(patch.image.startsWith('data:image/png;base64,'));
  assert.equal(patch.meta.sourceFormat, 'cavedu-asset-studio-v1');

  const clip = exportMotionToAssetStudioClip(defaults());
  assert.equal(clip.format, 'cavedu-motion-bridge-v1');
  assert.equal(clip.duration, 2);
  assert.ok(clip.keys.length >= 2);
});

test('World Builder floodFill and reachability validator catch blocked/invalid maps', () => {
  const light = mapGen(42, 0);
  const dark = mapGen(142, 1);
  const okLight = validateWorldMap(light, { gravity: 850, jump: 340, speed: 145 }, 0);
  const okDark = validateWorldMap(dark, { gravity: 850, jump: 340, speed: 145 }, 1);
  assert.equal(okLight.ok, true, JSON.stringify(okLight));
  assert.equal(okDark.ok, true, JSON.stringify(okDark));
  // Every generated crystal on staircase seeds must be 100% reachable (5/5) across 20 seeds
  assert.equal(okLight.stats.reachableCoins, okLight.stats.coins, JSON.stringify(okLight));
  assert.equal(okDark.stats.reachableCoins, okDark.stats.coins, JSON.stringify(okDark));
  for (let s = 1; s <= 20; s++) {
    const r0 = validateWorldMap(mapGen(s * 17, 0), { gravity: 850, jump: 340, speed: 145 }, 0);
    const r1 = validateWorldMap(mapGen(s * 17 + 100, 1), { gravity: 850, jump: 340, speed: 145 }, 1);
    assert.equal(r0.ok && r0.stats.reachableCoins === r0.stats.coins, true, `seed ${s} light`);
    assert.equal(r1.ok && r1.stats.reachableCoins === r1.stats.coins, true, `seed ${s} dark`);
  }

  // Missing portal error
  const noPortal = light.map((t) => (t === 3 ? 0 : t));
  const resNoPortal = validateWorldMap(noPortal, { gravity: 850, jump: 340, speed: 145 }, 0);
  assert.equal(resNoPortal.ok, false);
  assert.ok(resNoPortal.errors.some((e) => e.includes('傳送門')));

  // Blocked spawn error
  const blocked = light.slice();
  blocked[8 * W + 1] = 1;
  const resBlocked = validateWorldMap(blocked, { gravity: 850, jump: 340, speed: 145 }, 0);
  assert.equal(resBlocked.ok, false);
  assert.ok(resBlocked.errors.some((e) => e.includes('起點')));

  // Jump arc must clear solid tiles: portal/coin behind a wall the player
  // cannot jump over (default max jump 68px) must NOT be reported reachable.
  const wallMap = (topRow) => {
    const m = Array(W * H).fill(0);
    for (let x = 0; x < W; x++) { m[10 * W + x] = 1; m[11 * W + x] = 1; }
    for (let y = topRow; y < 10; y++) m[y * W + 6] = 1;
    m[9 * W + 10] = 3; // portal behind the wall
    m[9 * W + 12] = 2; // coin behind the wall
    return m;
  };
  const phys = { gravity: 850, jump: 340, speed: 145 };
  for (const topRow of [0, 7]) { // full-height wall; 3-high wall (needs 96px > 68px)
    const r = validateWorldMap(wallMap(topRow), phys, 0);
    assert.equal(r.ok, false, `wall from row ${topRow} must block: ${JSON.stringify(r)}`);
    assert.equal(r.stats.reachablePortals, 0);
    assert.equal(r.stats.reachableCoins, 0);
  }
  // Positive control: a 2-high wall (64px < 68px max jump) stays jumpable.
  const jumpable = validateWorldMap(wallMap(8), phys, 0);
  assert.equal(jumpable.ok, true, JSON.stringify(jumpable));
  assert.equal(jumpable.stats.reachablePortals, 1);
  assert.equal(jumpable.stats.reachableCoins, 1);

  // Flood fill replaces connected air region without mutating original
  const filled = floodFill(light, 0, 0, 2);
  assert.equal(light[0], 0);
  assert.equal(filled[0], 2);
});

test('Keyframe interpolation clamps endpoints and interpolates midpoint accurately', () => {
  const frames = [
    { t: 0, a: [0, 0, 0, 0, 0] },
    { t: 1, a: [10, 20, -40, 50, -50] }
  ];
  assert.deepEqual(interpol(frames, -1), [0, 0, 0, 0, 0]);
  assert.deepEqual(interpol(frames, 0.5), [5, 10, -20, 25, -25]);
  assert.deepEqual(interpol(frames, 2), [10, 20, -40, 50, -50]);
});

test('GLB 2.0 encoder outputs valid glTF binary header and accessor counts', () => {
  const buf = encodeGLB(geometry('crystal', 1), '#74e6bd');
  const dv = new DataView(buf);
  assert.equal(dv.getUint32(0, true), 0x46546c67); // 'glTF'
  assert.equal(dv.getUint32(4, true), 2);
  assert.equal(dv.getUint32(8, true), buf.byteLength);
  const jsonLen = dv.getUint32(12, true);
  assert.equal(dv.getUint32(16, true), 0x4e4f534a); // 'JSON'
  const jsonText = new TextDecoder().decode(new Uint8Array(buf, 20, jsonLen)).trim();
  const gltf = JSON.parse(jsonText);
  assert.equal(gltf.asset.version, '2.0');
  assert.equal(gltf.accessors[0].count, 24);
});

test('Audio PCM WAV encoder outputs valid 44.1 kHz mono RIFF WAVE header', () => {
  const samples = renderSamples('triangle', 880, 0.18, 44100);
  assert.ok(samples.length > 7000);
  const buf = encodeWAV(samples, 44100);
  const dv = new DataView(buf);
  const tag = (off) => String.fromCharCode(...new Uint8Array(buf, off, 4));
  assert.equal(tag(0), 'RIFF');
  assert.equal(tag(8), 'WAVE');
  assert.equal(tag(12), 'fmt ');
  assert.equal(dv.getUint16(20, true), 1); // PCM
  assert.equal(dv.getUint16(22, true), 1); // mono
  assert.equal(dv.getUint32(24, true), 44100);
  assert.equal(tag(36), 'data');
  assert.equal(dv.getUint32(40, true), samples.length * 2);
});

test('Auto-tour covers 10 steps including Lab 13 SimReady and renderStyle migrates cleanly', () => {
  assert.equal(TOUR_STEPS.length, 10);
  assert.ok(TOUR_STEPS.some((s) => s.lab === 12)); // Lab 13 SimReady
  assert.equal(TOUR_STEPS[TOUR_STEPS.length - 1].lab, 11); // Finale on Lab 12 Composer
  const sRig = migrateAndValidate({ ...defaults(), renderStyle: 'rig' });
  assert.equal(sRig.renderStyle, 'rig');
  const sFallback = migrateAndValidate({ ...defaults(), renderStyle: 'unknown' });
  assert.equal(sFallback.renderStyle, 'pixel');
});

console.log(`\nALL ${passed} P0 CORE TESTS PASSED.`);
