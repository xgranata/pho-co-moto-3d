import * as THREE from "../vendor/three.module.js";

const canvas = document.getElementById("game");
const hud = document.getElementById("hud");
const startPanel = document.getElementById("start");
const endPanel = document.getElementById("end");
const touch = document.getElementById("touch");
const timeEl = document.getElementById("time");
const scoreEl = document.getElementById("score");
const gateEl = document.getElementById("gate");
const speedEl = document.getElementById("speed");
const guideEl = document.getElementById("guide");

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xd7c0a4, 70, 210);

const skyCanvas = document.createElement("canvas");
skyCanvas.width = 16;
skyCanvas.height = 256;
const skyCtx = skyCanvas.getContext("2d");
const skyGrad = skyCtx.createLinearGradient(0, 0, 0, 256);
skyGrad.addColorStop(0, "#7ea0b8");
skyGrad.addColorStop(0.45, "#d7c2a4");
skyGrad.addColorStop(1, "#e7c9a4");
skyCtx.fillStyle = skyGrad;
skyCtx.fillRect(0, 0, 16, 256);
const skyTex = new THREE.CanvasTexture(skyCanvas);
skyTex.colorSpace = THREE.SRGBColorSpace;
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(260, 20, 12),
  new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }),
);
scene.add(sky);

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 280);
scene.add(new THREE.HemisphereLight(0xffe6cc, 0x5a4638, 0.95));
const sun = new THREE.DirectionalLight(0xffc48a, 1.25);
sun.position.set(18, 22, -8);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.near = 2;
sun.shadow.camera.far = 70;
sun.shadow.camera.left = -24;
sun.shadow.camera.right = 24;
sun.shadow.camera.top = 24;
sun.shadow.camera.bottom = -24;
scene.add(sun);
scene.add(sun.target);
const shopGlow = new THREE.PointLight(0xffb15a, 1.2, 16);
scene.add(shopGlow);

function canvasTexture(draw, repeatX, repeatY) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  draw(c.getContext("2d"));
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const brickTex = canvasTexture((g) => {
  g.fillStyle = "#3f3a36";
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 12) {
    const shift = (y / 12) % 2 === 0 ? 0 : 10;
    for (let x = -10; x < 256; x += 20) {
      const shade = 62 + ((x * 13 + y * 7) % 22);
      g.fillStyle = `rgb(${shade + 10},${shade + 4},${shade})`;
      g.fillRect(x + shift + 1, y + 1, 18, 10);
    }
  }
}, 2, 8);

const plaster = (hex) => new THREE.MeshLambertMaterial({ color: hex });
const mats = {
  road: new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.38, metalness: 0.08 }),
  walk: new THREE.MeshLambertMaterial({ map: canvasTexture((g) => {
    g.fillStyle = "#6d655c";
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 80; i++) {
      g.fillStyle = `rgba(40,32,26,${0.04 + (i % 5) * 0.02})`;
      g.fillRect((i * 37) % 256, (i * 53) % 256, 18, 10);
    }
  }, 18, 22) }),
  bike: plaster(0xb4332a),
  rider: plaster(0x2c3340),
  tire: plaster(0x1c1c1c),
  finish: plaster(0xc4452d),
  lantern: new THREE.MeshLambertMaterial({ color: 0xd23a2f, emissive: 0x6a140e }),
  wire: plaster(0x1a1a1a),
  shutter: plaster(0x6e2a24),
  awning: plaster(0xc4a15a),
  window: new THREE.MeshLambertMaterial({ color: 0xf0d7a2, emissive: 0x5a3a12 }),
  check: new THREE.MeshLambertMaterial({ color: 0xf0c14a, emissive: 0x6a4a10 }),
};
const facades = [0xe0b15a, 0xd9846a, 0x8fb39a, 0xf0e2c4, 0xc9d7e2, 0xc4a46a, 0xe7c7b0, 0xb7c48a];

const colliders = [];
const ROAD_HALF = 3.55;
const TIME_LIMIT = 200;

// A longer wander through narrow streets. Each point after the start is a checkpoint.
const route = [
  { x: 0, z: 6 },
  { x: 0, z: 110 },
  { x: 72, z: 110 },
  { x: 72, z: 36 },
  { x: 150, z: 36 },
  { x: 150, z: 140 },
  { x: 70, z: 140 },
  { x: 70, z: 230 },
  { x: 156, z: 230 },
  { x: 156, z: 310 },
  { x: 78, z: 310 },
  { x: 78, z: 400 },
  { x: 160, z: 400 },
  { x: 160, z: 490 },
  { x: 84, z: 490 },
  { x: 84, z: 580 },
  { x: 168, z: 580 },
  { x: 168, z: 670 },
  { x: 90, z: 670 },
];

