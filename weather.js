/* আবহাওয়া: R = বৃষ্টি, B = বরফ (একই বোতাম আবার চাপলে বন্ধ) */
(() => {
  const N = 2500, H = 40, W = 90;
  let mode = null, last = 0;
  const seeds = Array.from({ length: N }, () => [(Math.random() - .5) * W, Math.random() * H, (Math.random() - .5) * W]);

  const rainGeo = new THREE.BufferGeometry(), snowGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
  snowGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xbfe3ff, transparent: true, opacity: .6 }));
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 14, 0, 7); g.fill();
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ size: .45, map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  for (const m of [rain, snow]) { m.frustumCulled = false; m.visible = false; scene.add(m); }

  function look() {
    sky();                                   // আগে স্বাভাবিক দিন/রাত
    rain.visible = mode === 'rain';
    snow.visible = mode === 'snow';
    if (!mode) return;
    const color = night ? 0x10162b : mode === 'rain' ? 0x6b7c93 : 0xd5e2ee;
    scene.background = new THREE.Color(color);
    scene.fog = new THREE.Fog(color, 50, 350);
    if (mode === 'rain') sun.intensity *= .35;
  }
  window.setWeather = m => { mode = mode === m ? null : m; look(); };

  function fall(t) {
    requestAnimationFrame(fall);
    const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
    if (!mode) return;
    const geo = mode === 'rain' ? rainGeo : snowGeo, a = geo.attributes.position.array;
    for (let i = 0; i < N; i++) {
      const s = seeds[i];
      s[1] -= (mode === 'rain' ? 35 : 4) * dt;
      if (s[1] < 0) s[1] += H;
      const x = player.position.x + s[0] + (mode === 'snow' ? Math.sin(t / 900 + i) : 0), z = player.position.z + s[2];
      if (mode === 'rain') a.set([x, s[1], z, x + .15, s[1] + 1.2, z], i * 6);
      else a.set([x, s[1], z], i * 3);
    }
    geo.attributes.position.needsUpdate = true;
  }
  requestAnimationFrame(fall);

  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (e.repeat) return;
    if (k === 'r') setWeather('rain');
    if (k === 'b') setWeather('snow');
    if (k === 'n') look();
  });
  for (const [text, m] of [['বৃষ্টি', 'rain'], ['বরফ', 'snow']]) {
    const b = document.createElement('button');
    b.textContent = text; b.onclick = () => setWeather(m);
    document.getElementById('touch').append(b);
  }
})();