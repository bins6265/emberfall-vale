// Emberfall Vale 3D — quest.js
// Main quest chain, side quest, dialogue lines and the objective beacon/route.
'use strict';

EV.quest = {
  stage: 0,            // 0 talk to elder · 1 collect shards · 2 light the tower · 3 done
  shards: 0, lanterns: 0, coins: 0, startedAt: 0, finishedAt: 0
};

EV.dialogues = {
  elder0: { who: '村长婆婆 Elder Momo', text: '小满，昨夜大风把水晶塔的星火吹散了，5 块星火碎片落在山谷各处——风车山、古石门、镜湖、农场和彩虹瀑布。集齐它们，塔顶的光就会重新亮起来。开上星火小车，路上快得多！' },
  elder1: { who: '村长婆婆 Elder Momo', text: '跟着金色光柱和地上的虚线走，碎片就在地标附近浮着。累了就按 N 让时间快进，夜里碎片更亮。' },
  elder2: { who: '村长婆婆 Elder Momo', text: '碎片齐了！快去东北边的水晶塔，把星火送回塔顶，整个山谷都在等那束光。' },
  elder3: { who: '村长婆婆 Elder Momo', text: '光回来了，星火谷的夜晚又亮了。你是山谷的守望者，小满。' },
  smith: { who: '铁匠阿锤 Smith Hammer', text: '星火小车我刚保养过，按 E 就能上车，H 是喇叭。过石桥时慢点，桥面是拱的。' },
  fisher: { who: '渔夫阿澜 Fisher Lan', text: '镜湖的碎片在西岸浅滩边。码头的灯笼丢了三盏，你要是顺路看见，帮我捡回来。' },
  farmer: { who: '农夫阿阳 Farmer Sun', text: '农场这块碎片就落在向日葵田边。羊群胆小，开车别按喇叭吓它们。' },
  keeper: { who: '守塔人小鹩 Keeper Wren', text: '塔顶的水晶等着星火。集齐 5 块碎片走到塔门前，按 E 就能点亮它。' }
};

EV.questText = function () {
  var q = EV.quest;
  if (q.stage === 0) return { main: '① 去找村长婆婆', sub: 'Talk to Elder Momo in Ember Village · 跟着金色光柱走' };
  if (q.stage === 1) return {
    main: '② 收集星火碎片 ' + q.shards + ' / 5',
    sub: 'Collect the 5 Star Shards across the vale · 风车山/古石门/镜湖/农场/彩虹瀑布'
  };
  if (q.stage === 2) return { main: '③ 点亮水晶塔', sub: 'Bring the shards to the Crystal Tower and press E · 东北方向' };
  return { main: '✨ 星火重燃，山谷得救', sub: 'The vale is lit again — free exploration 自由探索' };
};

// Where the golden beacon points right now.
EV.objective = function () {
  var q = EV.quest;
  if (q.stage === 0) return { x: 3.4, z: 41.5, label: '村长婆婆' };
  if (q.stage === 1) {
    var best = null, bd = 1e9;
    EV.shards.forEach(function (s) {
      if (s.taken) return;
      var d = Math.hypot(s.x - EV.player.x, s.z - EV.player.z);
      if (d < bd) { bd = d; best = s; }
    });
    if (best) return { x: best.x, z: best.z, label: '星火碎片' };
  }
  if (q.stage === 2) return { x: 138, z: -118, label: '水晶塔' };
  return null;
};

EV.buildBeacon = function (scene) {
  var g = new THREE.Group();
  var beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.9, 46, 14, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: .34,
      side: THREE.DoubleSide, depthWrite: false }));
  beam.position.y = 23; g.add(beam);
  var cone = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.4, 4),
    new THREE.MeshBasicMaterial({ color: 0xffd23f }));
  cone.rotation.x = Math.PI; cone.position.y = 6.4; g.add(cone);
  var ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.16, 8, 32),
    new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: .9 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.35; g.add(ring);
  scene.add(g);
  EV.beacon = { g: g, cone: cone, ring: ring, beam: beam };
  // Dashed golden route line from the player to the objective.
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(3 * 42), 3));
  EV.routeLine = new THREE.Line(geo, new THREE.LineDashedMaterial({
    color: 0xffd23f, dashSize: 2.4, gapSize: 1.7, transparent: true, opacity: .95
  }));
  EV.routeLine.frustumCulled = false;
  scene.add(EV.routeLine);
};

EV.updateBeacon = function (t) {
  var obj = EV.objective();
  var b = EV.beacon;
  if (!obj) { b.g.visible = false; EV.routeLine.visible = false; return; }
  b.g.visible = true; EV.routeLine.visible = true;
  var y = EV.walkHeight(obj.x, obj.z);
  b.g.position.set(obj.x, y, obj.z);
  b.cone.position.y = 6.4 + Math.sin(t * 3.2) * 0.7;
  b.cone.rotation.y = t * 2.2;
  var pulse = 1 + Math.sin(t * 3.2) * 0.14;
  b.ring.scale.set(pulse, pulse, 1);
  // Route: gentle arc of points draped over the terrain.
  var pos = EV.routeLine.geometry.attributes.position;
  var px = EV.player.x, pz = EV.player.z;
  for (var i = 0; i < 42; i++) {
    var f = i / 41;
    var x = px + (obj.x - px) * f, z = pz + (obj.z - pz) * f;
    pos.setXYZ(i, x, EV.walkHeight(x, z) + 0.55, z);
  }
  pos.needsUpdate = true;
  EV.routeLine.computeLineDistances();
};