function addBox(w, h, d, mat, x, y, z, solid = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  if (solid) {
    colliders.push({
      minX: x - w / 2,
      maxX: x + w / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
    });
  }
  return mesh;
}

function distToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const len2 = dx * dx + dz * dz || 1;
  let t = ((px - ax) * dx + (pz - az) * dz) / len2;
  t = Math.max(0, Math.min(1, t));
  const qx = ax + dx * t;
  const qz = az + dz * t;
  return Math.hypot(px - qx, pz - qz);
}

function overlapsRoad(x, z, radius) {
  for (let i = 0; i < route.length - 1; i++) {
    const a = route[i];
    const b = route[i + 1];
    if (distToSegment(x, z, a.x, a.z, b.x, b.z) < ROAD_HALF + radius) return true;
  }
  return false;
}

function onStreet(x, z, pad = 0.35) {
  for (let i = 0; i < route.length - 1; i++) {
    const a = route[i];
    const b = route[i + 1];
    if (distToSegment(x, z, a.x, a.z, b.x, b.z) <= ROAD_HALF + pad) return true;
  }
  for (const p of route) {
    if (Math.hypot(x - p.x, z - p.z) <= 6.8) return true;
  }
  const end = route[route.length - 1];
  const prev = route[route.length - 2];
  const dx = end.x - prev.x;
  const dz = end.z - prev.z;
  const len = Math.hypot(dx, dz) || 1;
  if (distToSegment(x, z, end.x, end.z, end.x + (dx / len) * 26, end.z + (dz / len) * 26) <= ROAD_HALF + pad) {
    return true;
  }
  return false;
}

function roadAnchor(x, z) {
  let best = { x, z, d: Infinity };
  for (let i = 0; i < route.length - 1; i++) {
    const a = route[i];
    const b = route[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len2 = dx * dx + dz * dz || 1;
    let t = ((x - a.x) * dx + (z - a.z) * dz) / len2;
    t = Math.max(0, Math.min(1, t));
    const qx = a.x + dx * t;
    const qz = a.z + dz * t;
    const d = Math.hypot(x - qx, z - qz);
    if (d < best.d) best = { x: qx, z: qz, d };
  }
  return best;
}

function cameraSpot(x, z) {
  return onStreet(x, z, 1.15) && !hitsSolid(x, z, 0.55);
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function roadHeading(x, z, nextIndex) {
  let bestI = 0;
  let bestD = Infinity;
  for (let i = 0; i < route.length - 1; i++) {
    const a = route[i];
    const b = route[i + 1];
    const d = distToSegment(x, z, a.x, a.z, b.x, b.z);
    if (d < bestD) {
      bestD = d;
      bestI = i;
    }
  }
  const a = route[bestI];
  const b = route[bestI + 1];
  let yaw = Math.atan2(b.x - a.x, b.z - a.z);
  const goal = checkpoints[Math.min(nextIndex, checkpoints.length - 1)];
  if (goal) {
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    if ((goal.x - x) * fx + (goal.z - z) * fz < -1) yaw += Math.PI;
  }
  return yaw;
}

function nearCorner(x, z, radius) {
  for (let i = 1; i < route.length - 1; i++) {
    if (Math.hypot(x - route[i].x, z - route[i].z) < radius) return true;
  }
  return false;
}

function addTurnMark(x, z, yaw) {
  const mat = new THREE.MeshBasicMaterial({ color: 0xf0c14a });
  const group = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 1.5), mat);
  shaft.position.z = -0.15;
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 1.05), mat);
  const right = left.clone();
  left.position.set(-0.32, 0, 0.62);
  right.position.set(0.32, 0, 0.62);
  left.rotation.y = 0.72;
  right.rotation.y = -0.72;
  group.add(shaft, left, right);
  group.position.set(x, 0.08, z);
  group.rotation.y = yaw;
  scene.add(group);
}

