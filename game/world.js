// Emberfall Vale 3D — world.js
// Terrain, sky, water, roads, buildings and landmarks of the low-poly valley.
'use strict';
var EV = EV || {};
EV.WORLD = 520;                 // playable square, metres
EV.landmarks = [
  { id: 'village',  name: 'Ember Village',   zh: '星火村',   x: 0,    z: 46,   icon: '🏠' },
  { id: 'windmill', name: 'Windmill Hill',   zh: '风车山',   x: -96,  z: -46,  icon: '🌬' },
  { id: 'bridge',   name: 'Stone Bridge',    zh: '石桥',     x: 72,   z: 18,   icon: '🌉' },
  { id: 'arch',     name: 'Ancient Arch',    zh: '古石门',   x: -44,  z: -116, icon: '⛩' },
  { id: 'lake',     name: 'Mirror Lake',     zh: '镜湖',     x: 126,  z: 118,  icon: '💧' },
  { id: 'farm',     name: 'Sunny Farm',      zh: '向阳农场', x: -116, z: 96,   icon: '🌻' },
  { id: 'dock',     name: 'Lantern Dock',    zh: '灯笼码头', x: 158,  z: 52,   icon: '🏮' },
  { id: 'tower',    name: 'Crystal Tower',   zh: '水晶塔',   x: 138,  z: -128, icon: '🔮' },
  { id: 'falls',    name: 'Rainbow Falls',   zh: '彩虹瀑布', x: 34,   z: -158, icon: '🌈' },
  { id: 'shrooms',  name: 'Mushroom Grove',  zh: '蘑菇林',   x: -152, z: -14,  icon: '🍄' }
];
EV.landmark = function (id) {
  for (var i = 0; i < EV.landmarks.length; i++) if (EV.landmarks[i].id === id) return EV.landmarks[i];
  return null;
};

