// The Clockwork Garden — browser click-through test (Node, stdlib only).
// No headless Chromium is installed on this machine, so instead of driving a
// real browser this test loads the game's own browser files (logic.js,
// render.js, main.js) in a vm sandbox behind a small DOM shim — a fake
// document/canvas/2d-context — and drives clicks through the very handlers
// the page wires up (canvas click -> stage coords -> game.clickAt).
// Run: `node tests/clickthrough.mjs`
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const read = (p) => readFileSync(join(repo, p), 'utf8');

let passed = 0;
let failed = 0;
function check(name, cond) {
  if (cond) {
    passed++;
    console.log(`ok   ${name}`);
  } else {
    failed++;
    console.log(`FAIL ${name}`);
  }
}

// --- DOM shim ----------------------------------------------------------
// A 2d context that absorbs every call: render() must run without throwing
// and must actually issue drawing calls (counted, so a no-op render fails).
let drawCalls = 0;
function fakeCtx() {
  const gradient = { addColorStop() { drawCalls++; } };
  return new Proxy(
    { canvas: null, measureText: () => ({ width: 10 }) },
    {
      get(target, prop) {
        if (prop === 'measureText') return target.measureText;
        if (prop === 'createLinearGradient' || prop === 'createRadialGradient') {
          return () => gradient;
        }
        return (...args) => {
          drawCalls++;
          return undefined;
        };
      },
      set(target, prop, value) {
        target[prop] = value;
        drawCalls++;
        return true;
      },
    },
  );
}

const listeners = {};
const canvas = {
  width: 1280,
  height: 720,
  _ctx: null,
  getContext(kind) {
    if (kind !== '2d') return null;
    if (!this._ctx) this._ctx = fakeCtx();
    return this._ctx;
  },
  addEventListener(type, fn) {
    (listeners[type] = listeners[type] || []).push(fn);
  },
  getBoundingClientRect() {
    return { left: 0, top: 0, width: 1280, height: 720 };
  },
};

const documentStub = {
  readyState: 'complete',
  getElementById(id) {
    return id === 'game' ? canvas : null;
  },
  addEventListener(type, fn) {
    (listeners[type] = listeners[type] || []).push(fn);
  },
};

const sandbox = {
  console,
  URLSearchParams,
  document: documentStub,
  location: { search: '?shot=play&seed=1' },
  performance: { now: () => 1000 },
  requestAnimationFrame: () => 0,
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

vm.runInContext(read('game/src/logic.js'), sandbox, { filename: 'logic.js' });
vm.runInContext(read('game/src/render.js'), sandbox, { filename: 'render.js' });
vm.runInContext(read('game/src/main.js'), sandbox, { filename: 'main.js' });

const app = sandbox.window.GardenApp;
check('app boots and exposes GardenApp', !!app && !!app.game);
check('?shot=play preset applied', app.shot === 'play' && app.game.state.inventory.join(',') === 'key,can');
check('shot render issues draw calls', drawCalls > 100);

function clickCanvas(x, y) {
  const before = drawCalls;
  for (const fn of listeners.click || []) fn({ clientX: x, clientY: y });
  return drawCalls > before;
}

const game = app.game;
check('click redraws the scene', clickCanvas(640, 360));
check('dialogue mentions the sunflower after preset', /sunflower/.test(game.state.dialogue));

// Drive the rest of the chain through real canvas clicks (stage coords).
clickCanvas(1044, 540); // can already held; no-op but must not crash
game.selectItem('can');
clickCanvas(535, 400); // sunflower
check('canvas click waters the sunflower', game.state.watered);
check('canvas click adds the seed', game.state.inventory.includes('seed'));
check('dialogue narrates the bloom', /blooms/.test(game.state.dialogue));

clickCanvas(940, 520); // fox, nothing selected
check('canvas click on fox without seed hints only', !game.state.foxMoved);
game.selectItem('seed');
clickCanvas(940, 520);
check('canvas click gives the seed, fox moves', game.state.foxMoved);

game.selectItem('key');
clickCanvas(1094, 462); // crank
check('canvas click on crank wins the game', game.state.phase === 'won');
check('win screen renders', drawCalls > 200);
check('win dialogue shown', /garden wakes/.test(game.state.dialogue));

// Esc deselects (fresh game, no shot).
{
  const sb2 = {
    console,
    URLSearchParams,
    document: { ...documentStub, getElementById: (id) => (id === 'game' ? { ...canvas, _ctx: null, addEventListener: canvas.addEventListener } : null) },
    location: { search: '' },
    performance: { now: () => 2000 },
    requestAnimationFrame: () => 0,
  };
  sb2.window = sb2;
  sb2.globalThis = sb2;
  vm.createContext(sb2);
  const listeners2 = {};
  const canvas2 = {
    width: 1280, height: 720, _ctx: null,
    getContext() { if (!this._ctx) this._ctx = fakeCtx(); return this._ctx; },
    addEventListener(type, fn) { (listeners2[type] = listeners2[type] || []).push(fn); },
    getBoundingClientRect() { return { left: 0, top: 0, width: 1280, height: 720 }; },
  };
  sb2.document.getElementById = (id) => (id === 'game' ? canvas2 : null);
  sb2.document.addEventListener = (type, fn) => { (listeners2[type] = listeners2[type] || []).push(fn); };
  vm.runInContext(read('game/src/logic.js'), sb2, { filename: 'logic.js' });
  vm.runInContext(read('game/src/render.js'), sb2, { filename: 'render.js' });
  vm.runInContext(read('game/src/main.js'), sb2, { filename: 'main.js' });
  const app2 = sb2.window.GardenApp;
  check('fresh boot shows the title screen', app2.game.state.phase === 'title');
  for (const fn of listeners2.click || []) fn({ clientX: 640, clientY: 360 });
  check('title click starts the game', app2.game.state.phase === 'playing');
  for (const fn of listeners2.click || []) fn({ clientX: 196, clientY: 462 });
  check('title-free click picks up the key', app2.game.state.hasKey);
  for (const fn of listeners2.click || []) fn({ clientX: 52, clientY: 676 });
  check('inventory click selects the key', app2.game.state.selected === 'key');
  for (const fn of listeners2.keydown || []) fn({ key: 'Escape' });
  check('Esc deselects', app2.game.state.selected === null);
}

console.log(`\nclickthrough: ${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