function addShophouse(x, z, yaw, color, h, seed = 0) {
  const group = new THREE.Group();
  const width = 5.1 + (seed % 3) * 0.35;
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, h, 6.4), plaster(color));
  body.position.y = h / 2;
  const bandColor = seed % 2 === 0 ? 0x8d6a45 : 0x6e5340;
  const band = new THREE.Mesh(new THREE.BoxGeometry(width + 0.1, 2.4, 0.12), plaster(bandColor));
  band.position.set(0, 1.2, 3.22);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.3, 0.16, 6.7), plaster(0x6d6258));
  roof.position.y = h + 0.04;
  group.add(body, band, roof);
  const shutterMat = seed % 3 === 0 ? mats.shutter : plaster(seed % 3 === 1 ? 0x3e4a3a : 0x5a4030);
  const slats = 4 + (seed % 3);
  for (let s = 0; s < slats; s++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(2.6 + (seed % 2) * 0.6, 0.07, 0.06), shutterMat);
    slat.position.set(0, 0.42 + s * 0.3, 3.28);
    group.add(slat);
  }
  if (seed % 2 === 0) {
    const awning = new THREE.Mesh(new THREE.BoxGeometry(3.2 + (seed % 3) * 0.3, 0.08, 0.7), mats.awning);
    awning.position.set(0, 2.3, 3.5);
    group.add(awning);
  }
  const windows = seed % 2 === 0 ? [-1.2, 1.2] : [0];
  for (const wx of windows) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.05, 0.08), plaster(0x5c4636));
    frame.position.set(wx, 3.55 + (seed % 3) * 0.08, 3.24);
    const lit = seed % 4 !== 1;
    const win = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.86, 0.06),
      lit ? mats.window : plaster(0x3a332c),
    );
    win.position.set(wx, 3.55 + (seed % 3) * 0.08, 3.3);
    group.add(frame, win);
  }
  if (h > 7.2) {
    const balcony = new THREE.Mesh(new THREE.BoxGeometry(width * 0.7, 0.08, 0.55), plaster(0x7a7066));
    balcony.position.set(0, 5.1, 3.4);
    group.add(balcony);
  }
  group.position.set(x, 0, z);
  group.rotation.y = yaw;
  group.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  scene.add(group);
  const sideways = Math.abs(Math.sin(yaw)) > 0.5;
  const extX = sideways ? 3.05 : 2.45;
  const extZ = sideways ? 2.45 : 3.05;
  colliders.push({ minX: x - extX, maxX: x + extX, minZ: z - extZ, maxZ: z + extZ });
}

function addLantern(x, y, z) {
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.7, 5), mats.wire);
  cord.position.set(x, y + 0.48, z);
  scene.add(cord);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mats.lantern);
  lamp.scale.set(1, 1.35, 1);
  lamp.position.set(x, y, z);
  scene.add(lamp);
  const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.028, 0.18, 6), mats.awning);
  tassel.position.set(x, y - 0.26, z);
  scene.add(tassel);
}

function addSign(x, y, z, yaw, text) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = "#1d4e78";
  g.fillRect(0, 0, 256, 64);
  g.fillStyle = "#f4efe6";
  g.font = "bold 28px sans-serif";
  g.textAlign = "center";
  g.fillText(text, 128, 42);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.42), new THREE.MeshLambertMaterial({ map: tex }));
  sign.position.set(x, y, z);
  sign.rotation.y = yaw;
  scene.add(sign);
}

function scooterBounds(x, z, yaw, scale) {
  const alongX = Math.abs(Math.sin(yaw)) > 0.5;
  const halfLen = 0.72 * scale;
  const halfWid = 0.36 * scale;
  return alongX
    ? { minX: x - halfLen, maxX: x + halfLen, minZ: z - halfWid, maxZ: z + halfWid }
    : { minX: x - halfWid, maxX: x + halfWid, minZ: z - halfLen, maxZ: z + halfLen };
}

function addScooter(x, z, color, yaw = 0, scale = 1, rider = false) {
  const group = new THREE.Group();
  const paint = plaster(color);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.7), paint);
  deck.position.set(0, 0.34, -0.02);
  const shield = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.08), paint);
  shield.position.set(0, 0.58, 0.38);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.36), mats.tire);
  seat.position.set(0, 0.62, -0.22);
  const wheelF = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.035, 6, 12), mats.tire);
  wheelF.rotation.y = Math.PI / 2;
  wheelF.position.set(0, 0.2, 0.4);
  const wheelB = wheelF.clone();
  wheelB.position.z = -0.38;
  group.add(deck, shield, seat, wheelF, wheelB);
  if (rider) {
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.28, 3, 6), plaster(0x2a4a62));
    body.position.set(0, 1.02, -0.08);
    const hat = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), plaster(0xe8d7a8));
    hat.scale.set(1.15, 0.55, 1.15);
    hat.position.set(0, 1.32, -0.04);
    group.add(body, hat);
  }
  group.scale.setScalar(scale);
  group.position.set(x, 0, z);
  group.rotation.y = yaw;
  group.traverse((obj) => {
    if (obj.isMesh) obj.castShadow = true;
  });
  scene.add(group);
  const collider = scooterBounds(x, z, yaw, scale);
  colliders.push(collider);
  return { group, collider };
}