// Deterministic pseudo-random so the valley is the same every visit.
EV.rng = (function () {
  var s = 20261224;
  return function () { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
})();

function smoothstep(a, b, x) {
  var t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
function hill(x, z, cx, cz, r, h) {
  var d = Math.hypot(x - cx, z - cz) / r;
  return d >= 1 ? 0 : h * Math.pow(Math.cos(d * Math.PI / 2), 1.6);
}

// River runs north-south at x≈72 with a gentle S-curve; lake sits south-east.
EV.riverX = function (z) { return 72 + Math.sin(z * 0.012) * 16; };
EV.groundHeight = function (x, z) {
  var h = 1.6 * Math.sin(x * 0.018) * Math.cos(z * 0.015)
        + 1.1 * Math.sin(x * 0.045 + 2.0) * Math.sin(z * 0.04);
  h += hill(x, z, -96, -46, 78, 17);          // Windmill Hill
  h += hill(x, z, 138, -128, 88, 21);         // Crystal Tower hill
  h += hill(x, z, 34, -190, 95, 26);          // falls cliff
  h += hill(x, z, -190, -150, 120, 30);       // north-west shoulder
  h += hill(x, z, 210, 190, 130, 24);         // south-east shoulder
  var edge = Math.max(Math.abs(x), Math.abs(z));
  h += smoothstep(215, 265, edge) * 34;       // rim mountains
  // Flatten the village green and farmyard.
  var dv = Math.hypot(x, z - 46);
  h = h * smoothstep(18, 52, dv) + 1.5 * (1 - smoothstep(18, 52, dv));
  var df = Math.hypot(x + 116, z - 96);
  h = h * smoothstep(16, 44, df) + 1.6 * (1 - smoothstep(16, 44, df));
  // Carve the river channel and the lake basin below water level (y=0.55).
  var dr = Math.abs(x - EV.riverX(z));
  h -= (1 - smoothstep(6, 17, dr)) * 4.6;
  var dl = Math.hypot(x - 126, z - 118);
  h -= (1 - smoothstep(26, 52, dl)) * 5.2;
  return h;
};
EV.WATER_Y = 0.55;
EV.bridgeDeckY = function (x) {               // arched stone bridge over the river at z=18
  var t = (x - 46) / 52;                       // deck spans x 46..98
  return 2.1 + Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) * 2.6;
};
EV.walkHeight = function (x, z) {
  if (Math.abs(z - 18) < 4.6 && x > 44 && x < 100) return Math.max(EV.groundHeight(x, z), EV.bridgeDeckY(x));
  return EV.groundHeight(x, z);
};

function mat(color, opts) {
  var m = new THREE.MeshLambertMaterial({ color: color });
  if (opts) for (var k in opts) m[k] = opts[k];
  return m;
}
EV.mat = mat;
function box(w, h, d, color, x, y, z, ry) {
  var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.position.set(x || 0, y || 0, z || 0);
  if (ry) m.rotation.y = ry;
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
EV.box = box;

EV.makeLabel = function (text, scale, color) {
  var c = document.createElement('canvas'); c.width = 512; c.height = 96;
  var g = c.getContext('2d');
  g.font = '700 40px "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 7; g.shadowOffsetY = 2;
  g.fillStyle = color || '#fff6e0';
  g.fillText(text, 256, 50);
  var tex = new THREE.CanvasTexture(c);
  var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.scale.set(9.5 * (scale || 1), 1.8 * (scale || 1), 1);
  return sp;
};

EV.buildTerrain = function (scene) {
  var size = 560, seg = 150;
  var geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  var pos = geo.attributes.position;
  var colors = new Float32Array(pos.count * 3);
  var cGrassA = new THREE.Color(0x4f9e3e), cGrassB = new THREE.Color(0x74c24e),
      cDry = new THREE.Color(0xc9c26a), cSand = new THREE.Color(0xe8d193),
      cRock = new THREE.Color(0x8a8578), cSnow = new THREE.Color(0xf4f8ff),
      cBed = new THREE.Color(0x9a8a5f), tmp = new THREE.Color();
  for (var i = 0; i < pos.count; i++) {
    var x = pos.getX(i), z = pos.getZ(i);
    var h = EV.groundHeight(x, z);
    pos.setY(i, h);
    var n = 0.5 + 0.5 * Math.sin(x * 0.35 + Math.sin(z * 0.3) * 3.0) * Math.cos(z * 0.31);
    tmp.copy(cGrassA).lerp(cGrassB, n);
    if (h > 9) tmp.lerp(cDry, smoothstep(9, 18, h) * 0.65);
    if (h > 17) tmp.lerp(cRock, smoothstep(17, 27, h));
    if (h > 30) tmp.lerp(cSnow, smoothstep(30, 40, h));
    if (h < 0.85) tmp.lerp(cSand, smoothstep(0.85, 0.58, h));
    if (h < EV.WATER_Y) tmp.lerp(cBed, 0.7);
    colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  var ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  ground.receiveShadow = true;
  scene.add(ground);
};

EV.buildWater = function (scene) {
  var waterMat = new THREE.MeshPhongMaterial({
    color: 0x2e8fc7, transparent: true, opacity: 0.78, shininess: 160,
    specular: 0xbfe8ff
  });
  EV.waterMat = waterMat;
  // River ribbon following the S-curve.
  var pts = [];
  for (var z = -270; z <= 270; z += 10) pts.push(new THREE.Vector3(EV.riverX(z), EV.WATER_Y, z));
  var riverGeo = new THREE.BufferGeometry();
  var verts = [], idx = [];
  pts.forEach(function (p, i) {
    verts.push(p.x - 11, p.y, p.z, p.x + 11, p.y, p.z);
    if (i > 0) { var a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  });
  riverGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  riverGeo.setIndex(idx); riverGeo.computeVertexNormals();
  scene.add(new THREE.Mesh(riverGeo, waterMat));
  var lake = new THREE.Mesh(new THREE.CircleGeometry(47, 40), waterMat);
  lake.rotation.x = -Math.PI / 2; lake.position.set(126, EV.WATER_Y, 118);
  scene.add(lake);
  // Lily pads and reeds on the lake.
  for (var i = 0; i < 26; i++) {
    var a = EV.rng() * Math.PI * 2, r = 8 + EV.rng() * 34;
    var pad = new THREE.Mesh(new THREE.CircleGeometry(0.9 + EV.rng(), 8), mat(0x3f9e4d));
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(126 + Math.cos(a) * r, EV.WATER_Y + 0.04, 118 + Math.sin(a) * r);
    scene.add(pad);
  }
};

// Dirt roads: ribbons draped over the terrain between landmarks.
EV.roads = [
  [[0, 46], [30, 34], [46, 18], [98, 18], [124, -30], [138, -128]],   // village→bridge→tower
  [[0, 46], [-40, 10], [-76, -28], [-96, -46]],                        // village→windmill
  [[0, 46], [-52, 74], [-116, 96]],                                    // village→farm
  [[98, 18], [132, 34], [158, 52]],                                    // bridge→dock
  [[0, 46], [-24, -40], [-44, -116]],                                  // village→arch
  [[-96, -46], [-128, -30], [-152, -14]]                               // windmill→shrooms
];
EV.buildRoads = function (scene) {
  var roadMat = mat(0xd9bd85);
  EV.roads.forEach(function (path) {
    for (var s = 0; s < path.length - 1; s++) {
      var a = path[s], b = path[s + 1];
      var len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      var steps = Math.ceil(len / 4);
      for (var i = 0; i < steps; i++) {
        var t0 = i / steps, t1 = (i + 1) / steps;
        var x0 = a[0] + (b[0] - a[0]) * t0, z0 = a[1] + (b[1] - a[1]) * t0;
        var x1 = a[0] + (b[0] - a[0]) * t1, z1 = a[1] + (b[1] - a[1]) * t1;
        if (Math.abs(z0 - 18) < 6 && x0 > 44 && x0 < 100) continue;    // bridge deck covers this
        var segLen = Math.hypot(x1 - x0, z1 - z0) + 0.4;
        var m = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.14, segLen), roadMat);
        var mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
        m.position.set(mx, EV.groundHeight(mx, mz) + 0.1, mz);
        m.rotation.y = Math.atan2(x1 - x0, z1 - z0);
        m.rotation.x = Math.atan2(EV.groundHeight(x0, z0) - EV.groundHeight(x1, z1), segLen) * Math.cos(m.rotation.y);
        m.receiveShadow = true;
        scene.add(m);
      }
    }
  });
};

EV.colliders = [];   // {x,z,r} circles the player/car cannot enter
function addCollider(x, z, r) { EV.colliders.push({ x: x, z: z, r: r }); }

function makeHouse(x, z, ry, wall, roof) {
  var g = new THREE.Group();
  var y = EV.groundHeight(x, z);
  g.position.set(x, y, z); g.rotation.y = ry;
  g.add(box(7, 4.4, 6, wall, 0, 2.2, 0));
  var roofMesh = new THREE.Mesh(new THREE.ConeGeometry(5.6, 3.2, 4), mat(roof));
  roofMesh.position.y = 6.0; roofMesh.rotation.y = Math.PI / 4;
  roofMesh.scale.set(1.18, 1, 1.0); roofMesh.castShadow = true;
  g.add(roofMesh);
  g.add(box(1.3, 2.4, 0.18, 0x7a4a26, 0, 1.2, 3.05));                    // door
  var winMat = new THREE.MeshBasicMaterial({ color: 0xffd98a });
  [[-2.1, 2.6], [2.1, 2.6]].forEach(function (w) {
    var win = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), winMat);
    win.position.set(w[0], w[1], 3.03); g.add(win);
    var frame = box(1.35, 0.14, 0.1, 0xffffff, w[0], w[1] - 0.68, 3.05); g.add(frame);
    var flowers = box(1.2, 0.34, 0.4, 0xe86a92, w[0], w[1] - 0.95, 3.2); g.add(flowers);
  });
  g.add(box(0.8, 1.8, 0.8, 0x9a8f85, 2.2, 6.4, -1));                     // chimney
  addCollider(x, z, 4.6);
  return g;
}

