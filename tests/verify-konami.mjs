// 大彩蛋 B「Konami 密技」純邏輯驗證（不需 DOM）
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  KONAMI_SEQUENCE,
  HINT_THRESHOLD,
  normalizeKey,
  createSequenceMatcher,
  shouldShowHint
} from '../js/konami.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log('PASS', name);
}

function feedAll(matcher, keys) {
  let last;
  for (const k of keys) last = matcher.feed(k);
  return last;
}

test('密技序列為 ↑↑↓↓←→←→BA', () => {
  assert.deepEqual(KONAMI_SEQUENCE, [
    'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown',
    'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'
  ]);
});

test('正確輸入完整序列會命中，B/A 大小寫皆可', () => {
  const m = createSequenceMatcher();
  const r = feedAll(m, ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown',
    'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'B', 'A']);
  assert.equal(r.matched, true);
  assert.equal(m.progress, 0, '命中後進度歸零，可再次輸入切回');
});

test('錯鍵打斷序列，不誤觸', () => {
  const m = createSequenceMatcher();
  feedAll(m, ['ArrowUp', 'ArrowUp', 'ArrowDown']);
  const r = m.feed('x');
  assert.equal(r.matched, false);
  assert.equal(r.progress, 0);
  // 打斷後接續剩餘序列不應命中
  const r2 = feedAll(m, ['ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']);
  assert.equal(r2.matched, false);
});

test('重疊輸入 ↑↑↑↓↓… 仍可接續命中（前綴回退）', () => {
  const m = createSequenceMatcher();
  const r = feedAll(m, ['ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown',
    'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']);
  assert.equal(r.matched, true);
});

test('非序列按鍵（空白、Shift 等）正規化為打斷', () => {
  assert.equal(normalizeKey(' '), ' ');
  assert.equal(normalizeKey('Shift'), null);
  assert.equal(normalizeKey('Enter'), null);
  assert.equal(normalizeKey('B'), 'b');
  assert.equal(normalizeKey('ArrowLeft'), 'ArrowLeft');
});

test('探索提示：滿 10 個不同 lab 才提示，且只提示一次、已解鎖不提示', () => {
  assert.equal(HINT_THRESHOLD, 10);
  assert.equal(shouldShowHint({ visitedCount: 9, hintShown: false, unlocked: false }), false);
  assert.equal(shouldShowHint({ visitedCount: 10, hintShown: false, unlocked: false }), true);
  assert.equal(shouldShowHint({ visitedCount: 12, hintShown: true, unlocked: false }), false);
  assert.equal(shouldShowHint({ visitedCount: 12, hintShown: false, unlocked: true }), false);
});

test('共用載入點：app.js import konami 並在 setLab 回報，asset-studio 載入同一模組', () => {
  const app = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8');
  assert.ok(/from '\.\/konami\.js(\?v=[^']*)?'/.test(app), 'app.js 應 import konami.js');
  assert.ok(app.includes('trackLabVisit(meta.id)'), 'setLab 應回報探索');
  const studio = fs.readFileSync(path.join(ROOT, 'asset-studio.html'), 'utf8');
  assert.ok(/<script type="module" src="\.\/js\/konami\.js(\?v=[^"]*)?"><\/script>/.test(studio),
    'asset-studio.html 應載入同一模組');
  const index = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(!index.includes('konami'), 'index.html 不需逐頁貼碼，經 app.js 載入');
});

console.log(`\nverify-konami: ${passed} tests passed`);