function addStall(x, z, yaw) {
  const group = new THREE.Group();
  const table = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.72, 0.78), plaster(0x8a5a32));
  table.position.y = 0.36;
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.92), plaster(0xc4452d));
  cloth.position.y = 0.76;
  const goods = [0xe2b23a, 0x3f8f4a, 0xd2652c];
  goods.forEach((hex, i) => {
    const item = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), plaster(hex));
    item.position.set(-0.32 + i * 0.32, 0.9, 0.08);
    group.add(item);
  });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), plaster(0x5a4030));
  pole.position.set(0.55, 1.45, -0.1);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 1.05), plaster(0xe7c36a));
  canopy.position.set(0, 2.15, 0);
  const vendor = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.42, 3, 6), plaster(0x3d5c48));
  vendor.position.set(-0.15, 0.7, -0.62);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.16, 8), plaster(0xd9c48a));
  hat.position.set(-0.15, 1.12, -0.62);
  group.add(table, cloth, pole, canopy, vendor, hat);
  group.position.set(x, 0, z);
  group.rotation.y = yaw;
  group.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  scene.add(group);
  colliders.push({ minX: x - 0.46, maxX: x + 0.46, minZ: z - 0.38, maxZ: z + 0.38 });
}

const movers = [];
let audioCtx = null;
let engineOsc = null;
let engineGain = null;

function ensureAudio() {
  if (audioCtx) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  audioCtx = new Ctx();
  engineOsc = audioCtx.createOscillator();
  engineGain = audioCtx.createGain();
  engineOsc.type = "sawtooth";
  engineOsc.frequency.value = 70;
  engineGain.gain.value = 0;
  engineOsc.connect(engineGain);
  engineGain.connect(audioCtx.destination);
  engineOsc.start();
}

function setEngine(speed, playing) {
  if (!audioCtx) return;
  engineOsc.frequency.setTargetAtTime(68 + speed * 7, audioCtx.currentTime, 0.08);
  engineGain.gain.setTargetAtTime(playing ? 0.025 : 0, audioCtx.currentTime, 0.08);
}

function thud() {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.frequency.value = 90;
  gain.gain.value = 0.05;
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.18);
  osc.stop(audioCtx.currentTime + 0.2);
}

const ground = new THREE.Mesh(new THREE.PlaneGeometry(480, 780), mats.walk);
ground.rotation.x = -Math.PI / 2;
ground.position.set(90, 0, 340);
ground.receiveShadow = true;
scene.add(ground);

const checkpoints = [];
for (let i = 0; i < route.length - 1; i++) {
  const a = route[i];
  const b = route[i + 1];
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len = Math.hypot(dx, dz);
  const yaw = Math.atan2(dx, dz);
  const road = new THREE.Mesh(new THREE.BoxGeometry(ROAD_HALF * 2, 0.05, len + 8), mats.road);
  road.position.set((a.x + b.x) / 2, 0.03, (a.z + b.z) / 2);
  road.rotation.y = yaw;
  road.receiveShadow = true;
  scene.add(road);

  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, len + 6), plaster(0x8a8178));
    const leftX = -Math.cos(yaw);
    const leftZ = Math.sin(yaw);
    curb.position.set((a.x + b.x) / 2 + leftX * side * (ROAD_HALF + 0.16), 0.06, (a.z + b.z) / 2 + leftZ * side * (ROAD_HALF + 0.16));
    curb.rotation.y = yaw;
    curb.receiveShadow = true;
    scene.add(curb);
  }

  const dirX = dx / len;
  const dirZ = dz / len;
  const leftX = -dirZ;
  const leftZ = dirX;
  let houseIndex = 0;
  for (let t = 12; t < len - 12; t += 7) {
    for (const side of [1, -1]) {
      const hx = a.x + dirX * t + leftX * side * 7.7;
      const hz = a.z + dirZ * t + leftZ * side * 7.7;
      if (overlapsRoad(hx, hz, 3.2) || nearCorner(hx, hz, 13)) continue;
      const faceYaw = Math.atan2(-leftX * side, -leftZ * side);
      const tint = facades[(houseIndex + i) % facades.length];
      addShophouse(hx, hz, faceYaw, tint, 6.2 + ((houseIndex * 3 + i) % 6) * 0.38, houseIndex + i);
      houseIndex += 1;
    }
    if (Math.floor(t) % 14 < 7) {
      const hang = (Math.floor(t / 14) + i) % 2 === 0 ? 1 : -1;
      addLantern(a.x + dirX * t + leftX * hang * 2.15, 5.35, a.z + dirZ * t + leftZ * hang * 2.15);
      const wire = new THREE.Mesh(new THREE.BoxGeometry(ROAD_HALF * 2 + 0.4, 0.025, 0.025), mats.wire);
      wire.position.set(a.x + dirX * t, 5.85, a.z + dirZ * t);
      wire.rotation.y = yaw + Math.PI / 2;
      scene.add(wire);
    }
    if (houseIndex % 5 === 0) {
      const names = ["Hàng Bạc", "Tạ Hiện", "Mã Mây", "Hàng Gai", "Cà phê"];
      addSign(
        a.x + dirX * t + leftX * 4.05,
        2.85,
        a.z + dirZ * t + leftZ * 4.05,
        Math.atan2(-leftX, -leftZ),
        names[houseIndex % names.length],
      );
    }
  }

    if (i > 0 && i % 2 === 1) {
    const side = i % 4 === 1 ? 3.05 : -3.05;
    const ox = a.x + dirX * (len * 0.55) + leftX * side;
    const oz = a.z + dirZ * (len * 0.55) + leftZ * side;
    addScooter(ox, oz, i % 3 === 0 ? 0x1f4e79 : 0xb4332a, yaw, 1.1);
  }

  // Parked bikes and a stall stay on the curb, so the middle of the street stays rideable.
  for (let t = 12; t < len - 10; t += 16) {
    const side = (Math.floor(t) + i) % 2 === 0 ? 1 : -1;
    addScooter(
      a.x + dirX * t + leftX * side * 3.12,
      a.z + dirZ * t + leftZ * side * 3.12,
      [0x222222, 0x1f4e79, 0x8a3030, 0x24543a][(i + Math.floor(t)) % 4],
      yaw + side * 0.12,
      1.12,
    );
  }
  if (len > 40) {
    addStall(a.x + dirX * 22 + leftX * 3.18, a.z + dirZ * 22 + leftZ * 3.18, yaw);
  }
}

