const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x141b33);
scene.fog = new THREE.Fog(0x141b33, 40, 260);
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 500);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();
document.body.prepend(renderer.domElement);
scene.add(new THREE.HemisphereLight(0x8899ff, 0x221133, 0.9));
const sun = new THREE.DirectionalLight(0xffffff, 0.5);
sun.position.set(5, 10, 5); scene.add(sun);

const glow = c => new THREE.MeshBasicMaterial({ color: c });
const paint = c => new THREE.MeshStandardMaterial({ color: c, metalness: 0.5, roughness: 0.3 });
function box(w, h, d, mat, x, y, z, parent = scene) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); parent.add(m); return m;
}

// Road, barriers and moving objects
box(18, 0.1, 500, new THREE.MeshStandardMaterial({ color: 0x151a26, metalness: 0.7, roughness: 0.35 }), 0, -0.05, -200);
const moving = [];
[-9, 9].forEach(x => {
  box(0.6, 1.2, 500, paint(0x333a4d), x, 0.6, -200);
  box(0.15, 0.1, 500, glow(0x2ee6ff), x * 0.96, 0.05, -200);
});
for (let z = 10; z > -390; z -= 10)
  [-3, 3].forEach(x => moving.push(box(0.22, 0.02, 5, glow(x < 0 ? 0x4ff3ff : 0xd457ff), x, 0.02, z)));

// City
function windows() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#10162a'; g.fillRect(0, 0, 64, 128);
  for (let y = 4; y < 128; y += 8)
    for (let x = 4; x < 64; x += 10)
      if (Math.random() < 0.4) {
        g.fillStyle = Math.random() < 0.7 ? '#9fd8ff' : '#ffd58a';
        g.fillRect(x, y, 5, 4);
      }
  return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) });
}
const walls = [windows(), windows(), windows()];
const neon = [0xff3df2, 0x2ee6ff, 0x8a5cff, 0xff5577];
for (let z = 10; z > -390; z -= 16)
  [-1, 1].forEach(s => {
    const g = new THREE.Group(), h = rand(18, 60), x = s * rand(17, 24);
    box(10, h, 12, walls[Math.floor(rand(0, 3))], x, h / 2, 0, g);
    const c = glow(neon[Math.floor(rand(0, 4))]);
    box(0.3, rand(3, 9), 1.2, c, x - s * 5.2, rand(5, 14), 4, g);
    box(0.2, 7, 0.2, paint(0x555566), s * 10, 3.5, 0, g);
    box(2, 0.25, 0.5, glow(0xeaf6ff), s * 9.2, 7, 0, g);
    g.position.z = z; scene.add(g); moving.push(g);
  });

// Cars
function car(color) {
  const g = new THREE.Group();
  box(2.2, 0.6, 4.2, paint(color), 0, 0.7, 0, g);
  box(1.7, 0.55, 1.9, paint(0x0b0f18), 0, 1.25, -0.2, g);
  box(1.5, 0.1, 1.2, paint(color), 0, 1.57, -0.3, g);
  box(2.3, 0.1, 0.5, paint(0x111111), 0, 1.25, 1.85, g);
  [-0.65, 0.65].forEach(x => box(0.7, 0.14, 0.05, glow(0xff2233), x, 0.8, 2.13, g));
  [-1.1, 1.1].forEach(x => [-1.35, 1.35].forEach(z => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.4, 16), paint(0x08080a));
    w.rotation.z = Math.PI / 2; w.position.set(x, 0.45, z); g.add(w);
  }));
  box(1.8, 0.05, 3.6, glow(0x2ee6ff), 0, 0.3, 0, g);
  scene.add(g); return g;
}
const player = car(0xffc400);
const flames = [-0.6, 0.6].map(x => box(0.25, 0.25, 1.4, glow(0x66ccff), x, 0.55, 2.7, player));
const rivals = [['Player_2', 0xd428c8, -6, 25], ['Racer_X', 0x1aa7e0, 6, 18], ['Ghost_03', 0xcc2233, 0, 50]]
  .map(([name, color, x, d]) => {
    const mesh = car(color);
    mesh.position.x = x;
    return { name, mesh, d, v: rand(55, 68) };
  });

