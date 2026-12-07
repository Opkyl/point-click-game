// The Clockwork Garden — canvas painting (browser only).
// Everything is drawn with plain canvas shapes: no images, no network, no
// assets. render(ctx, game, timeMs) paints one frame of the garden at dusk
// from the logic state. `timeMs` drives the gentle pulsing of the hotspot
// markers; screenshot mode passes a fixed value so shots are deterministic.

(function (global) {
  'use strict';

  var W = 1280;
  var H = 720;

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function ellipse(ctx, x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function text(ctx, s, x, y, font, color, align) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }

  function drawSky(ctx, awake) {
    var g = ctx.createLinearGradient(0, 0, 0, 420);
    if (awake) {
      g.addColorStop(0, '#3a2a6e');
      g.addColorStop(0.55, '#c65f7a');
      g.addColorStop(1, '#f2a65e');
    } else {
      g.addColorStop(0, '#241a44');
      g.addColorStop(0.55, '#7a3a5e');
      g.addColorStop(1, '#e07840');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, 420);
    // Low sun.
    var sg = ctx.createRadialGradient(1050, 330, 8, 1050, 330, 130);
    sg.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
    sg.addColorStop(0.4, 'rgba(255, 190, 90, 0.55)');
    sg.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = sg;
    ctx.fillRect(900, 180, 300, 300);
    ctx.fillStyle = '#ffe9a8';
    ellipse(ctx, 1050, 330, 46, 46);
    // Stars.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    var stars = [[80, 60], [220, 110], [360, 50], [520, 90], [700, 45], [880, 80], [1180, 60], [150, 170], [640, 140], [990, 140]];
    for (var i = 0; i < stars.length; i++) ellipse(ctx, stars[i][0], stars[i][1], 2.2, 2.2);
    // Clouds.
    ctx.fillStyle = 'rgba(255, 205, 180, 0.28)';
    ellipse(ctx, 300, 150, 90, 22);
    ellipse(ctx, 350, 138, 70, 20);
    ellipse(ctx, 820, 110, 100, 24);
    ellipse(ctx, 880, 98, 70, 20);
    // Distant hills.
    ctx.fillStyle = '#3d2f55';
    ctx.beginPath();
    ctx.moveTo(0, 420);
    ctx.quadraticCurveTo(320, 330, 640, 400);
    ctx.quadraticCurveTo(960, 350, 1280, 410);
    ctx.lineTo(1280, 460);
    ctx.lineTo(0, 460);
    ctx.closePath();
    ctx.fill();
  }

  function drawGround(ctx) {
    var g = ctx.createLinearGradient(0, 400, 0, 720);
    g.addColorStop(0, '#4a7a3a');
    g.addColorStop(1, '#2e5226');
    ctx.fillStyle = g;
    ctx.fillRect(0, 400, W, 320);
    // Stone path.
    ctx.fillStyle = '#b8a888';
    ctx.beginPath();
    ctx.moveTo(560, 720);
    ctx.lineTo(620, 470);
    ctx.lineTo(700, 470);
    ctx.lineTo(780, 720);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(90, 70, 50, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(600, 560);
    ctx.lineTo(700, 560);
    ctx.moveTo(580, 640);
    ctx.lineTo(730, 640);
    ctx.stroke();
    // Grass tufts.
    ctx.strokeStyle = '#5d9448';
    ctx.lineWidth = 2;
    var tufts = [[60, 560], [180, 620], [380, 560], [880, 620], [1240, 580], [60, 680], [1150, 680], [420, 680]];
    for (var i = 0; i < tufts.length; i++) {
      var tx = tufts[i][0], ty = tufts[i][1];
      ctx.beginPath();
      ctx.moveTo(tx - 8, ty); ctx.lineTo(tx - 4, ty - 14); ctx.moveTo(tx, ty); ctx.lineTo(tx, ty - 16); ctx.moveTo(tx + 8, ty); ctx.lineTo(tx + 4, ty - 14);
      ctx.stroke();
    }
  }

  function drawFlowers(ctx, awake, t) {
    // Flower beds left and right of the path.
    var beds = [
      { x: 330, y: 540 }, { x: 390, y: 580 }, { x: 300, y: 620 },
      { x: 940, y: 560 }, { x: 990, y: 610 }, { x: 900, y: 640 },
    ];
    var colors = ['#ff7a9e', '#ffd166', '#c084fc', '#ff9e6e', '#7ee0c2'];
    for (var i = 0; i < beds.length; i++) {
      var b = beds[i];
      var sway = Math.sin(t / 900 + i) * 2;
      ctx.strokeStyle = '#3f7a30';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y + 16);
      ctx.quadraticCurveTo(b.x + sway, b.y, b.x + sway, b.y - 14);
      ctx.stroke();
      var petals = awake ? 8 : 5;
      ctx.fillStyle = colors[i % colors.length];
      for (var p = 0; p < petals; p++) {
        var a = (p / petals) * Math.PI * 2;
        ellipse(ctx, b.x + sway + Math.cos(a) * 9, b.y - 14 + Math.sin(a) * 9, 6, 6);
      }
      ctx.fillStyle = '#fff3b0';
      ellipse(ctx, b.x + sway, b.y - 14, 5, 5);
    }
  }

  function drawBenchAndKey(ctx, hasKey, t) {
    // Wooden bench, left side.
    ctx.fillStyle = '#6e4a2a';
    ctx.fillRect(90, 470, 220, 16);
    ctx.fillRect(100, 486, 14, 44);
    ctx.fillRect(286, 486, 14, 44);
    ctx.fillStyle = '#8a5f36';
    ctx.fillRect(90, 438, 220, 14);
    ctx.fillRect(100, 452, 12, 20);
    ctx.fillRect(288, 452, 12, 20);
    if (!hasKey) drawKeyIcon(ctx, 196, 462, 1, t);
  }

  function drawKeyIcon(ctx, cx, cy, scale, t) {
    var bob = t === 0 ? 0 : Math.sin(t / 500) * 2;
    ctx.save();
    ctx.translate(cx, cy + bob);
    ctx.scale(scale, scale);
    ctx.strokeStyle = '#ffd94a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(-12, 0, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-1, 0);
    ctx.lineTo(26, 0);
    ctx.moveTo(18, 0);
    ctx.lineTo(18, 9);
    ctx.moveTo(26, 0);
    ctx.lineTo(26, 9);
    ctx.stroke();
    ctx.restore();
  }

  function drawShedAndCan(ctx, hasCan, t) {
    // Garden shed, right side.
    ctx.fillStyle = '#7a4a30';
    ctx.fillRect(1000, 330, 210, 170);
    ctx.fillStyle = '#5e3620';
    ctx.beginPath();
    ctx.moveTo(985, 335);
    ctx.lineTo(1105, 280);
    ctx.lineTo(1225, 335);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a2415';
    ctx.fillRect(1075, 400, 60, 100);
    ctx.fillStyle = '#ffd94a';
    ellipse(ctx, 1128, 450, 4, 4);
    ctx.fillStyle = '#8a5f36';
    ctx.fillRect(1010, 470, 60, 10);
    if (!hasCan) drawCanIcon(ctx, 1044, 540, 1, t);
  }

  function drawCanIcon(ctx, cx, cy, scale, t) {
    var bob = t === 0 ? 0 : Math.sin(t / 500 + 1) * 2;
    ctx.save();
    ctx.translate(cx, cy + bob);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#5aa9c9';
    rr(ctx, -22, -18, 44, 34, 6);
    ctx.fill();
    ctx.strokeStyle = '#5aa9c9';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(22, -8);
    ctx.lineTo(40, -22);
    ctx.stroke();
    ctx.fillStyle = '#7cc4de';
    ellipse(ctx, 40, -24, 7, 5);
    ctx.strokeStyle = '#3d7f9c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-24, -2, 12, Math.PI * 0.6, Math.PI * 1.5);
    ctx.stroke();
    ctx.restore();
  }

  function drawSeedIcon(ctx, cx, cy, scale, t) {
    var bob = t === 0 ? 0 : Math.sin(t / 500 + 2) * 2;
    ctx.save();
    ctx.translate(cx, cy + bob);
    ctx.scale(scale, scale);
    var g = ctx.createRadialGradient(0, -4, 2, 0, 0, 16);
    g.addColorStop(0, '#fff3b0');
    g.addColorStop(1, '#f2a51e');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.quadraticCurveTo(13, -2, 8, 10);
    ctx.quadraticCurveTo(0, 17, -8, 10);
    ctx.quadraticCurveTo(-13, -2, 0, -16);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawSunflower(ctx, watered, t) {
    var x = 535, baseY = 540;
    ctx.strokeStyle = '#3f7a30';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x - 14, 440, x - 6, 360);
    ctx.stroke();
    // Leaves.
    ctx.fillStyle = '#4a8a38';
    ellipse(ctx, x - 26, 470, 22, 10);
    ellipse(ctx, x + 24, 420, 20, 9);
    var hx = x - 6, hy = 360;
    var droop = watered ? 0 : 0.9; // head hangs when thirsty, lifts when watered
    var headY = hy + droop * 26;
    var headX = hx + droop * 30;
    ctx.save();
    ctx.translate(headX, headY);
    var petals = watered ? 12 : 9;
    ctx.fillStyle = watered ? '#ffcf3d' : '#d9a83d';
    for (var p = 0; p < petals; p++) {
      var a = (p / petals) * Math.PI * 2;
      ellipse(ctx, Math.cos(a) * 34, Math.sin(a) * 34, 15, 15);
    }
    ctx.fillStyle = watered ? '#8a5a20' : '#6e4a1a';
    ellipse(ctx, 0, 0, 26, 26);
    ctx.fillStyle = '#5e3d14';
    var dots = [[-10, -6], [8, -10], [0, 4], [-4, 12], [12, 8]];
    for (var i = 0; i < dots.length; i++) ellipse(ctx, dots[i][0], dots[i][1], 3, 3);
    ctx.restore();
    if (watered) {
      // Golden glow once it blooms.
      var g = ctx.createRadialGradient(headX, headY, 10, headX, headY, 110);
      g.addColorStop(0, 'rgba(255, 215, 80, 0.35)');
      g.addColorStop(1, 'rgba(255, 215, 80, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(headX - 110, headY - 110, 220, 220);
    }
  }

  function drawFox(ctx, moved, t) {
    if (moved) {
      // Awake fox, sitting to the side, tail wagging.
      var wag = t === 0 ? 0 : Math.sin(t / 300) * 6;
      ctx.fillStyle = '#d96a2e';
      ctx.beginPath();
      ctx.ellipse(900, 545, 46, 26, 0.15 + wag * 0.01, 0, Math.PI * 2);
      ctx.fill();
      ellipse(ctx, 872, 512, 20, 24);
      ctx.beginPath();
      ctx.moveTo(858, 494); ctx.lineTo(852, 470); ctx.lineTo(868, 488); ctx.closePath();
      ctx.moveTo(884, 492); ctx.lineTo(890, 468); ctx.lineTo(896, 490); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff2e0';
      ellipse(ctx, 872, 528, 12, 10);
      ctx.fillStyle = '#2b1a10';
      ellipse(ctx, 866, 508, 3, 4);
      ellipse(ctx, 880, 508, 3, 4);
      ctx.fillStyle = '#d96a2e';
      ctx.beginPath();
      ctx.moveTo(936, 556);
      ctx.quadraticCurveTo(990, 540 + wag, 1000, 500);
      ctx.quadraticCurveTo(980, 560, 940, 568);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff2e0';
      ellipse(ctx, 996, 502, 8, 8);
      return;
    }
    // Sleeping fox, curled around the hidden crank.
    ctx.fillStyle = '#d96a2e';
    ctx.beginPath();
    ctx.ellipse(940, 545, 62, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c85a22';
    ctx.beginPath();
    ctx.moveTo(880, 540);
    ctx.quadraticCurveTo(850, 520, 872, 500);
    ctx.quadraticCurveTo(900, 510, 900, 540);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff2e0';
    ellipse(ctx, 992, 556, 12, 10);
    ctx.fillStyle = '#2b1a10';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('z', 868, 492);
    ctx.fillText('z', 852, 470);
    ctx.fillText('Z', 838, 444);
  }

  function drawGateAndCrank(ctx, gateOpen, foxMoved, t) {
    // Iron gate, far right. Swings open (drawn ajar) once the crank turns.
    ctx.save();
    ctx.translate(1196, 380);
    if (gateOpen) ctx.rotate(-0.5);
    ctx.strokeStyle = '#3a3a44';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-64, -180); ctx.lineTo(-64, 180);
    ctx.moveTo(64, -180); ctx.lineTo(64, 180);
    ctx.moveTo(-64, -180); ctx.lineTo(64, -180);
    ctx.moveTo(-64, 180); ctx.lineTo(64, 180);
    ctx.moveTo(-64, 0); ctx.lineTo(64, 0);
    ctx.lineWidth = 4;
    for (var i = -40; i <= 40; i += 26) {
      ctx.beginPath();
      ctx.moveTo(i, -180);
      ctx.lineTo(i, 180);
      ctx.stroke();
    }
    ctx.restore();
    // Gate posts.
    ctx.fillStyle = '#55555f';
    ctx.fillRect(1120, 190, 16, 372);
    ctx.fillRect(1252, 190, 16, 372);
    ellipse(ctx, 1128, 186, 12, 8);
    ellipse(ctx, 1260, 186, 12, 8);
    if (foxMoved && !gateOpen) {
      // The crank, revealed once the fox moves aside.
      var pulse = t === 0 ? 0 : Math.sin(t / 400) * 2;
      ctx.strokeStyle = '#8a6a2a';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(1094, 462 + pulse, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(1094, 462 + pulse);
      ctx.lineTo(1122, 440 + pulse);
      ctx.stroke();
      ctx.fillStyle = '#c9a227';
      ellipse(ctx, 1124, 438 + pulse, 7, 7);
    }
    if (gateOpen) {
      // Light spills through the open gate: the garden beyond is awake.
      var g = ctx.createLinearGradient(1130, 200, 1280, 560);
      g.addColorStop(0, 'rgba(255, 240, 170, 0.75)');
      g.addColorStop(1, 'rgba(255, 240, 170, 0.1)');
      ctx.fillStyle = g;
      ctx.fillRect(1136, 200, 118, 360);
    }
  }

  function drawPip(ctx, t) {
    // Pip, the little clockwork gardener, standing on the path.
    var x = 660, y = 520;
    var bob = t === 0 ? 0 : Math.sin(t / 600) * 2;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ellipse(ctx, x, y + 62, 42, 9);
    // Body: copper pot with rivets.
    var g = ctx.createLinearGradient(x - 30, y - 10, x + 30, y + 60);
    g.addColorStop(0, '#e8a34c');
    g.addColorStop(1, '#9c6224');
    ctx.fillStyle = g;
    rr(ctx, x - 30, y - 8, 60, 62, 14);
    ctx.fill();
    ctx.strokeStyle = '#7a4a18';
    ctx.lineWidth = 2;
    rr(ctx, x - 30, y - 8, 60, 62, 14);
    ctx.stroke();
    ctx.fillStyle = '#7a4a18';
    ellipse(ctx, x - 18, y + 8, 3, 3);
    ellipse(ctx, x + 18, y + 8, 3, 3);
    ellipse(ctx, x - 18, y + 40, 3, 3);
    ellipse(ctx, x + 18, y + 40, 3, 3);
    // Belly gauge.
    ctx.fillStyle = '#fdf6d8';
    ellipse(ctx, x, y + 24, 13, 13);
    ctx.strokeStyle = '#7a4a18';
    ctx.beginPath();
    ctx.moveTo(x, y + 24);
    ctx.lineTo(x + 8, y + 16);
    ctx.stroke();
    // Arms.
    ctx.strokeStyle = '#b07a30';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x - 30, y + 10); ctx.lineTo(x - 48, y + 30);
    ctx.moveTo(x + 30, y + 10); ctx.lineTo(x + 48, y + 26);
    ctx.stroke();
    ctx.fillStyle = '#d9a03c';
    ellipse(ctx, x - 50, y + 32, 6, 6);
    ellipse(ctx, x + 50, y + 28, 6, 6);
    // Head: brass dome.
    var hg = ctx.createLinearGradient(x - 26, y - 62, x + 26, y - 10);
    hg.addColorStop(0, '#f2c063');
    hg.addColorStop(1, '#b07a30');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(x, y - 22, 26, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x - 26, y - 24, 52, 16);
    // Antenna with glowing bulb.
    ctx.strokeStyle = '#8a6a2a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y - 48);
    ctx.lineTo(x, y - 64);
    ctx.stroke();
    ctx.fillStyle = t === 0 ? '#ffd94a' : '#ffe98a';
    ellipse(ctx, x, y - 68 + bob, 6, 6);
    // Eyes.
    ctx.fillStyle = '#2b1a10';
    ellipse(ctx, x - 10, y - 16, 4.5, 5.5);
    ellipse(ctx, x + 10, y - 16, 4.5, 5.5);
    ctx.fillStyle = '#fff3b0';
    ellipse(ctx, x - 9, y - 18, 1.6, 1.6);
    ellipse(ctx, x + 11, y - 18, 1.6, 1.6);
    // Smile.
    ctx.strokeStyle = '#2b1a10';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y - 8, 7, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    // Little wheels for feet.
    ctx.fillStyle = '#4a3a28';
    ellipse(ctx, x - 16, y + 60, 10, 7);
    ellipse(ctx, x + 16, y + 60, 10, 7);
    ctx.fillStyle = '#d9a03c';
    ellipse(ctx, x - 16, y + 60, 4, 4);
    ellipse(ctx, x + 16, y + 60, 4, 4);
  }

  function drawFireflies(ctx, awake, t) {
    if (!awake) return;
    ctx.fillStyle = 'rgba(255, 240, 150, 0.9)';
    for (var i = 0; i < 14; i++) {
      var fx = 120 + ((i * 173) % 1040) + Math.sin(t / 700 + i * 2) * 14;
      var fy = 430 + ((i * 97) % 180) + Math.cos(t / 900 + i) * 10;
      ellipse(ctx, fx, fy, 3, 3);
    }
  }

  function drawHotspotMarkers(ctx, game, t) {
    var list = game.activeHotspots();
    for (var i = 0; i < list.length; i++) {
      var h = list[i];
      var cx = h.x + h.w / 2, cy = h.y + h.h / 2;
      var pulse = t === 0 ? 0 : Math.sin(t / 450) * 3;
      ctx.strokeStyle = 'rgba(255, 217, 74, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(h.w, h.h) * 0.62 + pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 217, 74, 0.9)';
      text(ctx, '✦', cx, h.y - 16, 'bold 20px Georgia, serif', 'rgba(255, 217, 74, 0.95)', 'center');
    }
  }

  function wrapLines(ctx, s, maxWidth) {
    var words = s.split(' ');
    var lines = [];
    var cur = '';
    for (var i = 0; i < words.length; i++) {
      var next = cur === '' ? words[i] : cur + ' ' + words[i];
      if (ctx.measureText(next).width > maxWidth && cur !== '') {
        lines.push(cur);
        cur = words[i];
      } else {
        cur = next;
      }
    }
    if (cur !== '') lines.push(cur);
    return lines;
  }

  function drawDialogue(ctx, dialogue) {
    var d = global.ClockworkGarden.DIALOGUE;
    ctx.fillStyle = 'rgba(20, 14, 32, 0.82)';
    rr(ctx, d.x, d.y, d.w, d.h, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 217, 74, 0.5)';
    ctx.lineWidth = 1.5;
    rr(ctx, d.x, d.y, d.w, d.h, 10);
    ctx.stroke();
    ctx.font = '18px Georgia, serif';
    var lines = wrapLines(ctx, dialogue, d.w - 32);
    var line = lines[0] || '';
    ctx.fillStyle = '#fdf6d8';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(line, d.x + 16, d.y + d.h / 2);
  }

  function drawInventory(ctx, game) {
    var inv = global.ClockworkGarden.INVENTORY;
    var labels = global.ClockworkGarden.ITEM_LABELS;
    ctx.fillStyle = 'rgba(20, 14, 32, 0.82)';
    rr(ctx, inv.x - 8, inv.y - 8, inv.slots * (inv.slot + inv.gap) + 8, inv.slot + 16, 10);
    ctx.fill();
    for (var i = 0; i < inv.slots; i++) {
      var sx = inv.x + i * (inv.slot + inv.gap);
      var sy = inv.y;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      rr(ctx, sx, sy, inv.slot, inv.slot, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 1.5;
      rr(ctx, sx, sy, inv.slot, inv.slot, 8);
      ctx.stroke();
      var item = game.state.inventory[i];
      if (item) {
        if (item === 'key') drawKeyIcon(ctx, sx + 28, sy + 28, 0.9, 0);
        if (item === 'can') drawCanIcon(ctx, sx + 28, sy + 28, 0.8, 0);
        if (item === 'seed') drawSeedIcon(ctx, sx + 28, sy + 28, 0.9, 0);
        if (game.state.selected === item) {
          ctx.strokeStyle = '#ffd94a';
          ctx.lineWidth = 3;
          rr(ctx, sx - 2, sy - 2, inv.slot + 4, inv.slot + 4, 9);
          ctx.stroke();
        }
      }
    }
    text(ctx, 'Inventory — click an item, then click where to use it', inv.x + inv.slots * (inv.slot + inv.gap) + 24, inv.y + inv.slot / 2, '15px Georgia, serif', 'rgba(253, 246, 216, 0.75)', 'left');
  }

  function drawTitle(ctx, t) {
    ctx.fillStyle = 'rgba(16, 10, 28, 0.72)';
    ctx.fillRect(0, 0, W, H);
    var glow = t === 0 ? 0 : Math.sin(t / 700) * 6;
    text(ctx, 'The Clockwork Garden', W / 2, 250 + glow * 0.2, 'bold 64px Georgia, serif', '#ffd94a', 'center');
    text(ctx, 'A tiny point-and-click adventure', W / 2, 320, 'italic 24px Georgia, serif', '#fdf6d8', 'center');
    text(ctx, 'Pip the clockwork gardener must wake a sleeping garden before dusk.', W / 2, 380, '20px Georgia, serif', '#e8dcc0', 'center');
    text(ctx, 'Click the glowing ✦ spots. Pick things up, then click an item in', W / 2, 420, '18px Georgia, serif', '#cbbd9e', 'center');
    text(ctx, 'your inventory and click where to use it. Esc deselects.', W / 2, 448, '18px Georgia, serif', '#cbbd9e', 'center');
    text(ctx, '— click anywhere to begin —', W / 2, 520, 'bold 22px Georgia, serif', '#ffd94a', 'center');
  }

  function drawWin(ctx, game, t) {
    ctx.fillStyle = 'rgba(16, 10, 28, 0.66)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'The Garden Wakes!', W / 2, 250, 'bold 60px Georgia, serif', '#ffd94a', 'center');
    text(ctx, 'The gate swings open. Sunflowers glow, the fox wags its tail,', W / 2, 320, '22px Georgia, serif', '#fdf6d8', 'center');
    text(ctx, 'and the whole garden hums awake just before dusk.', W / 2, 352, '22px Georgia, serif', '#fdf6d8', 'center');
    var secs = Math.floor(game.elapsedMs() / 1000);
    var mm = String(Math.floor(secs / 60));
    var ss = String(secs % 60).padStart(2, '0');
    text(ctx, 'Score: ' + game.state.score + '   •   Time: ' + mm + ':' + ss + '   •   Clicks: ' + game.state.clicks, W / 2, 420, 'bold 24px Georgia, serif', '#fdf6d8', 'center');
    text(ctx, '— click anywhere to play again —', W / 2, 500, 'bold 22px Georgia, serif', '#ffd94a', 'center');
  }

  function render(ctx, game, timeMs) {
    var s = game.state;
    var awake = s.gateOpen || s.phase === 'won';
    drawSky(ctx, awake);
    drawGround(ctx);
    drawFlowers(ctx, awake, timeMs);
    drawBenchAndKey(ctx, s.hasKey, timeMs);
    drawShedAndCan(ctx, s.hasCan, timeMs);
    drawSunflower(ctx, s.watered, timeMs);
    drawFox(ctx, s.foxMoved, timeMs);
    drawGateAndCrank(ctx, s.gateOpen, s.foxMoved, timeMs);
    drawPip(ctx, timeMs);
    drawFireflies(ctx, awake, timeMs);
    if (s.phase === 'playing') drawHotspotMarkers(ctx, game, timeMs);
    drawDialogue(ctx, s.dialogue);
    drawInventory(ctx, game);
    if (s.phase === 'title') drawTitle(ctx, timeMs);
    if (s.phase === 'won') drawWin(ctx, game, timeMs);
  }

  global.ClockworkGardenRender = { render: render };
})(typeof globalThis !== 'undefined' ? globalThis : this);
