// The Clockwork Garden — pure game logic (no DOM, no canvas).
// A tiny point-and-click adventure: Pip the clockwork gardener must wake a
// sleeping garden before dusk. This file holds the whole puzzle chain as a
// state machine so it can be driven by the browser UI or by a headless test.
//
// Chain: take the brass key -> take the watering can -> water the sunflower
// (it blooms, drops a sun-seed) -> give the seed to the fox (it moves aside,
// revealing a crank) -> use the key on the crank -> the gate opens, the
// garden wakes, you win.
//
// This file assigns one global, ClockworkGarden, and imports nothing.

(function (global) {
  'use strict';

  // Logical canvas size. Every hotspot rect and every drawing in render.js
  // is laid out against this 1280x720 stage.
  var STAGE_W = 1280;
  var STAGE_H = 720;

  // Where the dialogue line sits and where the inventory strip sits.
  var DIALOGUE = { x: 24, y: 592, w: 1232, h: 48 };
  var INVENTORY = { x: 24, y: 648, slot: 56, gap: 12, slots: 3 };

  // Hotspots, in stage coordinates. The crank only answers once the fox has
  // moved aside; the gate always answers (with a hint while it is shut).
  var HOTSPOTS = [
    { id: 'key', label: 'brass key', x: 150, y: 438, w: 92, h: 52 },
    { id: 'can', label: 'watering can', x: 998, y: 498, w: 92, h: 82 },
    { id: 'sunflower', label: 'drooping sunflower', x: 468, y: 278, w: 134, h: 262 },
    { id: 'fox', label: 'sleeping fox', x: 858, y: 468, w: 164, h: 112 },
    { id: 'crank', label: 'garden crank', x: 1058, y: 418, w: 72, h: 92 },
    { id: 'gate', label: 'rusted garden gate', x: 1132, y: 198, w: 128, h: 362 },
  ];

  var ITEM_LABELS = {
    key: 'Brass key',
    can: 'Watering can',
    seed: 'Sun-seed',
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function nowDefault() {
    return Date.now();
  }

  // A fresh game. `opts.now` may supply the clock (tests pass a fake one).
  function createGame(opts) {
    opts = opts || {};
    var now = typeof opts.now === 'function' ? opts.now : nowDefault;

    var state = {
      phase: 'title', // 'title' | 'playing' | 'won'
      hasKey: false,
      hasCan: false,
      watered: false,
      hasSeed: false,
      foxMoved: false,
      gateOpen: false,
      inventory: [], // item ids, in pickup order
      selected: null, // item id, or null
      dialogue: 'Pip: The garden sleeps, and dusk is coming. I must wake it.',
      clicks: 0,
      startedAt: 0,
      wonAt: 0,
      score: 0,
    };

    function elapsedMs() {
      if (state.phase === 'won') return state.wonAt - state.startedAt;
      if (state.startedAt === 0) return 0;
      return now() - state.startedAt;
    }

    function computeScore() {
      // 500 base, -10 for every click past the six the chain needs,
      // -1 for every 5 seconds played. Never below 100.
      var extraClicks = Math.max(0, state.clicks - 6);
      var seconds = Math.floor(elapsedMs() / 1000);
      return Math.max(100, 500 - extraClicks * 10 - Math.floor(seconds / 5));
    }

    function say(text) {
      state.dialogue = text;
    }

    function take(item) {
      if (state.inventory.indexOf(item) === -1) state.inventory.push(item);
    }

    function drop(item) {
      var i = state.inventory.indexOf(item);
      if (i !== -1) state.inventory.splice(i, 1);
      if (state.selected === item) state.selected = null;
    }

    function start() {
      if (state.phase !== 'title') return false;
      state.phase = 'playing';
      state.startedAt = now();
      say('Pip: The garden sleeps, and dusk is coming. I must wake it.');
      return true;
    }

    function restart() {
      // Reset the same state object the methods close over: a fresh state
      // is built, then its fields are copied in place.
      var freshState = createGame({ now: now }).state;
      var keys = Object.keys(state);
      for (var i = 0; i < keys.length; i++) state[keys[i]] = freshState[keys[i]];
      state.phase = 'playing';
      state.startedAt = now();
    }

    function selectItem(item) {
      if (state.phase !== 'playing') return false;
      if (state.inventory.indexOf(item) === -1) return false;
      state.selected = state.selected === item ? null : item;
      return true;
    }

    function deselect() {
      state.selected = null;
    }

    // Which hotspots can be used right now (the key and the can vanish once
    // taken; the crank is hidden behind the fox until it moves).
    function activeHotspots() {
      return HOTSPOTS.filter(function (h) {
        if (h.id === 'key') return !state.hasKey;
        if (h.id === 'can') return !state.hasCan;
        if (h.id === 'crank') return state.foxMoved && !state.gateOpen;
        return true;
      });
    }

    function hotspotAt(x, y) {
      var list = activeHotspots();
      for (var i = 0; i < list.length; i++) {
        var h = list[i];
        if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h.id;
      }
      return null;
    }

    function inventorySlotAt(x, y) {
      if (y < INVENTORY.y || y > INVENTORY.y + INVENTORY.slot) return -1;
      for (var i = 0; i < INVENTORY.slots; i++) {
        var sx = INVENTORY.x + i * (INVENTORY.slot + INVENTORY.gap);
        if (x >= sx && x <= sx + INVENTORY.slot) return i;
      }
      return -1;
    }

    function clickHotspot(id) {
      if (state.phase !== 'playing') return false;
      state.clicks++;
      switch (id) {
        case 'key':
          if (state.hasKey) return false;
          state.hasKey = true;
          take('key');
          say('Pip: A brass key! It hums faintly, warm as sunlight.');
          return true;
        case 'can':
          if (state.hasCan) return false;
          state.hasCan = true;
          take('can');
          say('Pip: The watering can — still half full. Just what a thirsty garden needs.');
          return true;
        case 'sunflower':
          if (!state.watered) {
            if (state.selected === 'can') {
              state.watered = true;
              state.hasSeed = true;
              take('seed');
              deselect();
              say('Pip: Drink up! Oh — look, it blooms! A sun-seed, glowing like a tiny sun.');
              return true;
            }
            say('Pip: This sunflower is drooping. It needs water — where is my can?');
            return true;
          }
          say('Pip: It glows golden now. The garden is listening.');
          return true;
        case 'fox':
          if (!state.foxMoved) {
            if (state.selected === 'seed') {
              state.foxMoved = true;
              state.hasSeed = false;
              drop('seed');
              say('Pip: For you, friend. ...It trots aside! There is a crank behind it!');
              return true;
            }
            say('Pip: The fox sleeps on, curled around something. It looks hungry.');
            return true;
          }
          say('Pip: The fox watches me, tail wagging. Good luck, friend.');
          return true;
        case 'crank':
          if (!state.foxMoved || state.gateOpen) return false;
          if (state.selected === 'key') {
            state.gateOpen = true;
            state.phase = 'won';
            state.wonAt = now();
            state.score = computeScore();
            deselect();
            say('Pip: Click... whirr... the gate swings open! The garden wakes!');
            return true;
          }
          say('Pip: A rusted crank. It needs a key to turn — something brass-shaped.');
          return true;
        case 'gate':
          if (state.gateOpen) return false;
          say('Pip: The gate is rusted shut. The crank beside it might work — if I had a key.');
          return true;
        default:
          return false;
      }
    }

    // One click on the stage, in stage coordinates. Inventory clicks select
    // an item; hotspot clicks act; anywhere else just deselects.
    function clickAt(x, y) {
      if (state.phase === 'title') {
        start();
        return 'start';
      }
      if (state.phase === 'won') {
        restart();
        return 'restart';
      }
      var slot = inventorySlotAt(x, y);
      if (slot !== -1) {
        var item = state.inventory[slot];
        if (item) {
          selectItem(item);
          return 'select:' + item;
        }
        return 'empty-slot';
      }
      var hot = hotspotAt(x, y);
      if (hot) {
        clickHotspot(hot);
        return 'hotspot:' + hot;
      }
      deselect();
      return 'empty';
    }

    // A named scene for ?shot= screenshots: a fixed, deterministic state.
    // 'start'  fresh garden, nothing taken.
    // 'play'   key + can in hand, sunflower still drooping.
    // 'puzzle' sunflower bloomed, fox moved aside, crank revealed.
    // 'end'    gate open, garden awake, win screen.
    function applyShot(name) {
      state.phase = 'playing';
      state.startedAt = 0;
      state.clicks = name === 'end' ? 9 : name === 'puzzle' ? 7 : name === 'play' ? 2 : 0;
      state.hasKey = name !== 'start';
      state.hasCan = name !== 'start';
      state.watered = name === 'puzzle' || name === 'end';
      state.hasSeed = name === 'puzzle';
      state.foxMoved = name === 'puzzle' || name === 'end';
      state.gateOpen = name === 'end';
      state.inventory = [];
      if (state.hasKey) state.inventory.push('key');
      if (state.hasCan) state.inventory.push('can');
      if (state.hasSeed) state.inventory.push('seed');
      state.selected = null;
      if (name === 'start') {
        say('Pip: The garden sleeps, and dusk is coming. I must wake it.');
      } else if (name === 'play') {
        say('Pip: Key, can — now for that thirsty sunflower.');
      } else if (name === 'puzzle') {
        say('Pip: The fox trots aside! There is a crank behind it!');
      } else if (name === 'end') {
        state.phase = 'won';
        state.wonAt = 60000;
        state.startedAt = 0;
        state.score = 470;
        say('Pip: Click... whirr... the gate swings open! The garden wakes!');
      }
      return true;
    }

    function snapshot() {
      return clone(state);
    }

    return {
      state: state,
      start: start,
      restart: restart,
      selectItem: selectItem,
      deselect: deselect,
      clickHotspot: clickHotspot,
      clickAt: clickAt,
      applyShot: applyShot,
      activeHotspots: activeHotspots,
      hotspotAt: hotspotAt,
      elapsedMs: elapsedMs,
      computeScore: computeScore,
      snapshot: snapshot,
    };
  }

  global.ClockworkGarden = {
    createGame: createGame,
    STAGE_W: STAGE_W,
    STAGE_H: STAGE_H,
    DIALOGUE: DIALOGUE,
    INVENTORY: INVENTORY,
    HOTSPOTS: HOTSPOTS,
    ITEM_LABELS: ITEM_LABELS,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
