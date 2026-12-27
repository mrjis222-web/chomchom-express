const LAT = 24.2513, LON = 89.9167, R = 1100;   // Tangail Sadar (শহরের কেন্দ্র)
const $ = id => document.getElementById(id);
const rand = a => a[Math.random() * a.length | 0];
const toXZ = (lat, lon) => [(lon - LON) * 111320 * Math.cos(LAT * Math.PI / 180), -(lat - LAT) * 110574];

/* ---------- map data ---------- */
async function loadMap() {
  const a = `(around:${R},${LAT},${LON})`;
  const q = `[out:json][timeout:25];(way["highway"]${a};way["building"]${a};way["natural"="water"]${a};way["waterway"]${a};node["name"]["amenity"]${a};node["name"]["shop"]${a};way["name"]["amenity"]${a};);out body geom;`;
  try {
    const res = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: new URLSearchParams({ data: q }), signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw new Error(res.status);
    const data = (await res.json()).elements;
    try { localStorage.setItem('tgl-map', JSON.stringify(data)); } catch {}
    return { data, real: true };
  } catch {
    try { const c = localStorage.getItem('tgl-map'); if (c) return { data: JSON.parse(c), real: true }; } catch {}
    return { data: demoMap(), real: false };
  }
}
function demoMap() {
  const out = [];
  for (let i = -4; i <= 4; i++) {
    const d = i * 0.002;
    out.push({ type: 'way', tags: { highway: i ? 'residential' : 'primary' }, geometry: [{ lat: LAT + d, lon: LON - .009 }, { lat: LAT + d, lon: LON + .009 }] });
    out.push({ type: 'way', tags: { highway: i ? 'residential' : 'primary' }, geometry: [{ lat: LAT - .009, lon: LON + d }, { lat: LAT + .009, lon: LON + d }] });
  }
  return out;
}

/* ---------- renderer ---------- */
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 1, 1600);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
document.body.prepend(renderer.domElement);
const hemi = new THREE.HemisphereLight(0xcfeaff, 0x567a3a, .75);
const sun = new THREE.DirectionalLight(0xfff0d0, .8);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -120, right: 120, top: 120, bottom: -120, far: 500 });
scene.add(hemi, sun, sun.target);
let night = false;
function sky() {
  const c = night ? 0x0d1436 : 0x8fd3f4;
  scene.background = new THREE.Color(c);
  scene.fog = new THREE.Fog(c, 150, night ? 500 : 800);
  hemi.intensity = night ? .25 : .75;
  sun.intensity = night ? .2 : .8;
  if (glow) glow.visible = night;
}

/* ---------- static geometry, merged into one mesh for speed ---------- */
const pos = [], nor = [], col = [], lights = [];
function bake(geo, color, x = 0, y = 0, z = 0, ry = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.rotateY(ry); g.translate(x, y, z);
  const c = new THREE.Color(color), p = g.attributes.position.array, n = g.attributes.normal.array;
  for (let i = 0; i < p.length; i += 3) { pos.push(p[i], p[i+1], p[i+2]); nor.push(n[i], n[i+1], n[i+2]); col.push(c.r, c.g, c.b); }
}
function meshFrom(p, n, c, mat) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return new THREE.Mesh(g, mat);
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const trunk = new THREE.CylinderGeometry(.3, .45, 4, 5), crown = new THREE.IcosahedronGeometry(2.6, 0);
const palm = new THREE.CylinderGeometry(.25, .4, 9, 5), leaf = box(6, .15, 1);
const paints = [0xe4572e, 0xf2b21b, 0x17a398, 0x4059ad, 0xd1495b, 0xf6e7cb, 0x8cc084, 0xff8c61, 0x9b5de5];

const roads = [], blocks = [], places = [], used = new Set();
const key = (x, z) => Math.round(x / 9) + ',' + Math.round(z / 9);
let glow, mapReal;

