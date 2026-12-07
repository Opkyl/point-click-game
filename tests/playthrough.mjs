// The Clockwork Garden — headless play-through test (Node, stdlib only).
// Loads game/src/logic.js in a vm sandbox and drives the full puzzle chain
// plus the invalid actions. Run: `node tests/playthrough.mjs`
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const logicSrc = readFileSync(join(repo, 'game', 'src', 'logic.js'), 'utf8');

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

function freshGame() {
  const sandbox = { console };
  vm.createContext(sandbox);
  vm.runInContext(logicSrc, sandbox, { filename: 'logic.js' });
  let now = 1000;
  const game = sandbox.ClockworkGarden.createGame({ now: () => now });
  return { game, advance: (ms) => { now += ms; } };
}

// --- Full puzzle chain -------------------------------------------------
{
  const { game, advance } = freshGame();
  check('starts on the title screen', game.state.phase === 'title');
  game.clickAt(640, 360); // any click starts
  check('click starts the game', game.state.phase === 'playing');
  check('intro dialogue shown', game.state.dialogue.startsWith('Pip:'));

  game.clickHotspot('key');
  check('key picked up', game.state.hasKey && game.state.inventory.includes('key'));
  game.clickHotspot('can');
  check('can picked up', game.state.hasCan && game.state.inventory.join(',') === 'key,can');

  game.clickHotspot('sunflower');
  check('sunflower without can only hints', !game.state.watered && /water/.test(game.state.dialogue));
  game.selectItem('can');
  check('can selected', game.state.selected === 'can');
  game.clickHotspot('sunflower');
  check('watering blooms the sunflower', game.state.watered);
  check('sun-seed lands in inventory', game.state.hasSeed && game.state.inventory.includes('seed'));
  check('can deselected after use', game.state.selected === null);

  game.clickHotspot('fox');
  check('fox without seed stays put', !game.state.foxMoved && game.state.hasSeed);
  game.selectItem('seed');
  game.clickHotspot('fox');
  check('seed given, fox moves aside', game.state.foxMoved && !game.state.hasSeed);
  check('seed leaves inventory', !game.state.inventory.includes('seed'));

  game.clickHotspot('gate');
  check('gate without key only hints', !game.state.gateOpen && /crank/.test(game.state.dialogue));
  game.clickHotspot('crank');
  check('crank without key only hints', !game.state.gateOpen && /key/.test(game.state.dialogue));
  game.selectItem('key');
  advance(45000);
  game.clickHotspot('crank');
  check('key on crank opens the gate', game.state.gateOpen);
  check('phase is won', game.state.phase === 'won');
  check('score is in range', game.state.score >= 100 && game.state.score <= 500);
  check('win dialogue shown', /garden wakes/.test(game.state.dialogue));
  check('elapsed time tracked', game.elapsedMs() === 45000);

  game.clickAt(640, 360); // click on win screen restarts
  check('click on win screen restarts', game.state.phase === 'playing' && !game.state.hasKey);
}

// --- Invalid actions ---------------------------------------------------
{
  const { game } = freshGame();
  game.clickAt(640, 360);
  check('selecting an item not held fails', game.selectItem('key') === false);
  check('crank hidden before the fox moves', game.clickHotspot('crank') === false);
  game.clickHotspot('key');
  game.clickHotspot('can');
  game.selectItem('key');
  game.clickHotspot('sunflower');
  check('wrong item on sunflower does nothing', !game.state.watered && game.state.selected === 'key');
  game.selectItem('seed');
  check('selecting the seed before it exists fails', game.state.selected === 'key');
  game.clickAt(10, 10); // empty sky
  check('clicking empty space deselects', game.state.selected === null);
  game.clickHotspot('gate');
  check('gate click while playing only hints', game.state.phase === 'playing');
  game.deselect();
  check('deselect is safe when nothing is selected', game.state.selected === null);
}

// --- Shot presets ------------------------------------------------------
{
  const { game } = freshGame();
  game.applyShot('start');
  check('shot=start: fresh garden', game.state.phase === 'playing' && game.state.inventory.length === 0);
  game.applyShot('play');
  check('shot=play: key+can in inventory', game.state.inventory.join(',') === 'key,can');
  check('shot=play: sunflower still drooping', !game.state.watered);
  game.applyShot('puzzle');
  check('shot=puzzle: crank revealed, seed held', game.state.foxMoved && game.state.inventory.includes('seed'));
  game.applyShot('end');
  check('shot=end: gate open, win screen', game.state.gateOpen && game.state.phase === 'won');
  check('shot=end: score set', game.state.score === 470);
}

// --- Hotspot geometry --------------------------------------------------
{
  const { game } = freshGame();
  const sandbox = { console };
  vm.createContext(sandbox);
  vm.runInContext(logicSrc, sandbox, { filename: 'logic.js' });
  const spots = sandbox.ClockworkGarden.HOTSPOTS;
  check('six hotspots defined', spots.length === 6);
  game.clickAt(640, 360);
  game.clickAt(196, 462); // centre of the key hotspot
  check('clickAt on the key picks it up', game.state.hasKey);
  game.clickAt(1044, 540); // centre of the can hotspot
  check('clickAt on the can picks it up', game.state.hasCan);
  check('inventory slot click selects the key', game.clickAt(52, 676) === 'select:key');
}

console.log(`\nplaythrough: ${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
