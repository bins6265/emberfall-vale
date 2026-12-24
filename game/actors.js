// Emberfall Vale 3D — actors.js
// The player character, named NPCs, animals and floating pickups.
'use strict';

// A small articulated low-poly figure: head, hat, torso, swinging arms/legs, backpack.
EV.makeFigure = function (opts) {
  opts = opts || {};
  var skin = opts.skin || 0xf2c49b, shirt = opts.shirt || 0x3a9e8f,
      pants = opts.pants || 0x4a5a8a, hat = opts.hat || 0xf2b84b;
  var g = new THREE.Group();
  var body = new THREE.Group(); body.position.y = 1.02; g.add(body);
  var torso = EV.box(0.78, 0.95, 0.46, shirt, 0, 0.48, 0); body.add(torso);
  var belt = EV.box(0.82, 0.18, 0.5, 0x7a4a26, 0, 0.06, 0); body.add(belt);
  var pack = EV.box(0.62, 0.78, 0.34, opts.pack || 0xc65b3a, 0, 0.52, -0.42); body.add(pack);
  var head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), EV.mat(skin));
  head.position.y = 1.32; head.castShadow = true; body.add(head);
  [-0.15, 0.15].forEach(function (dx) {
    var eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5),
      new THREE.MeshBasicMaterial({ color: 0x2a2118 }));
    eye.position.set(dx, 1.36, 0.39); body.add(eye);
  });
  var brim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.09, 14), EV.mat(hat));
  brim.position.y = 1.62; brim.castShadow = true; body.add(brim);
  var crown = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.42, 12), EV.mat(hat));
  crown.position.y = 1.85; crown.castShadow = true; body.add(crown);
  function limb(x, y, color, len, shoe) {
    var pivot = new THREE.Group(); pivot.position.set(x, y, 0);
    var seg = EV.box(0.26, len, 0.3, color, 0, -len / 2, 0); pivot.add(seg);
    if (shoe) pivot.add(EV.box(0.3, 0.18, 0.46, 0x5a3a22, 0, -len - 0.04, 0.07));
    else pivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), EV.mat(skin))).children;
    body.add(pivot); return pivot;
  }
  var armL = limb(-0.54, 0.86, shirt, 0.78), armR = limb(0.54, 0.86, shirt, 0.78);
  var legL = limb(-0.22, 0.02, pants, 0.92, true), legR = limb(0.22, 0.02, pants, 0.92, true);
  // Hands at the end of each arm.
  [armL, armR].forEach(function (arm) {
    var hand = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), EV.mat(skin));
    hand.position.y = -0.84; arm.add(hand);
  });
  g.userData = { body: body, armL: armL, armR: armR, legL: legL, legR: legR, phase: 0 };
  return g;
};

// Walk-cycle animation; speed 0 = idle breathing/bob.
EV.animateFigure = function (fig, speed, dt, t) {
  var u = fig.userData;
  u.phase += dt * (2.2 + speed * 1.55);
  var swing = Math.min(1, speed / 5) * 0.85;
  var s = Math.sin(u.phase) * swing;
  u.legL.rotation.x = s; u.legR.rotation.x = -s;
  u.armL.rotation.x = -s * 0.8; u.armR.rotation.x = s * 0.8;
  u.body.position.y = 1.02 + Math.abs(Math.cos(u.phase)) * 0.09 * Math.min(1, speed / 5)
    + Math.sin(t * 2.1) * 0.015;
  u.body.rotation.z = Math.sin(u.phase) * 0.04 * Math.min(1, speed / 5);
};

EV.npcDefs = [
  { name: 'Elder Momo', zh: '村长婆婆', x: 3.4, z: 41.5, shirt: 0x9b5aa8, hat: 0x6e3a8a, pants: 0x5a4a7a },
  { name: 'Smith Hammer', zh: '铁匠阿锤', x: -6.5, z: 50, shirt: 0xb84a3a, hat: 0x4a4238, pants: 0x3f3a33 },
  { name: 'Fisher Lan', zh: '渔夫阿澜', x: 152, z: 47, shirt: 0x3a7ca5, hat: 0xf2d492, pants: 0x2e5a7a },
  { name: 'Farmer Sun', zh: '农夫阿阳', x: -104, z: 104, shirt: 0x7ec850, hat: 0xf2b84b, pants: 0x6e5a34 },
  { name: 'Keeper Wren', zh: '守塔人小鹩', x: 130, z: -114, shirt: 0x4db3a8, hat: 0x2e7d6e, pants: 0x33555a }
];
EV.buildNPCs = function (scene) {
  EV.npcs = EV.npcDefs.map(function (d) {
    var fig = EV.makeFigure(d);
    fig.position.set(d.x, EV.walkHeight(d.x, d.z), d.z);
    fig.rotation.y = EV.rng() * 6.28;
    scene.add(fig);
    var label = EV.makeLabel(d.zh + ' ' + d.name, 0.62);
    label.position.set(d.x, EV.walkHeight(d.x, d.z) + 3.6, d.z);
    scene.add(label);
    return { def: d, fig: fig, home: { x: d.x, z: d.z }, wanderT: EV.rng() * 6, tx: d.x, tz: d.z };
  });
};