function road(a, b, w, color, y) {
  const dx = b[0]-a[0], dz = b[1]-a[1], l = Math.hypot(dx, dz) || 1, nx = -dz/l*w/2, nz = dx/l*w/2;
  const A=[a[0]+nx,a[1]+nz], B=[a[0]-nx,a[1]-nz], C=[b[0]-nx,b[1]-nz], D=[b[0]+nx,b[1]+nz];
  for (const v of [A,C,B,A,D,C]) { pos.push(v[0], y, v[1]); nor.push(0,1,0); const c = new THREE.Color(color); col.push(c.r,c.g,c.b); }
}
function polygon(pts, h, color) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1])));
  const g = h ? new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }) : new THREE.ShapeGeometry(s);
  g.rotateX(-Math.PI / 2);
  bake(g, color, 0, h ? 0 : .08, 0);
}
function tree(x, z) {
  if (Math.random() < .3) {
    bake(palm, 0x9a7b4f, x, 4.5, z);
    for (let i = 0; i < 4; i++) bake(leaf, 0x2e9e4b, x, 9, z, i * Math.PI / 4);
  } else {
    bake(trunk, 0x7a4f2a, x, 2, z);
    bake(crown, rand([0x2f8f46, 0x49a84f, 0x1f7a44, 0xe8502f]), x, 5.5, z);
  }
}
function house(x, z, ry) {
  const w = 9, d = 9, h = 4 + (Math.random() * 4 | 0) * 3, color = rand(paints);
  const c = Math.cos(ry), s = Math.sin(ry);
  const at = (lx, lz) => [x + lx*c + lz*s, z - lx*s + lz*c];
  bake(box(w, h, d), color, x, h/2, z, ry);
  bake(box(w+.8, .5, d+.8), 0x8d3b2f, x, h+.25, z, ry);
  bake(box(1.6, 1.4, 1.6), 0x333a44, x, h+1.2, z, ry);      // পানির ট্যাংক
  for (const side of [-1, 1]) {
    for (let y = 2.4; y < h; y += 3) for (const lx of [-2.6, 2.6]) {
      const p = at(lx, side * (d/2 + .05));
      bake(box(1.7, 1.4, .1), 0x1f3550, p[0], y, p[1], ry);
      if (Math.random() < .5) lights.push([p[0], y, p[1], ry]);
    }
    const a = at(0, side * (d/2 + .7));
    bake(box(w, .2, 1.4), rand(paints), a[0], 3.3, a[1], ry);  // দোকানের ছাউনি
  }
  blocks.push([at(-4.5,-4.5), at(4.5,-4.5), at(4.5,4.5), at(-4.5,4.5)]);
}