EV.buildVillage = function (scene) {
  var walls = [0xfff3dd, 0xffe9c9, 0xfdf6ec, 0xffe4d6, 0xf3ead8, 0xfff0f0, 0xeef3e4, 0xfff6da];
  var roofs = [0xc65b3a, 0x3a7ca5, 0xd9a441, 0xb84a6e, 0x5b8c5a, 0x8a5aa8, 0xc65b3a, 0x3a7ca5];
  var spots = [[-14, 32, .5], [13, 30, -.6], [-17, 52, 1.2], [16, 54, -1.1],
               [-9, 66, 3.0], [10, 68, 2.7], [-24, 42, 1.57], [24, 44, -1.57]];
  spots.forEach(function (s, i) { scene.add(makeHouse(s[0], s[1], s[2], walls[i], roofs[i])); });
  // Fountain plaza.
  var fy = EV.groundHeight(0, 46);
  var basin = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.8, 1.0, 18), mat(0xb9c4c9));
  basin.position.set(0, fy + 0.5, 46); basin.castShadow = true; scene.add(basin);
  var pool = new THREE.Mesh(new THREE.CircleGeometry(4.0, 18),
    new THREE.MeshPhongMaterial({ color: 0x4db3e8, transparent: true, opacity: .85, shininess: 180 }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(0, fy + 1.02, 46); scene.add(pool);
  var spire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.55, 2.6, 8), mat(0xd7dee2));
  spire.position.set(0, fy + 2.2, 46); scene.add(spire);
  var orb = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 12),
    new THREE.MeshBasicMaterial({ color: 0xffc46b }));
  orb.position.set(0, fy + 3.9, 46); scene.add(orb); EV.fountainOrb = orb;
  addCollider(0, 46, 5.2);
  // Market stalls with striped awnings + bunting poles.
  [[-8, 40, .4], [8.5, 41, -.4], [-7, 55, 2.6]].forEach(function (s, i) {
    var g = new THREE.Group();
    g.position.set(s[0], EV.groundHeight(s[0], s[1]), s[1]); g.rotation.y = s[2];
    g.add(box(3.6, 1.1, 1.8, 0xa9743f, 0, 0.85, 0));
    var awn = box(4.1, 0.16, 2.6, [0xe86a5a, 0x4db3a8, 0xf2b84b][i], 0, 2.75, 0);
    awn.rotation.x = 0.22; g.add(awn);
    [[-1.7, -0.9], [1.7, -0.9], [-1.7, 0.9], [1.7, 0.9]].forEach(function (p) {
      g.add(box(0.16, 2.7, 0.16, 0x7a4a26, p[0], 1.35, p[1]));
    });
    for (var k = 0; k < 5; k++)
      g.add(box(0.5, 0.5, 0.5, [0xff8c42, 0xffd23f, 0xef476f, 0x8fd35f, 0xff6b6b][k], -1.4 + k * 0.7, 1.65, 0.2));
    scene.add(g); addCollider(s[0], s[1], 2.3);
  });
  EV.lampPosts = [];
  [[-6, 36], [6, 36], [-6, 58], [6, 58], [0, 30]].forEach(function (p) {
    var g = new THREE.Group();
    var y = EV.groundHeight(p[0], p[1]);
    g.position.set(p[0], y, p[1]);
    g.add(box(0.22, 3.6, 0.22, 0x4a4238, 0, 1.8, 0));
    var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffe2a0 }));
    bulb.position.y = 3.85; g.add(bulb);
    EV.lampPosts.push(bulb);
    scene.add(g);
  });
  var label = EV.makeLabel('🏠 Ember Village 星火村', 1.15);
  label.position.set(0, fy + 13, 46); scene.add(label);
};