function makeSheep() {
  var g = new THREE.Group();
  var wool = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 8), EV.mat(0xfdf6ec));
  wool.position.y = 0.95; wool.scale.set(1.25, 0.9, 0.9); wool.castShadow = true; g.add(wool);
  var head = EV.box(0.45, 0.5, 0.6, 0x4a4238, 1.05, 1.0, 0); g.add(head);
  [[-0.55, -0.35], [0.55, -0.35], [-0.55, 0.35], [0.55, 0.35]].forEach(function (p) {
    g.add(EV.box(0.18, 0.7, 0.18, 0x4a4238, p[0], 0.35, p[1]));
  });
  return g;
}
function makeDeer() {
  var g = new THREE.Group();
  var body = EV.box(1.7, 0.85, 0.8, 0xb07a4a, 0, 1.25, 0); g.add(body);
  var neck = EV.box(0.4, 0.9, 0.42, 0xb07a4a, 0.95, 1.8, 0); neck.rotation.z = -0.5; g.add(neck);
  g.add(EV.box(0.62, 0.45, 0.45, 0xc08a56, 1.35, 2.3, 0));
  [-0.22, 0.22].forEach(function (dz) {
    var antler = EV.box(0.09, 0.85, 0.09, 0xe8dcc0, 1.25, 2.95, dz);
    antler.rotation.z = 0.35; g.add(antler);
  });
  [[-0.65, -0.28], [0.65, -0.28], [-0.65, 0.28], [0.65, 0.28]].forEach(function (p) {
    g.add(EV.box(0.16, 1.1, 0.16, 0x9a6a3e, p[0], 0.55, p[1]));
  });
  return g;
}
function makeRabbit() {
  var g = new THREE.Group();
  var body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 9, 7), EV.mat(0xf0e6da));
  body.position.y = 0.42; body.scale.set(1.2, 0.9, 0.9); body.castShadow = true; g.add(body);
  [-0.14, 0.14].forEach(function (dz) {
    var ear = EV.box(0.1, 0.62, 0.16, 0xf0e6da, 0.32, 1.0, dz);
    ear.rotation.z = -0.25; g.add(ear);
  });
  return g;
}
function makeDuck() {
  var g = new THREE.Group();
  var body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 9, 7), EV.mat(0xffffff));
  body.position.y = 0.3; body.scale.set(1.3, 0.8, 0.9); g.add(body);
  var head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 7), EV.mat(0x2e9e6e));
  head.position.set(0.62, 0.72, 0); g.add(head);
  g.add(EV.box(0.42, 0.12, 0.3, 0xf2a83d, 0.95, 0.66, 0));
  return g;
}
EV.buildAnimals = function (scene) {
  EV.animals = [];
  function add(kind, maker, x, z, range, speed) {
    var g = maker();
    g.position.set(x, EV.walkHeight(x, z), z);
    scene.add(g);
    EV.animals.push({ kind: kind, g: g, home: { x: x, z: z }, range: range,
      speed: speed, tx: x, tz: z, t: EV.rng() * 5, hop: EV.rng() * 6 });
  }
  for (var i = 0; i < 6; i++) add('sheep', makeSheep, -104 + EV.rng() * 22, 88 + EV.rng() * 18, 13, 1.1);
  for (var j = 0; j < 5; j++) add('deer', makeDeer, -70 + EV.rng() * 60, -80 + EV.rng() * 50, 26, 2.2);
  for (var k = 0; k < 8; k++) add('rabbit', makeRabbit, -30 + EV.rng() * 70, 60 + EV.rng() * 60, 16, 3.2);
  for (var d = 0; d < 5; d++) add('duck', makeDuck, 108 + EV.rng() * 36, 100 + EV.rng() * 36, 17, 1.4);
  // Butterflies: two fluttering wings on a wandering point.
  EV.butterflies = [];
  for (var b = 0; b < 12; b++) {
    var g = new THREE.Group();
    var col = [0xff8fab, 0xffd93d, 0x9b7ede, 0x5ec8d8][b % 4];
    [-1, 1].forEach(function (side) {
      var wing = new THREE.Mesh(new THREE.CircleGeometry(0.3, 7),
        new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
      wing.position.x = side * 0.3; wing.name = 'wing' + side; g.add(wing);
    });
    var bx = (EV.rng() - .5) * 260, bz = 20 + (EV.rng() - .5) * 260;
    g.position.set(bx, EV.groundHeight(bx, bz) + 2, bz);
    scene.add(g);
    EV.butterflies.push({ g: g, cx: bx, cz: bz, ph: EV.rng() * 20 });
  }
  // Birds circling the tower and windmill.
  EV.birds = [];
  for (var v = 0; v < 9; v++) {
    var bg = new THREE.Group();
    [-1, 1].forEach(function (side) {
      var wing = EV.box(1.15, 0.07, 0.42, 0x3a4a5e, side * 0.62, 0, 0);
      wing.name = 'wing' + side; bg.add(wing);
    });
    scene.add(bg);
    EV.birds.push({ g: bg, cx: v % 2 ? 138 : -96, cz: v % 2 ? -128 : -46,
      r: 22 + EV.rng() * 26, h: 34 + EV.rng() * 16, ph: EV.rng() * 20, sp: 0.14 + EV.rng() * 0.1 });
  }
};

// Pickups: 5 star shards at landmarks, 3 lost lanterns, coins along the roads.
EV.shardSpots = [
  { at: 'windmill', x: -96, z: -38 }, { at: 'arch', x: -44, z: -108 },
  { at: 'lake', x: 104, z: 96 }, { at: 'farm', x: -102, z: 110 },
  { at: 'falls', x: 34, z: -146 }
];
EV.lanternSpots = [{ x: -140, z: -24 }, { x: 64, z: 66 }, { x: 112, z: -64 }];
EV.buildPickups = function (scene) {
  EV.shards = EV.shardSpots.map(function (s) {
    var g = new THREE.Group();
    var y = EV.walkHeight(s.x, s.z);
    g.position.set(s.x, y + 2.1, s.z);
    var gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.85),
      new THREE.MeshPhongMaterial({ color: 0xffd23f, emissive: 0xa86e00, shininess: 140 }));
    gem.scale.y = 1.6; g.add(gem);
    var halo = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.09, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: .85 }));
    halo.rotation.x = Math.PI / 2.4; g.add(halo);
    var light = new THREE.PointLight(0xffc46b, 0.9, 17); g.add(light);
    scene.add(g);
    return { g: g, gem: gem, halo: halo, x: s.x, z: s.z, taken: false, baseY: y + 2.1 };
  });
  EV.lanterns = EV.lanternSpots.map(function (s) {
    var g = new THREE.Group();
    var y = EV.walkHeight(s.x, s.z);
    g.position.set(s.x, y + 1.7, s.z);
    var lamp = EV.box(0.8, 1.05, 0.8, 0xff9d5c, 0, 0, 0);
    lamp.material = new THREE.MeshBasicMaterial({ color: 0xffb36b }); g.add(lamp);
    g.add(EV.box(1.0, 0.18, 1.0, 0x8a3a2e, 0, 0.62, 0));
    g.add(new THREE.PointLight(0xff9d5c, 0.8, 14));
    scene.add(g);
    return { g: g, x: s.x, z: s.z, taken: false, baseY: y + 1.7 };
  });
  EV.coins = [];
  var coinGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.14, 16);
  var coinMat = new THREE.MeshPhongMaterial({ color: 0xffd23f, emissive: 0x8a6200, shininess: 150 });
  EV.roads.forEach(function (path) {
    for (var s = 0; s < path.length - 1; s++) {
      var a = path[s], b = path[s + 1];
      var len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (var d = 14; d < len; d += 17) {
        var t = d / len, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
        var coin = new THREE.Mesh(coinGeo, coinMat);
        coin.rotation.x = Math.PI / 2;
        coin.position.set(x, EV.walkHeight(x, z) + 1.15, z);
        scene.add(coin);
        EV.coins.push({ g: coin, x: x, z: z, taken: false, baseY: coin.position.y });
      }
    }
  });
};
