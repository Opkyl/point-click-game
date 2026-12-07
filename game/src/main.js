// The Clockwork Garden — browser bootstrap (browser only).
// Wires the canvas, the mouse/keyboard and the ?shot= screenshot presets to
// the pure logic in logic.js and the painting in render.js. Exposes
// window.GardenApp so a headless click-through test can drive the same
// handlers the player uses.

(function (global) {
  'use strict';

  var Garden = global.ClockworkGarden;
  var Render = global.ClockworkGardenRender;

  function queryParam(name) {
    try {
      return new URLSearchParams(global.location.search).get(name);
    } catch (e) {
      return null;
    }
  }

  function startApp(document, window) {
    var canvas = document.getElementById('game');
    var ctx = canvas.getContext('2d');
    var game = Garden.createGame({ now: function () { return Date.now(); } });
    var shot = queryParam('shot');
    var fixedTime = shot !== null;

    if (shot) {
      game.applyShot(shot);
    }

    function stagePoint(clientX, clientY) {
      var rect = canvas.getBoundingClientRect();
      return {
        x: (clientX - rect.left) * (Garden.STAGE_W / rect.width),
        y: (clientY - rect.top) * (Garden.STAGE_H / rect.height),
      };
    }

    function clickAt(x, y) {
      return game.clickAt(x, y);
    }

    function draw(timeMs) {
      Render.render(ctx, game, fixedTime ? 0 : timeMs);
    }

    function frame(timeMs) {
      draw(timeMs || 0);
      if (!fixedTime) window.requestAnimationFrame(frame);
    }

    canvas.addEventListener('click', function (ev) {
      var p = stagePoint(ev.clientX, ev.clientY);
      clickAt(p.x, p.y);
      draw(performance.now());
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        game.deselect();
        draw(performance.now());
      }
    });

    var app = {
      game: game,
      clickAt: clickAt,
      draw: draw,
      shot: shot,
    };
    window.GardenApp = app;

    if (fixedTime) {
      draw(0);
    } else {
      window.requestAnimationFrame(frame);
    }
    return app;
  }

  if (typeof document !== 'undefined' && typeof window !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () {
        startApp(document, window);
      });
    } else {
      startApp(document, window);
    }
  }

  global.ClockworkGardenMain = { startApp: startApp };
})(typeof globalThis !== 'undefined' ? globalThis : this);