EV.buildLandmarks = function (scene) {
  // Windmill with rotating sails.
  (function () {
    var x = -96, z = -46, y = EV.groundHeight(x, z);
    var g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = 0.7;
    var tower = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.8, 13, 10), mat(0xf3ead8));
    tower.position.y = 6.5; tower.castShadow = true; g.add(tower);
    var cap = new THREE.Mesh(new THREE.ConeGeometry(3.4, 3.4, 10), mat(0xc65b3a));
    cap.position.y = 14.6; cap.castShadow = true; g.add(cap);
    g.add(box(1.4, 2.6, 0.2, 0x7a4a26, 0, 1.3, 3.55));
    var sails = new THREE.Group(); sails.position.set(0, 12.4, 3.4);
    for (var i = 0; i < 4; i++) {
      var arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 2;
      var blade = box(1.5, 6.4, 0.12, 0xfff6e0, 0.85, 3.6, 0);
      arm.add(blade); sails.add(arm);
    }
    var hub = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), mat(0x7a4a26));
    sails.add(hub); g.add(sails); EV.windmillSails = sails;
    scene.add(g); addCollider(x, z, 4.4);
    var l = EV.makeLabel('🌬 Windmill Hill 风车山'); l.position.set(x, y + 19, z); scene.add(l);
  })();
  // Stone bridge: arched deck, parapets, piers, lamps.
  (function () {
    var g = new THREE.Group();
    for (var x = 46; x <= 98; x += 4) {
      var y = EV.bridgeDeckY(x);
      var seg = box(4.3, 0.9, 8.6, 0xb9b2a4, x, y - 0.45, 18);
      seg.rotation.z = Math.atan2(EV.bridgeDeckY(x + 2) - EV.bridgeDeckY(x - 2), 4);
      g.add(seg);
      [-4.0, 4.0].forEach(function (dz) {
        var rail = box(4.3, 0.85, 0.5, 0xa39a88, x, y + 0.42, 18 + dz);
        rail.rotation.z = seg.rotation.z; g.add(rail);
      });
    }
    [56, 72, 88].forEach(function (x) {
      var pier = box(3.4, 7, 7.6, 0x9a9282, x, EV.bridgeDeckY(x) - 3.6, 18);
      g.add(pier);
    });
    [50, 72, 94].forEach(function (x) {
      [-3.6, 3.6].forEach(function (dz) {
        var y = EV.bridgeDeckY(x);
        g.add(box(0.2, 2.6, 0.2, 0x4a4238, x, y + 1.3, 18 + dz));
        var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8),
          new THREE.MeshBasicMaterial({ color: 0xffe2a0 }));
        bulb.position.set(x, y + 2.85, 18 + dz); g.add(bulb); EV.lampPosts.push(bulb);
      });
    });
    scene.add(g);
    var l = EV.makeLabel('🌉 Stone Bridge 石桥'); l.position.set(72, EV.bridgeDeckY(72) + 8, 18); scene.add(l);
  })();
  // Ancient Arch.
  (function () {
    var x = -44, z = -116, y = EV.groundHeight(x, z);
    var g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = 0.5;
    [-4.4, 4.4].forEach(function (dx) {
      g.add(box(2.2, 11, 2.6, 0xa8a094, dx, 5.5, 0));
      g.add(box(3.0, 1.1, 3.2, 0x948c7c, dx, 11.4, 0));
    });
    g.add(box(13.5, 1.7, 3.0, 0xb0a894, 0, 12.8, 0));
    var gem = new THREE.Mesh(new THREE.OctahedronGeometry(1.05),
      new THREE.MeshBasicMaterial({ color: 0x7fe8d8 }));
    gem.position.y = 15.2; g.add(gem); EV.archGem = gem;
    scene.add(g); addCollider(x - 4, z, 2.2); addCollider(x + 4, z, 2.2);
    var l = EV.makeLabel('⛩ Ancient Arch 古石门'); l.position.set(x, y + 18.5, z); scene.add(l);
  })();
  // Crystal Tower with beacon (lit at the finale).
  (function () {
    var x = 138, z = -128, y = EV.groundHeight(x, z);
    var g = new THREE.Group(); g.position.set(x, y, z);
    var base = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 8.2, 4, 8), mat(0x8a94a8));
    base.position.y = 2; base.castShadow = true; g.add(base);
    var shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 5.2, 24, 8), mat(0xdfe8f2));
    shaft.position.y = 16; shaft.castShadow = true; g.add(shaft);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.5, 8, 24), mat(0xf2b84b));
    ring.rotation.x = Math.PI / 2; ring.position.y = 24; g.add(ring);
    var crystal = new THREE.Mesh(new THREE.OctahedronGeometry(3.4),
      new THREE.MeshPhongMaterial({ color: 0x9fe8ff, emissive: 0x2a7a9e, shininess: 120, transparent: true, opacity: .94 }));
    crystal.position.y = 32; crystal.scale.y = 1.55; g.add(crystal);
    EV.towerCrystal = crystal;
    var beam = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.6, 90, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    beam.position.y = 76; g.add(beam); EV.towerBeam = beam;
    EV.towerLight = new THREE.PointLight(0xffd98a, 0, 90); EV.towerLight.position.y = 33; g.add(EV.towerLight);
    g.add(box(2.0, 3.6, 0.3, 0x5a4632, 0, 1.8, 7.6));
    scene.add(g); addCollider(x, z, 8.6);
    var l = EV.makeLabel('🔮 Crystal Tower 水晶塔', 1.2); l.position.set(x, y + 41, z); scene.add(l);
  })();
  // Sunny Farm: barn, crop rows, scarecrow, fence.
  (function () {
    var x = -116, z = 96, y = EV.groundHeight(x, z);
    var g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = -0.4;
    g.add(box(10, 6, 8, 0xb84a3a, 0, 3, 0));
    var roof = new THREE.Mesh(new THREE.ConeGeometry(7.6, 4.2, 4), mat(0x7a4a26));
    roof.position.y = 8.1; roof.rotation.y = Math.PI / 4; roof.scale.set(1.15, 1, .95);
    roof.castShadow = true; g.add(roof);
    g.add(box(3.4, 4.2, 0.24, 0xfff6e0, 0, 2.1, 4.05));
    scene.add(g); addCollider(x, z, 6.4);
    for (var r = 0; r < 6; r++) for (var cI = 0; cI < 9; cI++) {
      var cx = x + 12 + cI * 2.2, cz = z - 8 + r * 3.0;
      var crop = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.7, 6),
        mat(r % 2 ? 0xf2c94c : 0x7ec850));
      crop.position.set(cx, EV.groundHeight(cx, cz) + 0.85, cz);
      scene.add(crop);
    }
    var l = EV.makeLabel('🌻 Sunny Farm 向阳农场'); l.position.set(x, y + 14, z); scene.add(l);
  })();
  // Lantern Dock: pier, boat, lanterns.
  (function () {
    var g = new THREE.Group();
    for (var i = 0; i < 7; i++) {
      var x = 146 + i * 3.4;
      g.add(box(3.6, 0.35, 5.4, 0xa9743f, x, 1.55, 52));
      [-2.3, 2.3].forEach(function (dz) { g.add(box(0.4, 2.6, 0.4, 0x7a4a26, x, 0.4, 52 + dz)); });
    }
    var boat = new THREE.Group(); boat.position.set(172, 0.75, 60); boat.rotation.y = -0.5;
    var hull = box(7.5, 1.5, 3.0, 0x8a5a34, 0, 0.4, 0); boat.add(hull);
    boat.add(box(0.24, 5.4, 0.24, 0x6e4526, 0, 3.4, 0));
    var sail = new THREE.Mesh(new THREE.ConeGeometry(2.3, 4.6, 3), mat(0xfff6e0));
    sail.position.set(0.9, 3.6, 0); sail.scale.z = 0.16; boat.add(sail);
    g.add(boat); EV.boat = boat;
    [148, 158, 168].forEach(function (x) {
      g.add(box(0.2, 3.0, 0.2, 0x4a4238, x, 3.1, 49.6));
      var lamp = box(0.72, 0.9, 0.72, 0xff9d5c, x, 4.9, 49.6);
      lamp.material = new THREE.MeshBasicMaterial({ color: 0xffb36b });
      g.add(lamp); EV.lampPosts.push(lamp);
    });
    scene.add(g);
    var l = EV.makeLabel('🏮 Lantern Dock 灯笼码头'); l.position.set(158, 11, 52); scene.add(l);
  })();
  // Rainbow Falls: cliff, falling water sheet, rainbow arcs, mist.
  (function () {
    var x = 34, z = -158, y = EV.groundHeight(x, z);
    var cliff = new THREE.Mesh(new THREE.ConeGeometry(26, 34, 7), mat(0x8a8578));
    cliff.position.set(x, y + 10, z - 14); cliff.castShadow = true; scene.add(cliff);
    var sheet = new THREE.Mesh(new THREE.PlaneGeometry(9, 30),
      new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: .55, side: THREE.DoubleSide }));
    sheet.position.set(x, y + 13, z - 2); sheet.rotation.x = 0.1; scene.add(sheet);
    EV.fallsSheet = sheet;
    var pool = new THREE.Mesh(new THREE.CircleGeometry(13, 24),
      new THREE.MeshPhongMaterial({ color: 0x4db3e8, transparent: true, opacity: .85, shininess: 180 }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(x, Math.max(y, 0.4) + 0.25, z + 8); scene.add(pool);
    var cols = [0xff6b6b, 0xffa94d, 0xffd93d, 0x6bcb77, 0x4d96ff];
    EV.rainbow = new THREE.Group();
    cols.forEach(function (c, i) {
      var arc = new THREE.Mesh(new THREE.TorusGeometry(17 - i * 1.15, 0.55, 6, 40, Math.PI),
        new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .55 }));
      EV.rainbow.add(arc);
    });
    EV.rainbow.position.set(x, y + 3, z + 4); scene.add(EV.rainbow);
    var l = EV.makeLabel('🌈 Rainbow Falls 彩虹瀑布'); l.position.set(x, y + 33, z); scene.add(l);
  })();
  // Mushroom Grove: giant glowing mushrooms.
  (function () {
    var caps = [0xe86a92, 0x9b7ede, 0x5ec8d8, 0xf2b84b];
    for (var i = 0; i < 14; i++) {
      var x = -152 + (EV.rng() - .5) * 44, z = -14 + (EV.rng() - .5) * 40;
      var y = EV.groundHeight(x, z), s = 0.8 + EV.rng() * 1.9;
      var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.55 * s, 0.8 * s, 2.6 * s, 8), mat(0xf6ead2));
      stem.position.set(x, y + 1.3 * s, z); stem.castShadow = true; scene.add(stem);
      var cap = new THREE.Mesh(new THREE.SphereGeometry(1.7 * s, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
        mat(caps[i % 4]));
      cap.position.set(x, y + 2.55 * s, z); cap.castShadow = true; scene.add(cap);
      if (s > 1.8) addCollider(x, z, 1.1 * s);
    }
    var y2 = EV.groundHeight(-152, -14);
    var l = EV.makeLabel('🍄 Mushroom Grove 蘑菇林'); l.position.set(-152, y2 + 11, -14); scene.add(l);
  })();
  var lakeL = EV.makeLabel('💧 Mirror Lake 镜湖');
  lakeL.position.set(126, 10, 118); scene.add(lakeL);
};