for (let i = 1; i < route.length; i++) {
  const p = route[i];
  const pad = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.05, 14.2), mats.road);
  pad.position.set(p.x, 0.03, p.z);
  scene.add(pad);
  const prevGate = route[i - 1];
  const nextGate = route[i + 1];
  let gateX = p.x;
  let gateZ = p.z;
  let gateYaw = Math.atan2(p.x - prevGate.x, p.z - prevGate.z);
  if (nextGate) {
    const outX = nextGate.x - p.x;
    const outZ = nextGate.z - p.z;
    const outLen = Math.hypot(outX, outZ) || 1;
    gateX = p.x + (outX / outLen) * 7;
    gateZ = p.z + (outZ / outLen) * 7;
    gateYaw = Math.atan2(outX, outZ);
    const inX = p.x - prevGate.x;
    const inZ = p.z - prevGate.z;
    const inLen = Math.hypot(inX, inZ) || 1;
    addTurnMark(p.x - (inX / inLen) * 9, p.z - (inZ / inLen) * 9, gateYaw);
  }
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.55, 0.16, 10, 28),
    i === route.length - 1 ? mats.finish : mats.check,
  );
  ring.rotation.y = gateYaw;
  ring.position.set(gateX, 1.7, gateZ);
  scene.add(ring);
  const glow = new THREE.Mesh(
    new THREE.CircleGeometry(1.35, 24),
    new THREE.MeshBasicMaterial({
      color: i === route.length - 1 ? 0xc4452d : 0xf0c14a,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  glow.rotation.y = gateYaw;
  glow.position.set(gateX, 1.7, gateZ);
  scene.add(glow);
  checkpoints.push({ x: gateX, z: gateZ, ring, glow, finish: i === route.length - 1 });
}

// Round 2: slow scooters riding the lane, so the street is not empty.
for (let i = 0; i < route.length - 1; i += 2) {
  const a = route[i];
  const b = route[i + 1];
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len = Math.hypot(dx, dz);
  const yaw = Math.atan2(dx, dz);
  const side = i % 4 === 0 ? 2.2 : -2.2;
  const leftX = -dz / len;
  const leftZ = dx / len;
  const startX = a.x + (dx / len) * 18 + leftX * side;
  const startZ = a.z + (dz / len) * 18 + leftZ * side;
  const made = addScooter(startX, startZ, 0xc45a32, yaw, 1.28, true);
  movers.push({
    group: made.group,
    collider: made.collider,
    x: startX,
    z: startZ,
    yaw,
    scale: 1.28,
    dirX: dx / len,
    dirZ: dz / len,
    min: 10,
    max: len - 8,
    traveled: 18,
    speed: 3.2 + (i % 3) * 0.4,
    originX: a.x + leftX * side,
    originZ: a.z + leftZ * side,
  });
}

const end = route[route.length - 1];
const prev = route[route.length - 2];
const endYaw = Math.atan2(end.x - prev.x, end.z - prev.z);
const endFx = Math.sin(endYaw);
const endFz = Math.cos(endYaw);
const endRx = Math.cos(endYaw);
const endRz = -Math.sin(endYaw);
const overrun = new THREE.Mesh(new THREE.BoxGeometry(ROAD_HALF * 2, 0.05, 28), mats.road);
overrun.position.set(end.x + endFx * 14, 0.03, end.z + endFz * 14);
overrun.rotation.y = endYaw;
scene.add(overrun);
for (const side of [-1, 1]) {
  const curb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 26), plaster(0x8a8178));
  curb.position.set(end.x + endFx * 13 + endRx * side * (ROAD_HALF + 0.16), 0.06, end.z + endFz * 13 + endRz * side * (ROAD_HALF + 0.16));
  curb.rotation.y = endYaw;
  scene.add(curb);
}
addBox(0.28, 3.4, 0.28, mats.finish, end.x + endRx * 2.4, 1.7, end.z + endRz * 2.4, false);
addBox(0.28, 3.4, 0.28, mats.finish, end.x - endRx * 2.4, 1.7, end.z - endRz * 2.4, false);
const finishBar = addBox(5.2, 0.22, 0.22, mats.finish, end.x, 3.3, end.z, false);
finishBar.rotation.y = endYaw + Math.PI / 2;
for (const dist of [-16, -9, 7, 14, 21]) {
  for (const side of [-1, 1]) {
    addShophouse(
      end.x + endFx * dist + endRx * side * 6.6,
      end.z + endFz * dist + endRz * side * 6.6,
      Math.atan2(-endRx * side, -endRz * side),
      facades[(Math.abs(dist) + side + 8) % facades.length],
      6.8 + (Math.abs(dist) % 3) * 0.3,
      Math.abs(dist) + side + 6,
    );
  }
  addLantern(end.x + endFx * dist + endRx * 2.1, 5.35, end.z + endFz * dist + endRz * 2.1);
}

