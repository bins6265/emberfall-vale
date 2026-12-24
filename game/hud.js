// Emberfall Vale 3D — hud.js
// Minimap, full map, quest banner, dialogue, toasts and the clock.
'use strict';

EV.hud = {};
EV.initHud = function () {
  ['hp-fill', 'st-fill', 'c-shards', 'c-coins', 'c-lanterns', 'c-mode',
   'q-main', 'q-sub', 'clock', 'speedo', 'dialog', 'toast'].forEach(function (id) {
    EV.hud[id] = document.getElementById(id);
  });
  EV.hud.minimap = document.getElementById('minimap').getContext('2d');
  EV.hud.fullmap = document.getElementById('fullmap');
  EV.hud.fullCtx = document.getElementById('fullmap-canvas').getContext('2d');
  EV.toastTimer = 0;
};

EV.toast = function (msg) {
  EV.hud.toast.textContent = msg;
  EV.hud.toast.style.display = 'block';
  EV.toastTimer = 3.2;
};
EV.showDialog = function (d) {
  var el = EV.hud.dialog;
  el.querySelector('.who').textContent = d.who;
  el.querySelector('.text').textContent = d.text;
  el.style.display = 'block';
  EV.dialogTimer = 7;
};
EV.hideDialog = function () { EV.hud.dialog.style.display = 'none'; EV.dialogTimer = 0; };