// Instanced trees (oak / pine / sakura), rocks, flowers, grass tufts.
EV.buildNature = function (scene) {
  var spots = { oak: [], pine: [], sakura: [] };
  var tries = 0;
  while (spots.oak.length + spots.pine.length + spots.sakura.length < 240 && tries++ < 4000) {
    var x = (EV.rng() - .5) * 470, z = (EV.rng() - .5) * 470;
    var h = EV.groundHeight(x, z);
    if (h < 1.2 || h > 24) continue;
    if (Math.hypot(x, z - 46) < 34) continue;                       // keep village clear
    if (Math.abs(x - EV.riverX(z)) < 15) continue;
    if (Math.hypot(x - 126, z - 118) < 52) continue;
    var nearRoad = EV.roads.some(function (path) {
      for (var s = 0; s < path.length - 1; s++) {
        var a = path[s], b = path[s + 1];
        var dx = b[0] - a[0], dz = b[1] - a[1];
        var t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
        if (Math.hypot(x - (a[0] + dx * t), z - (a[1] + dz * t)) < 6) return true;
      }
      return false;
    });
    if (nearRoad) continue;
    var kind = EV.rng() < 0.46 ? 'oak' : (EV.rng() < 0.62 ? 'pine' : 'sakura');
    spots[kind].push({ x: x, z: z, h: h, s: 0.8 + EV.rng() * 0.9, r: EV.rng() * 6.28 });
  }
  var dummy = new THREE.Object3D();
  function instanced(geo, color, list, yOff, scaleFn) {
    var im = new THREE.InstancedMesh(geo, mat(color), list.length);
    list.forEach(function (t, i) {
      dummy.position.set(t.x, t.h + yOff * t.s, t.z);
      dummy.rotation.set(0, t.r, 0);
      var s = scaleFn ? scaleFn(t) : t.s;
      dummy.scale.set(s, s, s);
      dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
    });
    im.castShadow = true; scene.add(im); return im;
  }
  var all = spots.oak.concat(spots.pine, spots.sakura);
  instanced(new THREE.CylinderGeometry(0.32, 0.5, 3.2, 6), 0x7a4a26, all, 1.6);
  instanced(new THREE.SphereGeometry(2.5, 9, 7), 0x4e9e42, spots.oak, 5.4);
  instanced(new THREE.SphereGeometry(1.7, 8, 6), 0x63b84e, spots.oak, 7.3);
  instanced(new THREE.ConeGeometry(2.2, 6.4, 8), 0x2e7d4f, spots.pine, 6.2);
  instanced(new THREE.SphereGeometry(2.6, 9, 7), 0xf2a7c3, spots.sakura, 5.6);
  all.forEach(function (t) { if (t.s > 1.15) addCollider(t.x, t.z, 0.9); });
  // Rocks and flower patches.
  var rocks = [];
  for (var i = 0; i < 70; i++) {
    var rx = (EV.rng() - .5) * 480, rz = (EV.rng() - .5) * 480, rh = EV.groundHeight(rx, rz);
    if (rh > 0.9) rocks.push({ x: rx, z: rz, h: rh, s: 0.5 + EV.rng() * 1.6, r: EV.rng() * 6.28 });
  }
  instanced(new THREE.DodecahedronGeometry(1.1), 0x9a958a, rocks, 0.4);
  var flowerCols = [0xff8fab, 0xffd93d, 0xffffff, 0xc39bd3];
  flowerCols.forEach(function (c) {
    var list = [];
    for (var j = 0; j < 90; j++) {
      var fx = (EV.rng() - .5) * 430, fz = (EV.rng() - .5) * 430, fh = EV.groundHeight(fx, fz);
      if (fh > 1.1 && fh < 14) list.push({ x: fx, z: fz, h: fh, s: 0.8 + EV.rng() * 0.7, r: EV.rng() * 6.28 });
    }
    instanced(new THREE.SphereGeometry(0.34, 6, 5), c, list, 0.55);
  });
  // Horizon mountain ring with snow caps.
  for (var m = 0; m < 26; m++) {
    var ang = (m / 26) * Math.PI * 2 + EV.rng() * 0.16;
    var dist = 330 + EV.rng() * 70;
    var mx = Math.cos(ang) * dist, mz = Math.sin(ang) * dist;
    var mh = 62 + EV.rng() * 55;
    var peak = new THREE.Mesh(new THREE.ConeGeometry(52 + EV.rng() * 30, mh, 6),
      mat(m % 3 ? 0x7d94a8 : 0x6e8a72));
    peak.position.set(mx, mh / 2 - 6, mz); peak.rotation.y = EV.rng() * 3;
    scene.add(peak);
    var snow = new THREE.Mesh(new THREE.ConeGeometry((52) * 0.34, mh * 0.34, 6), mat(0xf4f8ff));
    snow.position.set(mx, mh - 6 - mh * 0.17, mz); snow.rotation.y = peak.rotation.y;
    scene.add(snow);
  }
};

