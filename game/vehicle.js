// Emberfall Vale 3D — vehicle.js
// The Ember Buggy: model, driving physics, headlights and dust.
'use strict';

EV.buildBuggy = function (scene) {
  var g = new THREE.Group();
  var paint = 0xe86a3a;
  var body = EV.box(2.0, 0.72, 3.9, paint, 0, 0.78, 0); g.add(body);
  var nose = EV.box(1.8, 0.5, 1.0, 0xf28c4b, 0, 0.68, 2.25); nose.rotation.x = 0.16; g.add(nose);
  var cabin = EV.box(1.78, 0.95, 1.9, 0xfff3dd, 0, 1.58, -0.35); g.add(cabin);
  var glass = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.62, 1.72),
    new THREE.MeshPhongMaterial({ color: 0x9fd8ef, shininess: 160, transparent: true, opacity: .8 }));
  glass.position.set(0, 1.68, -0.35); g.add(glass);
  var roof = EV.box(1.95, 0.18, 2.1, paint, 0, 2.14, -0.35); g.add(roof);
  // Roof rack with luggage and a lantern.
  g.add(EV.box(1.5, 0.1, 1.6, 0x7a4a26, 0, 2.3, -0.35));
  g.add(EV.box(0.95, 0.5, 0.8, 0x3a9e8f, -0.2, 2.6, -0.55));
  g.add(EV.box(0.7, 0.42, 0.65, 0xf2b84b, 0.42, 2.56, 0.05));
  var lantern = EV.box(0.42, 0.55, 0.42, 0xff9d5c, 0.78, 1.35, 1.95);
  lantern.material = new THREE.MeshBasicMaterial({ color: 0xffb36b }); g.add(lantern);
  // Star emblem on the hood.
  var star = new THREE.Mesh(new THREE.OctahedronGeometry(0.34),
    new THREE.MeshBasicMaterial({ color: 0xffd23f }));
  star.position.set(0, 1.28, 2.15); star.scale.y = 1.5; g.add(star);
  EV.buggyStar = star;
  // Wheels with hubcaps.
  EV.buggyWheels = [];
  [[-1.02, 1.42], [1.02, 1.42], [-1.02, -1.42], [1.02, -1.42]].forEach(function (p) {
    var wheel = new THREE.Group(); wheel.position.set(p[0], 0.52, p[1]);
    var tyre = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.42, 14), EV.mat(0x2e2a26));
    tyre.rotation.z = Math.PI / 2; tyre.castShadow = true; wheel.add(tyre);
    var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.46, 10), EV.mat(0xf2d492));
    hub.rotation.z = Math.PI / 2; wheel.add(hub);
    g.add(wheel); EV.buggyWheels.push(wheel);
  });
  // Headlights (spotlights, fade in at dusk/night).
  EV.headlights = [];
  [-0.62, 0.62].forEach(function (dx) {
    var lamp = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xfff2b8 }));
    lamp.position.set(dx, 0.92, 2.62); g.add(lamp);
    var spot = new THREE.SpotLight(0xffe2a0, 0, 55, 0.52, 0.55);
    spot.position.set(dx, 1.0, 2.6);
    spot.target.position.set(dx * 1.6, 0.2, 26);
    g.add(spot); g.add(spot.target);
    EV.headlights.push(spot);
  });
  var label = EV.makeLabel('🚗 星火小车 · 按 E 驾驶', 0.72);
  label.position.y = 4.1; g.add(label); EV.buggyLabel = label;
  g.position.set(7.5, EV.walkHeight(7.5, 37), 37);
  g.rotation.y = 2.45;
  scene.add(g);
  EV.buggy = { g: g, x: 7.5, z: 37, heading: 2.45, speed: 0, steer: 0 };
  // Dust puffs while driving fast.
  EV.dust = [];
  for (var i = 0; i < 26; i++) {
    var puff = new THREE.Mesh(new THREE.SphereGeometry(0.55, 7, 6),
      new THREE.MeshLambertMaterial({ color: 0xe8dcc0, transparent: true, opacity: 0 }));
    puff.visible = false; scene.add(puff);
    EV.dust.push({ m: puff, life: 0 });
  }
  EV.dustIdx = 0;
};

EV.updateBuggy = function (dt, input, driving) {
  var b = EV.buggy;
  if (driving) {
    var accel = input.forward ? 15 : (input.back ? -10 : 0);
    b.speed += accel * dt;
    b.speed -= b.speed * (input.forward || input.back ? 0.32 : 1.15) * dt;
    b.speed = Math.max(-9, Math.min(26, b.speed));
    var steerTarget = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    b.steer += (steerTarget * 0.62 - b.steer) * Math.min(1, dt * 7);
    if (Math.abs(b.speed) > 0.25)
      b.heading += b.steer * dt * Math.min(1, Math.abs(b.speed) / 7) * (b.speed > 0 ? 1 : -1) * 1.25;
    var nx = b.x + Math.sin(b.heading) * b.speed * dt;
    var nz = b.z + Math.cos(b.heading) * b.speed * dt;
    var moved = EV.tryMove(nx, nz, 1.7, true);
    if (moved) { b.x = moved.x; b.z = moved.z; }
    else b.speed *= 0.35;
  } else {
    b.speed *= Math.max(0, 1 - dt * 3);
  }
  var y = EV.walkHeight(b.x, b.z);
  var ahead = EV.walkHeight(b.x + Math.sin(b.heading) * 2.2, b.z + Math.cos(b.heading) * 2.2);
  var behind = EV.walkHeight(b.x - Math.sin(b.heading) * 2.2, b.z - Math.cos(b.heading) * 2.2);
  b.g.position.set(b.x, y + 0.06 + Math.abs(b.speed) * 0.0016 * Math.sin(performance.now() * 0.05), b.z);
  b.g.rotation.y = b.heading;
  b.g.rotation.x = -Math.atan2(ahead - behind, 4.4) * 0.85;
  b.g.rotation.z = -b.steer * Math.min(1, Math.abs(b.speed) / 20) * 0.07;
  EV.buggyWheels.forEach(function (w, i) {
    w.rotation.x += b.speed * dt / 0.52;
    if (i < 2) w.rotation.y = b.steer * 0.55;
  });
  EV.buggyStar.rotation.y += dt * 2.4;
  EV.buggyLabel.visible = !driving;
  // Dust from the rear wheels at speed.
  if (driving && Math.abs(b.speed) > 9 && Math.random() < 0.55) {
    var d = EV.dust[EV.dustIdx++ % EV.dust.length];
    d.m.position.set(b.x - Math.sin(b.heading) * 2.1 + (Math.random() - .5),
      y + 0.5, b.z - Math.cos(b.heading) * 2.1 + (Math.random() - .5));
    d.m.visible = true; d.life = 1;
  }
  EV.dust.forEach(function (d) {
    if (d.life <= 0) return;
    d.life -= dt * 1.5;
    d.m.material.opacity = Math.max(0, d.life) * 0.4;
    var s = 1 + (1 - d.life) * 2.2; d.m.scale.set(s, s * 0.7, s);
    d.m.position.y += dt * 1.1;
    if (d.life <= 0) d.m.visible = false;
  });
};
