import * as THREE from 'three';

const LANES = [-4.6, -1.55, 1.55, 4.6];
const BEST_KEY = 'neon_racer_v4_best';
let bestScore = Number(localStorage.getItem(BEST_KEY) || 0);
const el = (id) => document.getElementById(id);
el('best').textContent = bestScore;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1220);
scene.fog = new THREE.FogExp2(0x0e1729, 0.011);

const camera = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, 0.1, 260);
const baseCam = new THREE.Vector3(0, 3.4, 8.2);
camera.position.copy(baseCam);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
document.body.appendChild(renderer.domElement);

// Procedural neon-sky environment map for wet reflections
function buildEnvMap() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#090d1a');
  sky.addColorStop(0.55, '#1e293b');
  sky.addColorStop(1, '#0f172a');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 512, 256);
  const bands = [[40, '#22d3ee'], [170, '#ec4899'], [310, '#facc15'], [430, '#38bdf8']];
  for (const [x, col] of bands) { ctx.fillStyle = col; ctx.fillRect(x, 60, 26, 110); }
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(tex).texture;
  tex.dispose(); pmrem.dispose();
  return env;
}
scene.environment = buildEnvMap();

function makeRoadMaps() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#141923'; ctx.fillRect(0, 0, 512, 512);
  const g = ctx.createLinearGradient(0, 0, 512, 0);
  g.addColorStop(0.12, 'rgba(236,72,153,0.28)');
  g.addColorStop(0.5, 'rgba(226,232,240,0.18)');
  g.addColorStop(0.88, 'rgba(34,211,238,0.28)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
  const r = document.createElement('canvas'); r.width = 256; r.height = 256;
  const rctx = r.getContext('2d');
  rctx.fillStyle = '#686868'; rctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 45; i++) {
    rctx.fillStyle = i % 2 ? '#1a1a1a' : '#9a9a9a';
    rctx.fillRect(Math.random() * 220, Math.random() * 220, 36, 14);
  }
  const map = new THREE.CanvasTexture(c); const rough = new THREE.CanvasTexture(r);
  map.wrapS = map.wrapT = rough.wrapS = rough.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 16); rough.repeat.set(2, 18);
  return { map, rough };
}

scene.add(new THREE.HemisphereLight(0x93c5fd, 0x1e1b4b, 1.1));
const keyLight = new THREE.DirectionalLight(0xe0f2fe, 1.4);
keyLight.position.set(10, 24, 14);
scene.add(keyLight);

const { map: roadMap, rough: roadRough } = makeRoadMaps();
const road = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 280), new THREE.MeshStandardMaterial({ map: roadMap, roughnessMap: roadRough, roughness: 0.25, metalness: 0.85 }));
road.rotation.x = -Math.PI / 2; road.position.z = -120; scene.add(road);

const laneLines = [];
for (let z = 14; z > -210; z -= 12) {
  [-3.1, 0, 3.1].forEach((x, idx) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 4.8), new THREE.MeshBasicMaterial({ color: idx === 1 ? 0xc084fc : 0x38bdf8 }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.03, z); scene.add(m); laneLines.push(m);
  });
}

// Bridge parapet + glowing lamps + skyline
const props = [];
const bMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45, metalness: 0.65 });
for (let i = 0; i < 42; i++) {
  const side = i % 2 ? 1 : -1;
  const z = -i * 6 + 16;
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.1, 5.6), bMat);
  rail.position.set(side * 7.8, 0.55, z);
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 1.4), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
  led.position.set(-side * 0.3, 0.15, 0); rail.add(led);
  const tower = new THREE.Mesh(new THREE.BoxGeometry(6 + (i % 4) * 2, 18 + (i % 7) * 6, 6), bMat);
  tower.position.set(side * (15 + (i % 3) * 3), tower.geometry.parameters.height / 2, z);
  const neon = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4 + (i % 5) * 2, 1.6), new THREE.MeshBasicMaterial({ color: i % 3 ? 0x38bdf8 : 0xf43f5e }));
  neon.position.set(-side * (tower.geometry.parameters.width / 2 + 0.1), 6, 0); tower.add(neon);
  scene.add(rail, tower); props.push(rail, tower);
}