const bike = new THREE.Group();
const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.95), mats.bike);
body.position.set(0, 0.5, -0.02);
const tank = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mats.bike);
tank.scale.set(0.9, 0.7, 1.3);
tank.position.set(0, 0.68, 0.18);
const seat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.4), mats.tire);
seat.position.set(0, 0.7, -0.28);
const jacket = plaster(0x1f6f8a);
const rider = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.38, 4, 8), jacket);
rider.position.set(0, 1.1, -0.1);
rider.rotation.x = 0.28;
const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), plaster(0xe23b2f));
helmet.scale.set(1.15, 0.7, 1.15);
helmet.position.set(0, 1.46, -0.02);
const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.34, 3, 6), jacket);
armL.position.set(-0.22, 1.08, 0.18);
armL.rotation.x = 1.05;
const armR = armL.clone();
armR.position.x = 0.22;
const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.28, 3, 6), plaster(0x243044));
legL.position.set(-0.12, 0.62, -0.02);
const legR = legL.clone();
legR.position.x = 0.12;
const wheelF = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 16), mats.tire);
wheelF.rotation.y = Math.PI / 2;
wheelF.position.set(0, 0.26, 0.58);
const wheelB = wheelF.clone();
wheelB.position.z = -0.5;
const bar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.04), mats.tire);
bar.position.set(0, 0.92, 0.4);
bike.add(body, tank, seat, rider, helmet, armL, armR, legL, legR, wheelF, wheelB, bar);
bike.traverse((obj) => {
  if (obj.isMesh) obj.castShadow = true;
});
scene.add(bike);

const keys = { gas: false, brake: false, left: false, right: false };
const state = {
  mode: "menu",
  x: 0,
  z: 6,
  yaw: 0,
  speed: 0,
  time: 0,
  score: 0,
  hits: 0,
  invuln: 0,
  next: 0,
};

function resetRun() {
  state.x = route[0].x;
  state.z = route[0].z;
  state.yaw = 0;
  state.speed = 0;
  state.time = 0;
  state.score = 0;
  state.hits = 0;
  state.invuln = 0;
  state.next = 0;
  bike.position.set(state.x, 0, state.z);
  bike.rotation.set(0, 0, 0);
  for (const c of checkpoints) {
    c.ring.visible = true;
    c.glow.visible = true;
  }
}

function hitsSolid(x, z, radius) {
  for (const c of colliders) {
    const nx = Math.max(c.minX, Math.min(x, c.maxX));
    const nz = Math.max(c.minZ, Math.min(z, c.maxZ));
    const dx = x - nx;
    const dz = z - nz;
    if (dx * dx + dz * dz < radius * radius) return true;
  }
  return false;
}

