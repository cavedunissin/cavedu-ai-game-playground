// Regression: one-click tour must never overwrite the student's original work.
// Original state -> startTour (demo overwrites pixels/image) -> Escape /
// 「結束並還原」must restore pixels, image and every other field in full,
// and the pre-tour snapshot must survive the whole tour (never nulled).
import assert from 'node:assert/strict';

const listeners = {};
globalThis.window = {
  addEventListener: (t, fn) => { (listeners[t] ??= []).push(fn); },
  removeEventListener: (t, fn) => { listeners[t] = (listeners[t] || []).filter((f) => f !== fn); },
};

let buttons = {};
function fakeBar() {
  return {
    className: '', innerHTML: '', isConnected: true,
    setAttribute() {},
    remove() { this.isConnected = false; },
    querySelector(sel) {
      const btn = {
        handlers: {},
        addEventListener(t, fn) { this.handlers[t] = fn; },
        click() { this.handlers.click?.(); },
      };
      buttons[sel] = btn;
      return btn;
    },
  };
}
globalThis.document = {
  createElement: () => fakeBar(),
  body: { appendChild() {} },
  querySelector: () => null,
  getElementById: (id) => (id === 'status' ? { textContent: '' } : null),
};

const { startTour, stopTour, isTourActive, hasTourSnapshot } = await import('../js/core/tour.js');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let passed = 0;
async function test(name, fn) {
  await fn();
  passed++;
  console.log('PASS', name);
}

function makeCtx() {
  const state = {
    name: '學生的作品',
    pixels: Array(256).fill('#123456'),
    image: 'data:image/png;base64,iVBORw0KGgo=',
    rig: [1, 2, 3, 4, 5],
    renderStyle: 'pixel',
    shield: false,
    maps: [Array(240).fill(1), Array(240).fill(2)],
  };
  const original = JSON.parse(JSON.stringify(state));
  let persisted = null;
  const ctx = {
    state,
    persist: () => { persisted = JSON.parse(JSON.stringify(state)); },
    setLab: () => {},
    pixelTemplate: () => Array(1024).fill('#f7c948'), // demo golden armor
    getCurrentLab: () => 0,
  };
  return { ctx, state, original, getPersisted: () => persisted };
}

await test('Escape restores original pixels, image and all fields', async () => {
  const { ctx, state, original, getPersisted } = makeCtx();
  assert.equal(startTour(ctx), true);
  assert.equal(state.pixels.length, 1024, 'demo pixels applied during tour');
  assert.equal(state.image, '', 'demo clears image during tour');
  assert.equal(hasTourSnapshot(), true, 'snapshot held during tour');
  for (const fn of [...(listeners.keydown || [])]) fn({ key: 'Escape' });
  assert.equal(isTourActive(), false);
  assert.deepEqual(state, original, 'state fully restored after Escape');
  assert.deepEqual(getPersisted(), original, 'restored state persisted');
});

await test('「結束並還原」button restores original work', async () => {
  const { ctx, state, original } = makeCtx();
  startTour(ctx);
  await sleep(90); // let go() render the tour bar
  assert.ok(buttons['#tourClose'], 'tour bar rendered');
  buttons['#tourClose'].click();
  assert.equal(isTourActive(), false);
  assert.deepEqual(state, original);
});

await test('Re-entering tour mid-flight does not overwrite snapshot with demo state', async () => {
  const { ctx, state, original } = makeCtx();
  startTour(ctx);
  assert.equal(state.pixels[0], '#f7c948');
  startTour(ctx); // second click while active: snapshot must stay the original
  for (const fn of [...(listeners.keydown || [])]) fn({ key: 'Escape' });
  assert.deepEqual(state, original);
});

await test('Last step「留下示範開玩」explicitly keeps demo and drops snapshot', async () => {
  const { ctx, state } = makeCtx();
  startTour(ctx);
  for (let i = 0; i < 9; i++) {
    await sleep(90);
    buttons['#tourNext'].click();
  }
  await sleep(90);
  assert.equal(hasTourSnapshot(), true, 'snapshot still held on last step');
  buttons['#tourClose'].click(); // 留下示範開玩
  assert.equal(isTourActive(), false);
  assert.equal(hasTourSnapshot(), false);
  assert.equal(state.pixels[0], '#f7c948', 'demo kept by explicit choice');
  assert.equal(state.renderStyle, 'rig');
});

await test('Tour refuses to start when snapshot cannot be taken', async () => {
  const { ctx, state } = makeCtx();
  state.self = state; // circular: JSON.stringify throws
  assert.equal(startTour(ctx), false);
  assert.equal(isTourActive(), false);
  assert.equal(state.pixels[0], '#123456', 'original pixels untouched');
  assert.notEqual(state.image, '', 'original image untouched');
  delete state.self;
  stopTour();
});

console.log(`\nALL ${passed} TOUR-RESTORE TESTS PASSED.`);