EV.buildSky = function (scene) {
  var skyGeo = new THREE.SphereGeometry(620, 24, 14);
  var cols = new Float32Array(skyGeo.attributes.position.count * 3);
  skyGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  EV.skyMesh = new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({
    vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false
  }));
  scene.add(EV.skyMesh);
  EV.paintSky = function (top, horizon) {
    var pos = skyGeo.attributes.position, col = skyGeo.attributes.color;
    var ct = new THREE.Color(top), ch = new THREE.Color(horizon), t = new THREE.Color();
    for (var i = 0; i < pos.count; i++) {
      var y = pos.getY(i) / 620;
      t.copy(ch).lerp(ct, smoothstep(-0.06, 0.55, y));
      col.setXYZ(i, t.r, t.g, t.b);
    }
    col.needsUpdate = true;
  };
  EV.paintSky(0x3f8fd2, 0xcfe9f7);
  // Sun disc + drifting low-poly clouds.
  EV.sunDisc = new THREE.Mesh(new THREE.SphereGeometry(17, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff2b8, fog: false }));
  scene.add(EV.sunDisc);
  EV.clouds = [];
  for (var i = 0; i < 22; i++) {
    var g = new THREE.Group();
    var n = 3 + Math.floor(EV.rng() * 3);
    for (var k = 0; k < n; k++) {
      var puff = new THREE.Mesh(new THREE.SphereGeometry(4.5 + EV.rng() * 4.5, 8, 6),
        new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: .92 }));
      puff.position.set(k * 6 - n * 3, EV.rng() * 2, EV.rng() * 4 - 2);
      puff.scale.y = 0.55; g.add(puff);
    }
    g.position.set((EV.rng() - .5) * 640, 78 + EV.rng() * 42, (EV.rng() - .5) * 640);
    scene.add(g); EV.clouds.push(g);
  }
  // Stars (fade in at night).
  var starGeo = new THREE.BufferGeometry(), sp = [];
  for (var s = 0; s < 700; s++) {
    var a = EV.rng() * Math.PI * 2, e = Math.asin(EV.rng() * 0.96);
    sp.push(Math.cos(a) * Math.cos(e) * 590, Math.sin(e) * 590, Math.sin(a) * Math.cos(e) * 590);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  EV.stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
    color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false
  }));
  scene.add(EV.stars);
};