function build(data) {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3200, 3200), new THREE.MeshLambertMaterial({ color: 0x6fb85a }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const widths = { trunk: 14, primary: 13, secondary: 11, tertiary: 10, residential: 7, unclassified: 7, service: 5 };
  const footprints = [];
  for (const e of data) {
    const t = e.tags || {};
    const pts = (e.geometry || []).map(g => toXZ(g.lat, g.lon));
    const at = e.type === 'node' ? toXZ(e.lat, e.lon) : pts[0];
    if (t.name && (t.amenity || t.shop) && at) places.push({ name: t['name:bn'] || t.name, x: at[0], z: at[1] });
    if (t.highway) {
      const w = widths[t.highway] || 3.5;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i-1], b = pts[i], len = Math.hypot(b[0]-a[0], b[1]-a[1]);
        roads.push({ a, b, w, len });
        road(a, b, w + 2.4, 0xd9c9a3, .1 + Math.random()*.02);
        road(a, b, w, 0x3d4049, .16 + Math.random()*.02);
        for (let s = 0; s < len; s += 4) used.add(key(a[0]+(b[0]-a[0])*s/len, a[1]+(b[1]-a[1])*s/len));
        if (w >= 9) for (let s = 2; s < len - 3; s += 9) {
          const p = k => [a[0]+(b[0]-a[0])*k/len, a[1]+(b[1]-a[1])*k/len];
          road(p(s), p(s+3), .3, 0xfff3b0, .2);
        }
      }
    } else if (t.building && pts.length > 3) footprints.push(pts);
    else if (t.natural === 'water' && pts.length > 3) { polygon(pts, 0, 0x2a9fd6); blocks.push(pts); pts.forEach(p => used.add(key(...p))); }
    else if (t.waterway) for (let i = 1; i < pts.length; i++) road(pts[i-1], pts[i], 9, 0x2a9fd6, .06);
  }
  for (const pts of footprints) {          // OSM এর আসল বিল্ডিং
    const h = 5 + Math.random() * 9;
    polygon(pts, h, rand(paints)); blocks.push(pts);
    pts.forEach(p => used.add(key(...p)));
  }
  for (const r of roads) {                 // রাস্তার পাশে ঘর, গাছ, ল্যাম্পপোস্ট
    const ux = (r.b[0]-r.a[0])/(r.len||1), uz = (r.b[1]-r.a[1])/(r.len||1), ry = Math.atan2(-uz, ux);
    for (let s = 6; s < r.len; s += 12) for (const side of [-1, 1]) {
      const put = off => [r.a[0]+ux*s - uz*side*off, r.a[1]+uz*s + ux*side*off];
      const p = put(r.w/2 + 9);
      if (Math.abs(p[0]) < R && Math.abs(p[1]) < R && !used.has(key(...p))) {
        used.add(key(...p));
        Math.random() < .7 ? house(p[0], p[1], ry) : (tree(p[0], p[1]), tree(p[0]+3, p[1]+4));
      }
      if (side > 0 && r.w >= 7 && s % 36 < 12) {
        const l = put(r.w/2 + 1.6);
        bake(box(.25, 7, .25), 0x444c5c, l[0], 3.5, l[1]);
        bake(box(.9, .4, .9), 0xffe08a, l[0], 7, l[1]);
        lights.push([l[0], 6.6, l[1], 0]);
      }
    }
  }
  const world = meshFrom(pos, nor, col, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  world.castShadow = world.receiveShadow = true; world.name = 'world'; scene.add(world);
  const lp = [], wg = box(1.5, 1.2, .2).toNonIndexed().attributes.position.array;
  for (const [x, y, z, ry] of lights) {
    const c = Math.cos(ry), s = Math.sin(ry);
    for (let i = 0; i < wg.length; i += 3) lp.push(x + wg[i]*c + wg[i+2]*s, y + wg[i+1], z - wg[i]*s + wg[i+2]*c);
  }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  glow = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: 0xffd76a })); scene.add(glow);
  if (places.length < 4) for (let i = 1; i <= 12; i++) { const r = rand(roads); places.push({ name: 'ডেলিভারি পয়েন্ট ' + i, x: r.a[0], z: r.a[1] }); }
  places.slice(0, 40).forEach(label);
}
function label(p) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#b3202e'; g.fillRect(0, 0, 512, 96);
  g.fillStyle = '#fff8e7'; g.font = '700 44px "Hind Siliguri", sans-serif'; g.textAlign = 'center';
  g.fillText(p.name, 256, 62, 490);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c) }));
  s.position.set(p.x, 14, p.z); s.scale.set(16, 3, 1); scene.add(s);
}

/* ---------- CNG ---------- */
function makeCNG(body) {
  const g = new THREE.Group();
  const add = (geo, color, x, y, z) => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color })); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  add(box(2.2, 1, 3.4), body, 0, 1.1, 0);
  add(box(2.3, .25, 2.9), 0xf2b21b, 0, 3, -.2);
  for (const x of [-1.05, 1.05]) for (const z of [-1.5, 1.1]) add(box(.12, 1.4, .12), 0x222222, x, 2.25, z);
  add(box(2.1, 1.3, .15), body, 0, 2.2, -1.6);
  add(box(1.9, .8, .08), 0x9fe3ff, 0, 2.3, 1.15);
  add(box(.5, .3, .1), 0xfff6c0, 0, 1.2, 1.75);
  add(box(1.6, .7, .8), 0xb3202e, 0, 1.9, -.9);
  const wheel = new THREE.CylinderGeometry(.55, .55, .35, 14); wheel.rotateZ(Math.PI / 2);
  for (const [x, z] of [[0, 1.45], [-1.1, -1.1], [1.1, -1.1]]) add(wheel, 0x151515, x, .55, z);
  scene.add(g); return g;
}