function showEnd(won) {
  state.mode = "end";
  hud.classList.add("hidden");
  touch.classList.add("hidden");
  endPanel.classList.remove("hidden");
  document.getElementById("end-kicker").textContent = won ? "Về đích" : "Hết giờ";
  document.getElementById("end-title").textContent = won ? "Xong!" : "Chưa tới đích";
  document.getElementById("end-detail").textContent = won
    ? `Thời gian ${state.time.toFixed(1)}s · Điểm ${Math.round(state.score)} · Va chạm ${state.hits}`
    : `Hết ${TIME_LIMIT} giây. Qua ${state.next}/${checkpoints.length} trạm.`;
}

function begin() {
  ensureAudio();
  if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  resetRun();
  state.mode = "play";
  startPanel.classList.add("hidden");
  endPanel.classList.add("hidden");
  hud.classList.remove("hidden");
  if (window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 820) {
    touch.classList.remove("hidden");
  }
}

document.getElementById("btn-start").addEventListener("click", begin);
document.getElementById("btn-again").addEventListener("click", begin);

window.addEventListener("keydown", (e) => {
  if (e.code === "ArrowUp" || e.code === "KeyW") keys.gas = true;
  if (e.code === "ArrowDown" || e.code === "KeyS") keys.brake = true;
  if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = true;
  if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = true;
  if ((e.code === "Enter" || e.code === "Space") && state.mode !== "play") begin();
});
window.addEventListener("keyup", (e) => {
  if (e.code === "ArrowUp" || e.code === "KeyW") keys.gas = false;
  if (e.code === "ArrowDown" || e.code === "KeyS") keys.brake = false;
  if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = false;
  if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = false;
});

for (const btn of touch.querySelectorAll("button")) {
  const key = btn.dataset.key;
  const set = (v) => {
    keys[key] = v;
  };
  btn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    set(true);
  });
  btn.addEventListener("pointerup", () => set(false));
  btn.addEventListener("pointerleave", () => set(false));
  btn.addEventListener("pointercancel", () => set(false));
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
const camPos = new THREE.Vector3(0, 3.2, 1);
const camLook = new THREE.Vector3();