// Angled rain streaks
const RAIN = 900, rainPos = new Float32Array(RAIN * 6);
for (let i = 0; i < RAIN; i++) {
  const x = (Math.random() - 0.5) * 42, y = Math.random() * 24, z = -Math.random() * 90 + 12;
  rainPos.set([x, y, z, x - 0.12, y - 1.1, z + 0.35], i * 6);
}
const rainGeo = new THREE.BufferGeometry();
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
scene.add(new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.32 })));

function makeCoupe(hex, isPlayer = false) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.18, metalness: 0.88, envMapIntensity: 1.4 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.08, metalness: 0.95 });
  const lower = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.52, 4.35), bodyMat); lower.position.y = 0.52;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.46, 2.05), glassMat); cabin.position.set(0, 0.95, 0.12);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.42), bodyMat); wing.position.set(0, 1.04, 1.88);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.16, 0.14), new THREE.MeshBasicMaterial({ color: 0xff1e42 })); tail.position.set(0, 0.62, 2.18);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 3.8), new THREE.MeshBasicMaterial({ color: isPlayer ? 0x22d3ee : hex, transparent: true, opacity: 0.42, side: THREE.DoubleSide }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = 0.12;
  g.add(lower, cabin, wing, tail, glow);
  return g;
}

const player = makeCoupe(0xfacc15, true);
player.position.set(0, 0, 2); scene.add(player);

// Exhaust sparks for Nitro
const SPARKS = 48, sparkPos = new Float32Array(SPARKS * 3);
const sparkGeo = new THREE.BufferGeometry(); sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ color: 0xfb923c, size: 0.22, transparent: true, opacity: 0.9 }));
scene.add(sparks);

// Rivals + Traffic with HTML tags
const rivals = [
  { name: 'Player_2', color: 0xe879f9, lane: 1, z: -26, ghost: false },
  { name: 'Ghost_01', color: 0x38bdf8, lane: 3, z: -48, ghost: true },
  { name: 'Racer_X', color: 0xf43f5e, lane: 0, z: -84, ghost: false }
].map((r, i) => {
  const mesh = makeCoupe(r.color, false);
  mesh.position.set(LANES[r.lane], 0, r.z);
  if (r.ghost) mesh.traverse((o) => { if (o.material && o.material.transparent !== undefined) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.62; } });
  const tag = document.createElement('div'); tag.className = 'tag'; tag.textContent = r.name; el('labels').appendChild(tag);
  scene.add(mesh);
  return { ...r, mesh, tag, prevZ: r.z, speedMod: 0.86 + i * 0.05 };
});

const input = { left: false, right: false, nitro: false };
const bindPad = (id, key) => {
  const node = el(id);
  const on = (v) => (e) => { e.preventDefault(); input[key] = v; node.classList.toggle('on', v); };
  node.addEventListener('touchstart', on(true)); node.addEventListener('touchend', on(false));
  node.addEventListener('mousedown', on(true)); window.addEventListener('mouseup', on(false));
};
bindPad('leftBtn', 'left'); bindPad('rightBtn', 'right'); bindPad('nitroBtn', 'nitro');

let state = 'start', speed = 1.0, score = 0, nitro = 100, shake = 0, last = performance.now(), audioCtx;
const setOverlay = (id, show) => el(id).classList.toggle('show', show);

function resetRun() {
  speed = 1.05; score = 0; nitro = 100; shake = 0; last = performance.now();
  player.position.set(0, 0, 2); player.rotation.z = 0;
  rivals.forEach((r, i) => { r.lane = (i + 1) % LANES.length; r.z = -34 - i * 34; r.prevZ = r.z; r.mesh.position.set(LANES[r.lane], 0, r.z); });
  setOverlay('startOverlay', false); setOverlay('pauseOverlay', false); setOverlay('gameOverOverlay', false);
  state = 'playing';
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
}
el('startBtn').onclick = resetRun; el('restartBtn').onclick = resetRun;
el('resumeBtn').onclick = () => { state = 'playing'; last = performance.now(); setOverlay('pauseOverlay', false); };
el('pauseBtn').onclick = () => { if (state === 'playing') { state = 'paused'; setOverlay('pauseOverlay', true); } };

