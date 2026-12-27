/* রাস্তার পাশে হাঁটা মানুষ */
(() => {
  const PEOPLE = 60, people = [];
  const limb = (w, h, d) => new THREE.BoxGeometry(w, h, d).translate(0, -h / 2, 0); // উপর থেকে দোলে
  const leg = limb(.25, .9, .28), arm = limb(.16, .75, .18);
  const torso = new THREE.BoxGeometry(.65, .85, .38);
  const head = new THREE.SphereGeometry(.27, 10, 8), hair = new THREE.SphereGeometry(.29, 10, 5, 0, Math.PI * 2, 0, 1.4);
  const mats = {};
  const mat = c => mats[c] || (mats[c] = new THREE.MeshLambertMaterial({ color: c }));

  function person() {
    const g = new THREE.Group();
    const add = (geo, c, x, y, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
    const shirt = rand(paints), skin = rand([0xc68642, 0xa86b3c, 0xd9a066]), pants = rand([0x22304a, 0x3b3b3b, 0x6b4f3a, 0xb3202e]);
    add(torso, shirt, 0, 1.35);
    add(head, skin, 0, 2.05);
    add(hair, 0x161210, 0, 2.08);
    const limbs = [add(leg, pants, -.18, .93), add(leg, pants, .18, .93), add(arm, skin, -.42, 1.72), add(arm, skin, .42, 1.72)];
    scene.add(g);
    return { g, limbs, speed: 1.2 + Math.random(), step: Math.random() * 6, dodge: 1.2 };
  }
  function place(p) {                       // খেলোয়াড়ের কাছাকাছি কোনো রাস্তায় বসানো
    const near = roads.filter(r => Math.hypot(r.a[0] - player.position.x, r.a[1] - player.position.z) < 110);
    p.r = rand(near.length ? near : roads);
    p.s = Math.random() * p.r.len;
    p.dir = Math.random() < .5 ? 1 : -1;
    p.side = Math.random() < .5 ? 1 : -1;
  }
  let last = 0;
  function walk(t) {
    requestAnimationFrame(walk);
    const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
    if (!roads.length) return;
    if (!people.length) for (let i = 0; i < PEOPLE; i++) { const p = person(); place(p); people.push(p); }
    for (const p of people) {
      p.s += p.speed * p.dir * dt;
      if (p.s < 0 || p.s > p.r.len) { p.dir *= -1; p.s = Math.max(0, Math.min(p.r.len, p.s)); }
      const { a, b, len, w } = p.r, ux = (b[0] - a[0]) / (len || 1), uz = (b[1] - a[1]) / (len || 1);
      let x = a[0] + ux * p.s, z = a[1] + uz * p.s;
      const close = Math.hypot(x - player.position.x, z - player.position.z) < 7;
      p.dodge += ((close ? 3 : 1.2) - p.dodge) * Math.min(1, dt * 6);   // গাড়ি কাছে এলে ধীরে সরে যায়
      const off = (w / 2 + p.dodge) * p.side;
      x -= uz * off; z += ux * off;
      p.g.position.set(x, .3, z);
      p.g.rotation.y = Math.atan2(ux * p.dir, uz * p.dir);
      p.step += p.speed * dt * 4;
      const swing = Math.sin(p.step) * .6;
      p.limbs.forEach((m, i) => m.rotation.x = (i === 0 || i === 3 ? swing : -swing));
      if (Math.hypot(x - player.position.x, z - player.position.z) > 160) place(p);
    }
  }
  requestAnimationFrame(walk);
})();