function tick() {
  const dt = Math.min(clock.getDelta(), 0.05);
  shopGlow.position.set(state.x, 2.4, state.z + 4);
  for (const m of movers) {
    m.traveled += m.speed * dt;
    if (m.traveled > m.max) m.traveled = m.min;
    m.x = m.originX + m.dirX * m.traveled;
    m.z = m.originZ + m.dirZ * m.traveled;
    m.group.position.set(m.x, 0, m.z);
    const box = scooterBounds(m.x, m.z, m.yaw, m.scale);
    m.collider.minX = box.minX;
    m.collider.maxX = box.maxX;
    m.collider.minZ = box.minZ;
    m.collider.maxZ = box.maxZ;
  }
  sky.position.set(state.x, 0, state.z);
  sun.position.set(state.x + 18, 22, state.z - 8);
  sun.target.position.set(state.x, 0, state.z);
  sun.target.updateMatrixWorld();

  if (state.mode === "play") {
    state.time += dt;
    state.invuln = Math.max(0, state.invuln - dt);
    if (keys.gas) state.speed += 12 * dt;
    else state.speed -= 5 * dt;
    if (keys.brake) state.speed -= 20 * dt;
    state.speed = Math.max(0, Math.min(13.5, state.speed));
    const steer = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    state.yaw -= steer * 1.55 * dt * (0.45 + state.speed / 13.5);

    const nx = state.x + Math.sin(state.yaw) * state.speed * dt;
    const nz = state.z + Math.cos(state.yaw) * state.speed * dt;
    const radius = 0.42;
    const free = (x, z) => onStreet(x, z) && !hitsSolid(x, z, radius);
    let blocked = false;
    if (free(nx, nz)) {
      state.x = nx;
      state.z = nz;
    } else if (free(nx, state.z)) {
      blocked = true;
      state.x = nx;
      state.speed *= 0.94;
    } else if (free(state.x, nz)) {
      blocked = true;
      state.z = nz;
      state.speed *= 0.94;
    } else {
      blocked = true;
      state.speed *= 0.55;
      if (state.invuln <= 0) {
        state.hits += 1;
        state.score = Math.max(0, state.score - 20);
        state.invuln = 0.55;
        thud();
      }
    }
    if (blocked) {
      const anchor = roadAnchor(state.x, state.z);
      const gate = checkpoints[state.next];
      const pulls = [anchor];
      if (gate) pulls.push(gate);
      for (const goal of pulls) {
        const dx = goal.x - state.x;
        const dz = goal.z - state.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.2) continue;
        const pull = Math.min(0.55, dist);
        const px = state.x + (dx / dist) * pull;
        const pz = state.z + (dz / dist) * pull;
        if (free(px, pz)) {
          state.x = px;
          state.z = pz;
          break;
        }
      }
    }

    const target = checkpoints[state.next];
    if (target && Math.hypot(state.x - target.x, state.z - target.z) < 3.2) {
      target.ring.visible = false;
      target.glow.visible = false;
      state.next += 1;
      state.score += 120;
      if (target.finish) {
        state.score += Math.max(0, 500 - state.time * 2);
        showEnd(true);
      }
    } else if (state.time >= TIME_LIMIT) {
      showEnd(false);
    }

    state.score += state.speed * dt * 1.4;
    bike.position.set(state.x, 0, state.z);
    bike.rotation.y = state.yaw;
    bike.rotation.z = -steer * 0.16;

    timeEl.textContent = Math.max(0, TIME_LIMIT - state.time).toFixed(1);
    scoreEl.textContent = String(Math.round(state.score));
    gateEl.textContent = `${state.next}/${checkpoints.length}`;
    speedEl.textContent = `${Math.round(state.speed * 6)} km/h`;
    const aim = checkpoints[state.next];
    if (aim) {
      const want = Math.atan2(aim.x - state.x, aim.z - state.z);
      let turn = want - state.yaw;
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      guideEl.style.transform = `rotate(${(-turn * 180) / Math.PI}deg)`;
    }
    setEngine(state.speed, true);
  } else {
    setEngine(0, false);
    for (const c of checkpoints) c.ring.rotation.z += dt * 0.8;
  }

  const roadYaw = roadHeading(state.x, state.z, state.next);
  const offRoad = Math.abs(angleDiff(roadYaw, state.yaw)) > 0.95;
  const camYaw = offRoad && state.mode === "play" ? roadYaw : state.yaw;
  const fx = Math.sin(camYaw);
  const fz = Math.cos(camYaw);
  const rx = Math.cos(camYaw);
  const rz = -Math.sin(camYaw);
  const anchor = roadAnchor(state.x, state.z);
  const camX = state.x * 0.35 + anchor.x * 0.65;
  const camZ = state.z * 0.35 + anchor.z * 0.65;
  let placed = false;
  for (let back = 5.4; back >= 1.2 && !placed; back -= 0.25) {
    for (const side of [0, 0.6, -0.6, 1.1, -1.1]) {
      const cx = camX - fx * back + rx * side;
      const cz = camZ - fz * back + rz * side;
      if (cameraSpot(cx, cz)) {
        camPos.set(cx, 2.9, cz);
        placed = true;
        break;
      }
    }
  }
  if (!placed) {
    const cx = state.x - fx * 0.6;
    const cz = state.z - fz * 0.6;
    if (cameraSpot(cx, cz)) camPos.set(cx, 3.4, cz);
    else camPos.set(anchor.x, 6.4, anchor.z);
  }
  camera.position.copy(camPos);
  let nearTurn = false;
  if (state.mode === "play") {
    const corner = route[state.next + 1];
    if (corner && Math.hypot(corner.x - state.x, corner.z - state.z) < 16) nearTurn = true;
    if (state.next > 0) {
      const prevCorner = route[state.next];
      if (Math.hypot(prevCorner.x - state.x, prevCorner.z - state.z) < 14) nearTurn = true;
    }
  }
  if (nearTurn || offRoad) camera.position.y = Math.max(camera.position.y, 4.6);
  let lookX = state.x + fx * 8;
  let lookZ = state.z + fz * 8;
  const gate = checkpoints[state.next];
  if (state.mode === "play" && gate) {
    const dist = Math.hypot(gate.x - state.x, gate.z - state.z);
    if (dist < 24 || offRoad) {
      lookX = lookX * 0.42 + gate.x * 0.58;
      lookZ = lookZ * 0.42 + gate.z * 0.58;
    }
  }
  const bikeFx = Math.sin(state.yaw);
  const bikeFz = Math.cos(state.yaw);
  if (state.mode === "end") camLook.set(state.x + bikeFx * 6, 1.45, state.z + bikeFz * 6);
  else camLook.set(lookX, nearTurn || offRoad ? 1.05 : 1.35, lookZ);
  camera.lookAt(camLook);

  const nextRing = checkpoints[state.next];
  if (nextRing && state.mode === "play") {
    const pulse = 1 + Math.sin(state.time * 5) * 0.06;
    nextRing.ring.scale.setScalar(pulse);
    nextRing.glow.scale.setScalar(pulse);
    nextRing.ring.position.y = 1.7 + Math.sin(state.time * 3.2) * 0.08;
    nextRing.glow.position.y = nextRing.ring.position.y;
  }

  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

resetRun();
gateEl.textContent = `0/${checkpoints.length}`;
tick();

window.__game = {
  state,
  keys,
  begin,
  route,
  checkpoints: checkpoints.length,
};
