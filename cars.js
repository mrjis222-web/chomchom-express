
/* গাড়ির কালেকশন: V চেপে বদলান। নতুন গাড়ি যোগ করতে CARS এ আরেকটি লাইন দিন। */
const CARS = [
  { name: 'CNG' },
  // নাম, রঙ, প্রস্থ, লম্বা, বডির উচ্চতা, কেবিনের লম্বা, কেবিনের উচ্চতা, কেবিনের অবস্থান
  { name: 'সেডান',  color: 0xd1202e, w: 2.2, l: 4.4, h: .8,  cl: 2.2, ch: .8,  cz: -.3 },
  { name: 'SUV',    color: 0x1f2a68, w: 2.4, l: 4.4, h: 1,   cl: 2.8, ch: 1,   cz: -.6 },
  { name: 'পিকআপ',  color: 0xf2b21b, w: 2.3, l: 4.8, h: .9,  cl: 1.6, ch: 1.1, cz: .5 },
  { name: 'বাস',    color: 0x17a398, w: 2.6, l: 7,   h: 1.3, cl: 6.6, ch: 1.6, cz: 0 }
];
let carIndex = 0;

function makeVehicle(spec, color = spec.color) {
  if (spec.name === 'CNG') { const g = makeCNG(color || 0x138a45); scene.remove(g); return g; }
  const g = new THREE.Group();
  const add = (geo, c, x, y, z) => {
    const m = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({ color: c, shininess: 90 }));
    m.position.set(x, y, z); m.castShadow = true; g.add(m);
  };
  const { w, l, h, cl, ch, cz } = spec, top = .5 + h;
  add(box(w, h, l), color, 0, .5 + h / 2, 0);
  add(box(w - .2, ch, cl), 0x5fb7e8, 0, top + ch / 2, cz);            // কাচ
  add(box(w - .1, .15, cl + .1), color, 0, top + ch, cz);             // ছাদ
  for (const z of [cz - cl / 2, cz, cz + cl / 2]) add(box(w - .12, ch, .14), color, 0, top + ch / 2, z);
  for (const x of [-w / 3, w / 3]) {
    add(box(.45, .25, .08), 0xfff6c0, x, .5 + h * .65, l / 2);        // হেডলাইট
    add(box(.45, .25, .08), 0xff2020, x, .5 + h * .65, -l / 2);       // ব্যাকলাইট
  }
  for (const z of [l / 2 - .05, -l / 2 + .05]) add(box(w + .1, .3, .2), 0x222222, 0, .65, z);
  const tyre = new THREE.CylinderGeometry(.55, .55, .4, 18), rim = new THREE.CylinderGeometry(.28, .28, .42, 10);
  tyre.rotateZ(Math.PI / 2); rim.rotateZ(Math.PI / 2);
  for (const x of [-w / 2, w / 2]) for (const z of [l * .32, -l * .32]) {
    add(tyre, 0x151515, x, .55, z);
    add(rim, 0xd8dde6, x, .55, z);
  }
  return g;
}
function nextCar() {
  carIndex = (carIndex + 1) % CARS.length;
  const car = CARS[carIndex];
  player.clear();
  player.add(car.model || makeVehicle(car));
}
addEventListener('keydown', e => { if (e.key.toLowerCase() === 'v' && !e.repeat) nextCar(); });