const proj = new THREE.Vector3();
function loop(now = performance.now()) {
  requestAnimationFrame(loop);
  const dt = Math.min((now - last) / 16.6667, 2.0); last = now;

  if (state === 'playing') {
    const boost = input.nitro && nitro > 2;
    nitro = boost ? Math.max(0, nitro - 0.85 * dt) : Math.min(100, nitro + 0.16 * dt);
    speed = THREE.MathUtils.lerp(speed, boost ? 2.04 : Math.min(1.25 + score * 4e-6, 1.72), 0.07 * dt);
    camera.fov = THREE.MathUtils.lerp(camera.fov, boost ? 78 : 66, 0.1 * dt);
    camera.updateProjectionMatrix();

    score += Math.round(speed * (boost ? 16 : 7) * dt);
    el('speed').textContent = Math.round(speed * 115); el('score').textContent = score; el('nitroFill').style.width = `${nitro}%`;

    const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    player.position.x = THREE.MathUtils.clamp(player.position.x + steer * 0.18 * dt, -5.6, 5.6);
    player.rotation.z = THREE.MathUtils.lerp(player.rotation.z, -steer * 0.12, 0.18 * dt);

    roadMap.offset.y -= speed * 0.032 * dt; roadRough.offset.y -= speed * 0.036 * dt;
    laneLines.forEach((l) => { l.position.z += speed * 1.4 * dt; if (l.position.z > 18) l.position.z -= 228; });
    props.forEach((p) => { p.position.z += speed * 1.4 * dt; if (p.position.z > 22) p.position.z -= 252; });

    for (let i = 0; i < SPARKS; i++) {
      const side = i % 2 ? 0.65 : -0.65;
      sparkPos[i * 3] = player.position.x + side + (Math.random() - 0.5) * 0.25;
      sparkPos[i * 3 + 1] = boost ? 0.35 + Math.random() * 0.45 : -20;
      sparkPos[i * 3 + 2] = player.position.z + 2.3 + Math.random() * 1.8;
    }
    sparkGeo.attributes.position.needsUpdate = true;

    for (const r of rivals) {
      r.prevZ = r.z; r.z += speed * r.speedMod * dt;
      if (r.z > 16) { r.lane = Math.floor(Math.random() * LANES.length); r.z = -135 - Math.random() * 45; r.prevZ = r.z; }
      r.mesh.position.set(THREE.MathUtils.lerp(r.mesh.position.x, LANES[r.lane], 0.08 * dt), 0, r.z);
      const dx = Math.abs(player.position.x - r.mesh.position.x);
      if (dx < 1.85 && player.position.z >= Math.min(r.prevZ, r.z) - 2.1 && player.position.z <= Math.max(r.prevZ, r.z) + 2.1) {
        state = 'gameover'; shake = 0.9;
        if (score > bestScore) { bestScore = score; localStorage.setItem(BEST_KEY, String(bestScore)); el('best').textContent = bestScore; }
        el('finalScore').textContent = `Score: ${score}`; setOverlay('gameOverOverlay', true); break;
      }
    }
  }

  for (const r of rivals) {
    proj.copy(r.mesh.position).setY(1.85).project(camera);
    const vis = proj.z < 1 && r.z < 10 && r.z > -115;
    r.tag.style.display = vis ? 'block' : 'none';
    if (vis) { r.tag.style.left = `${(proj.x * 0.5 + 0.5) * innerWidth}px`; r.tag.style.top = `${(-proj.y * 0.5 + 0.5) * innerHeight}px`; }
  }

  if (shake > 0.01) { camera.position.set(baseCam.x + (Math.random() - 0.5) * shake, baseCam.y + (Math.random() - 0.5) * shake, baseCam.z); shake *= Math.pow(0.86, dt); }
  else camera.position.lerp(new THREE.Vector3(player.position.x * 0.35, baseCam.y, baseCam.z), 0.12);
  camera.lookAt(player.position.x * 0.4, 1.0, -16);
  renderer.render(scene, camera);
}

addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
loop();