// Paint the valley onto a 2D canvas: terrain tint, river, lake, roads,
// landmark icons, objective pulse and the player arrow.
EV.drawMap = function (g, size, detailed) {
  var S = size / 540;                       // world ±270 → canvas
  function X(x) { return (x + 270) * S; }
  function Y(z) { return (z + 270) * S; }
  var grad = g.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#7db85e'); grad.addColorStop(0.55, '#8fce62'); grad.addColorStop(1, '#6fae52');
  g.fillStyle = grad; g.fillRect(0, 0, size, size);
  // Hills shading.
  [[-96, -46, 62], [138, -128, 70], [34, -180, 76], [-190, -150, 90]].forEach(function (h) {
    var rg = g.createRadialGradient(X(h[0]), Y(h[1]), 2, X(h[0]), Y(h[1]), h[2] * S);
    rg.addColorStop(0, 'rgba(214,196,130,.75)'); rg.addColorStop(1, 'rgba(214,196,130,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(X(h[0]), Y(h[1]), h[2] * S, 0, 7); g.fill();
  });
  // River + lake.
  g.strokeStyle = '#3f9fd8'; g.lineWidth = Math.max(3, 17 * S); g.lineCap = 'round';
  g.beginPath();
  for (var z = -270; z <= 270; z += 14) {
    var px = X(EV.riverX(z)), py = Y(z);
    if (z === -270) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.stroke();
  g.fillStyle = '#3f9fd8';
  g.beginPath(); g.arc(X(126), Y(118), 46 * S, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.35)';
  g.beginPath(); g.arc(X(112), Y(104), 16 * S, 0, 7); g.fill();
  // Roads.
  g.strokeStyle = '#e6cf9a'; g.lineWidth = Math.max(1.6, 4.4 * S);
  EV.roads.forEach(function (path) {
    g.beginPath();
    path.forEach(function (p, i) { if (i === 0) g.moveTo(X(p[0]), Y(p[1])); else g.lineTo(X(p[0]), Y(p[1])); });
    g.stroke();
  });
  // Landmarks.
  g.textAlign = 'center'; g.textBaseline = 'middle';
  EV.landmarks.forEach(function (lm) {
    g.font = (detailed ? 21 : 13) + 'px sans-serif';
    g.fillText(lm.icon, X(lm.x), Y(lm.z));
    if (detailed) {
      g.font = '700 13px "PingFang SC","Microsoft YaHei",sans-serif';
      g.fillStyle = '#2c3a22';
      g.fillText(lm.zh + ' ' + lm.name, X(lm.x), Y(lm.z) + 19);
      g.fillStyle = '#000';
    }
  });
  // Untaken shards sparkle.
  EV.shards.forEach(function (s) {
    if (s.taken) return;
    g.font = (detailed ? 18 : 11) + 'px sans-serif';
    g.fillText('⭐', X(s.x), Y(s.z));
  });
  // Objective pulse ring.
  var obj = EV.objective();
  if (obj) {
    var r = (detailed ? 15 : 9) + Math.sin(performance.now() * 0.006) * 3;
    g.strokeStyle = '#ffd23f'; g.lineWidth = 3;
    g.beginPath(); g.arc(X(obj.x), Y(obj.z), r, 0, 7); g.stroke();
    g.fillStyle = '#ffd23f';
    g.beginPath(); g.arc(X(obj.x), Y(obj.z), 3.4, 0, 7); g.fill();
  }
  // Buggy marker when on foot.
  if (!EV.driving) {
    g.font = (detailed ? 19 : 12) + 'px sans-serif';
    g.fillText('🚗', X(EV.buggy.x), Y(EV.buggy.z));
  }
  // Player arrow.
  var px2 = X(EV.player.x), py2 = Y(EV.player.z);
  var ang = Math.atan2(Math.sin(EV.player.heading), -Math.cos(EV.player.heading));
  g.save(); g.translate(px2, py2); g.rotate(ang + Math.PI);
  g.fillStyle = '#ff5a3c'; g.strokeStyle = '#fff'; g.lineWidth = 2;
  var a = detailed ? 13 : 8.5;
  g.beginPath(); g.moveTo(0, -a); g.lineTo(a * 0.68, a * 0.85); g.lineTo(0, a * 0.4); g.lineTo(-a * 0.68, a * 0.85);
  g.closePath(); g.fill(); g.stroke(); g.restore();
  if (detailed) {
    // Compass + scale note.
    g.fillStyle = '#2c3a22'; g.font = '800 19px sans-serif';
    g.fillText('N ↑', size - 42, 30);
    g.font = '600 13px "PingFang SC",sans-serif'; g.textAlign = 'left';
    g.fillText('⭐ 星火碎片 · 🚗 星火小车 · 金圈 = 当前目标', 16, size - 18);
  }
};

EV.updateHud = function (dt) {
  var q = EV.quest, h = EV.hud;
  h['c-shards'].textContent = q.shards + '/5';
  h['c-coins'].textContent = q.coins;
  h['c-lanterns'].textContent = q.lanterns + '/3';
  h['c-mode'].textContent = EV.driving ? '🚗 驾驶中' : '🚶 步行';
  var qt = EV.questText();
  if (h['q-main'].textContent !== qt.main) {
    h['q-main'].textContent = qt.main;
    h['q-sub'].textContent = qt.sub;
  }
  h['st-fill'].style.width = Math.round(EV.player.stamina) + '%';
  h['hp-fill'].style.width = Math.round(EV.player.hp) + '%';
  var hour = EV.clock.hour;
  var hh = Math.floor(hour), mm = Math.floor((hour - hh) * 60);
  var phase = hour < 5 ? '🌙 夜晚' : hour < 8 ? '🌅 清晨' : hour < 17 ? '☀️ 白天' : hour < 19.5 ? '🌇 黄昏' : '🌙 夜晚';
  h.clock.textContent = phase + ' ' + (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm
    + ' · ' + (EV.weather.rain ? '🌧 雨' : '晴');
  if (EV.driving) {
    h.speedo.style.display = 'block';
    h.speedo.textContent = Math.abs(Math.round(EV.buggy.speed * 3.6)) + ' km/h';
  } else h.speedo.style.display = 'none';
  if (EV.toastTimer > 0) {
    EV.toastTimer -= dt;
    if (EV.toastTimer <= 0) h.toast.style.display = 'none';
  }
  if (EV.dialogTimer > 0) {
    EV.dialogTimer -= dt;
    if (EV.dialogTimer <= 0) EV.hideDialog();
  }
  EV.mapTick = (EV.mapTick || 0) + dt;
  if (EV.mapTick > 0.12) {
    EV.mapTick = 0;
    EV.drawMap(h.minimap, 176, false);
    if (h.fullmap.style.display === 'flex') EV.drawMap(h.fullCtx, 680, true);
  }
};

EV.toggleFullMap = function () {
  var el = EV.hud.fullmap;
  var open = el.style.display !== 'flex';
  el.style.display = open ? 'flex' : 'none';
  if (open) EV.drawMap(EV.hud.fullCtx, 680, true);
  return open;
};