/* ---------- play ---------- */
const player = makeCNG(0x138a45), keys = {}, traffic = [];
let speed = 0, heading = 0, money = 0, trips = 0, time = 0, target, carrying = false, camMode = 0, running = false, audio;
const beacon = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 40, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd000, transparent: true, opacity: .4, side: THREE.DoubleSide }));
scene.add(beacon);

function nearestRoad(x, z) {
  let best, bd = 1e9;
  for (const r of roads) {
    const dx = r.b[0]-r.a[0], dz = r.b[1]-r.a[1];
    const t = Math.max(0, Math.min(1, ((x-r.a[0])*dx + (z-r.a[1])*dz) / (r.len*r.len || 1)));
    const p = [r.a[0]+dx*t, r.a[1]+dz*t], d = Math.hypot(x-p[0], z-p[1]);
    if (d < bd) { bd = d; best = { p, d, r }; }
  }
  return best;
}
function nextTarget() {
  let p, tries = 0;
  do { p = rand(places); } while (tries++ < 40 && Math.hypot(p.x-player.position.x, p.z-player.position.z) < 150);
  const n = nearestRoad(p.x, p.z);
  target = { name: p.name, x: n.p[0], z: n.p[1] };
  beacon.position.set(target.x, 20, target.z);
  time = Math.round(25 + Math.hypot(target.x-player.position.x, target.z-player.position.z) / 8);
}
function inside(x, z, poly) {
  let hit = false;
  for (let i = 0, j = poly.length-1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < (xj-xi)*(z-zi)/(zj-zi)+xi) hit = !hit;
  }
  return hit;
}
function horn() {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = 'square'; o.frequency.value = 420; g.gain.value = .08;
  o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + .25);
}
function update(dt) {
  const gas = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0);
  const turn = (keys.a || keys.arrowleft ? 1 : 0) - (keys.d || keys.arrowright ? 1 : 0);
  speed += gas * 16 * dt;
  speed *= Math.pow(keys[' '] ? .08 : gas ? .8 : .5, dt);
  speed = Math.max(-8, Math.min(28, speed));
  heading += turn * 1.9 * dt * Math.max(-1, Math.min(1, speed / 8));
  const x = player.position.x + Math.sin(heading)*speed*dt, z = player.position.z + Math.cos(heading)*speed*dt;
  // রাস্তার উপরে থাকলে ধাক্কা ধরা হয় না, যাতে আসল ম্যাপের ওভারল্যাপে আটকে না যান
  const n = nearestRoad(x, z);
  const crash = n.d > n.r.w/2 + 1 && blocks.some(b => inside(x, z, b));
  if (crash || Math.abs(x) > 1500 || Math.abs(z) > 1500) speed *= -.3;
  else player.position.set(x, 0, z);
  player.rotation.y = heading;

  for (const c of traffic) {
    c.s += dt * 7 * c.dir;
    if (c.s > c.r.len || c.s < 0) {
      const end = c.s < 0 ? c.r.a : c.r.b;
      const next = roads.filter(r => r !== c.r && (Math.hypot(r.a[0]-end[0], r.a[1]-end[1]) < 1 || Math.hypot(r.b[0]-end[0], r.b[1]-end[1]) < 1));
      if (next.length) { c.r = rand(next); c.dir = Math.hypot(c.r.a[0]-end[0], c.r.a[1]-end[1]) < 1 ? 1 : -1; c.s = c.dir > 0 ? 0 : c.r.len; }
      else { c.dir *= -1; c.s = Math.max(0, Math.min(c.r.len, c.s)); }
    }
    const { a, b, len, w } = c.r, ux = (b[0]-a[0])/(len||1), uz = (b[1]-a[1])/(len||1), off = w/4 * c.dir;
    c.m.position.set(a[0]+ux*c.s - uz*off, 0, a[1]+uz*c.s + ux*off);
    c.m.rotation.y = Math.atan2(ux*c.dir, uz*c.dir);
    if (c.m.position.distanceTo(player.position) < 2.8) speed *= .5;
  }

  time -= dt;
  if (time <= 0) { carrying = false; money = Math.max(0, money - 20); nextTarget(); }
  if (Math.hypot(target.x-player.position.x, target.z-player.position.z) < 7) {
    if (carrying) { money += 50 + Math.round(time) * 2; trips++; }
    carrying = !carrying; horn(); nextTarget();
  }
}
const mc = $('map').getContext('2d');
function hud() {
  const p = player.position;
  $('mission').textContent = (carrying ? '📦 চমচম পৌঁছে দিন: ' : '🍬 চমচম তুলুন: ') + target.name + ' · ' + Math.round(Math.hypot(target.x-p.x, target.z-p.z)) + ' মিটার';
  $('stats').innerHTML = `৳${money} · ট্রিপ ${trips}<br>⏱ ${Math.ceil(time)}s · ${Math.abs(speed*3.6)|0} km/h${mapReal ? '' : '<br>ডেমো ম্যাপ (আসল ম্যাপ লোড হয়নি)'}`;
  const k = .5, P = (x, z) => [110 + (x-p.x)*k, 110 + (z-p.z)*k];
  mc.clearRect(0, 0, 220, 220); mc.strokeStyle = '#fff8e7'; mc.lineWidth = 2; mc.beginPath();
  for (const r of roads) if (Math.abs(r.a[0]-p.x) < 300 && Math.abs(r.a[1]-p.z) < 300) { mc.moveTo(...P(...r.a)); mc.lineTo(...P(...r.b)); }
  mc.stroke();
  let [tx, tz] = P(target.x, target.z);
  const d = Math.hypot(tx-110, tz-110); if (d > 100) { tx = 110 + (tx-110)*100/d; tz = 110 + (tz-110)*100/d; }
  const dot = (x, y, c) => { mc.fillStyle = c; mc.beginPath(); mc.arc(x, y, 7, 0, 7); mc.fill(); };
  dot(tx, tz, '#f2b21b'); dot(110, 110, '#ff3b4e');
}
let last = 0;
function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
  if (running) { update(dt); hud(); }
  const p = player.position, [back, up] = [[13, 7], [28, 22], [1, 90]][camMode];
  camera.position.lerp(new THREE.Vector3(p.x - Math.sin(heading)*back, up, p.z - Math.cos(heading)*back), .1);
  camera.lookAt(p.x, 2, p.z);
  sun.position.set(p.x + 80, 140, p.z + 50); sun.target.position.copy(p);
  beacon.rotation.y += dt;
  renderer.render(scene, camera);
}
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); keys[k] = true;
  if (k.startsWith('arrow') || k === ' ') e.preventDefault();
  if (e.repeat) return;
  if (k === 'n') { night = !night; sky(); }
  if (k === 'c') camMode = (camMode + 1) % 3;
  if (k === 'h') horn();
});
addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
addEventListener('blur', () => Object.keys(keys).forEach(k => keys[k] = false));
addEventListener('resize', () => { camera.aspect = innerWidth/innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
document.querySelectorAll('[data-k]').forEach(b => {
  b.onpointerdown = () => keys[b.dataset.k] = true;
  b.onpointerup = b.onpointerleave = b.onpointercancel = () => keys[b.dataset.k] = false;
});

loadMap().then(({ data, real }) => {
  mapReal = real; build(data); sky();
  const s = nearestRoad(0, 0);
  player.position.set(s.p[0], 0, s.p[1]);
  heading = Math.atan2(s.r.b[0]-s.r.a[0], s.r.b[1]-s.r.a[1]);
  for (let i = 0; i < 25; i++) { const r = rand(roads); traffic.push({ r, s: 0, dir: 1, m: makeCNG(rand(paints)) }); }
  nextTarget();
  loadCar();
  startSatellite(() => { scene.getObjectByName('world').visible = false; glow.scale.setScalar(0); blocks.length = 0; });
  $('go').disabled = false; $('go').textContent = 'খেলা শুরু করুন';
  $('go').onclick = () => { $('start').remove(); running = true; audio = new (window.AudioContext || window.webkitAudioContext)(); };
  requestAnimationFrame(loop);
});
