/* আসল satellite ছবি (Google Map Tiles API) + আসল 3D গাড়ি (car.glb) */
const Z = 18, tiles = new Map();
let session;

async function startSatellite(hide) {
  if (!GOOGLE_KEY) return;
  try {
    const r = await fetch('https://tile.googleapis.com/v1/createSession?key=' + GOOGLE_KEY, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mapType: 'satellite', language: 'en-US', region: 'BD' })
    });
    if (!r.ok) throw new Error(r.status);
    session = (await r.json()).session;
    hide();
    attribution();
    updateTiles(); setInterval(updateTiles, 700);
  } catch (e) { console.error('Satellite load হয়নি:', e); }
}
function updateTiles() {
  const lon = LON + player.position.x / (111320 * Math.cos(LAT * Math.PI / 180));
  const lat = (LAT - player.position.z / 110574) * Math.PI / 180;
  const n = 2 ** Z;
  const cx = Math.floor((lon + 180) / 360 * n);
  const cy = Math.floor((1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2 * n);
  for (let x = cx - 3; x <= cx + 3; x++) for (let y = cy - 3; y <= cy + 3; y++) addTile(x, y, n);
}
function addTile(x, y, n) {
  const id = x + '/' + y;
  if (tiles.has(id)) return;
  tiles.set(id, true);
  const geo = k => toXZ(Math.atan(Math.sinh(Math.PI * (1 - 2 * k[1] / n))) * 180 / Math.PI, k[0] / n * 360 - 180);
  const a = geo([x, y]), b = geo([x + 1, y + 1]);
  new THREE.TextureLoader().load(
    `https://tile.googleapis.com/v1/2dtiles/${Z}/${x}/${y}?session=${session}&key=${GOOGLE_KEY}`,
    tex => {
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const m = new THREE.Mesh(new THREE.PlaneGeometry(b[0] - a[0], b[1] - a[1]), new THREE.MeshLambertMaterial({ map: tex }));
      m.rotation.x = -Math.PI / 2;
      m.position.set((a[0] + b[0]) / 2, .3, (a[1] + b[1]) / 2);
      m.receiveShadow = true;
      scene.add(m);
    },
    undefined, () => tiles.delete(id));
}
async function attribution() {
  const d = .011;
  const r = await fetch(`https://tile.googleapis.com/tile/v1/viewport?session=${session}&key=${GOOGLE_KEY}&zoom=${Z}&north=${LAT+d}&south=${LAT-d}&east=${LON+d}&west=${LON-d}`);
  const { copyright = '' } = r.ok ? await r.json() : {};
  $('credit').textContent = `Google Maps · ${copyright} · © OpenStreetMap contributors`;
}
function loadCar() {
  new THREE.GLTFLoader().load('car.glb', gltf => {
    const model = gltf.scene, holder = new THREE.Group();
    let size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
    const turn = (size.x > size.z ? Math.PI / 2 : 0) + CAR_TURN * Math.PI / 180;
    model.scale.multiplyScalar(4 / Math.max(size.x, size.z));
    const b = new THREE.Box3().setFromObject(model), c = b.getCenter(new THREE.Vector3());
    model.position.x -= c.x; model.position.z -= c.z; model.position.y += .4 - b.min.y;
    model.traverse(o => { if (o.isMesh) o.castShadow = true; });
    holder.add(model); holder.rotation.y = turn;
    player.clear(); player.add(holder);
    renderer.outputEncoding = THREE.sRGBEncoding;
  }, undefined, () => console.log('car.glb নেই, CNG ব্যবহার হচ্ছে'));
}