// Rain
const drops = new Float32Array(1500 * 3);
for (let i = 0; i < drops.length; i += 3) drops.set([rand(-20, 20), rand(0, 20), rand(-60, 8)], i);
const rainGeo = new THREE.BufferGeometry();
rainGeo.setAttribute('position', new THREE.BufferAttribute(drops, 3));
scene.add(new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: 0x99bbff, size: 0.07 })));

// Controls
const keys = {};
const map = { ArrowLeft: 'left', ArrowRight: 'right', ' ': 'nitro' };
addEventListener('keydown', e => { if (map[e.key]) keys[map[e.key]] = true; });
addEventListener('keyup', e => { if (map[e.key]) keys[map[e.key]] = false; });
['left', 'right', 'nitro'].forEach(id => {
  $(id).onpointerdown = () => keys[id] = true;
  $(id).onpointerup = $(id).onpointerleave = $(id).onpointercancel = () => keys[id] = false;
});
let paused = false;
$('pause').onclick = () => paused = !paused;

// Game loop
let speed = 40, fuel = 100, score = 0, best = 0;
try { best = +localStorage.getItem('neonBest') || 0; } catch (e) {}
const clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (paused) return;
  const boost = keys.nitro && fuel > 0;
  fuel = Math.max(0, Math.min(100, fuel + (boost ? -30 : 8) * dt));
  speed += ((boost ? 90 : 62) - speed) * dt * 1.2;

  const steer = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  player.position.x = Math.max(-7.5, Math.min(7.5, player.position.x + steer * 11 * dt));
  player.rotation.y = -steer * 0.08;
  flames.forEach(f => { f.visible = boost; f.scale.z = rand(0.6, 1.4); });

  moving.forEach(o => { o.position.z += speed * dt; if (o.position.z > 20) o.position.z -= 400; });
  for (let i = 0; i < drops.length; i += 3) {
    drops[i + 1] -= 30 * dt; drops[i + 2] += speed * 0.3 * dt;
    if (drops[i + 1] < 0) drops[i + 1] = 20;
    if (drops[i + 2] > 8) drops[i + 2] = -60;
  }
  rainGeo.attributes.position.needsUpdate = true;

  rivals.forEach(r => {
    r.d += (r.v - speed) * dt;
    if (r.d < -30) { r.d = -30; r.v = rand(64, 74); }
    if (r.d > 140) { r.d = 140; r.v = rand(48, 58); }
    r.mesh.position.z = -r.d;
    const dx = player.position.x - r.mesh.position.x;
    if (Math.abs(r.d) < 4.2 && Math.abs(dx) < 2.3) {
      speed = 30;
      player.position.x = r.mesh.position.x + (dx < 0 ? -2.4 : 2.4);
    }
  });

  score += speed * dt;
  if (score > best) { best = score; try { localStorage.setItem('neonBest', Math.floor(best)); } catch (e) {} }

  const order = [{ name: 'You', d: 0 }, ...rivals].sort((a, b) => b.d - a.d);
  $('rank').textContent = order.slice(0, 3).map((r, i) => `${i + 1}. ${r.name}`).join('  |  ');
  $('kmh').textContent = Math.round(speed * 3.9);
  $('fuel').style.width = fuel + '%';
  $('pts').textContent = Math.floor(score);
  $('best').textContent = Math.floor(best);

  camera.position.set(player.position.x * 0.7, 4, 9);
  camera.lookAt(player.position.x * 0.8, 1.5, -10);
  camera.fov += ((boost ? 78 : 65) - camera.fov) * dt * 3;
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
}
loop();
