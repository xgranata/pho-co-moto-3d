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

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8ea0ad);
scene.fog = new THREE.Fog(0x8a9094, 16, 62);

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 200);
scene.add(new THREE.HemisphereLight(0xd5e2ea, 0x6a5848, 1.05));
const sun = new THREE.DirectionalLight(0xffe2c4, 0.85);
sun.position.set(6, 16, 4);
scene.add(sun);
const shopGlow = new THREE.PointLight(0xffb15a, 1.4, 18);
shopGlow.position.set(0, 2.4, 12);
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
  tex.anisotropy = 4;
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
}, 3, 48);

const plaster = (hex) => new THREE.MeshLambertMaterial({ color: hex });
const mats = {
  road: new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.38, metalness: 0.08 }),
  walk: plaster(0x5e5852),
  bike: plaster(0xb4332a),
  rider: plaster(0x2c3340),
  hat: plaster(0xd7c39a),
  tire: plaster(0x1c1c1c),
  finish: plaster(0xc4452d),
  lantern: new THREE.MeshLambertMaterial({ color: 0xd23a2f, emissive: 0x6a140e }),
  wire: plaster(0x1a1a1a),
  shutter: plaster(0x6e2a24),
  awning: plaster(0xc4a15a),
  window: new THREE.MeshLambertMaterial({ color: 0xf0d7a2, emissive: 0x5a3a12 }),
};

const facades = [0xe2c27a, 0xd7b56a, 0xc9d2b0, 0xe7d3a4, 0xd9c7a0, 0xcbb57a, 0xefe0c0];

const colliders = [];

function addBox(w, h, d, mat, x, y, z, solid = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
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

function addShophouse(x, z, w, d, h, color, face) {
  addBox(w, h, d, plaster(color), x, h / 2, z);
  const inward = face === "left" ? 1 : face === "right" ? -1 : 0;
  const along = face === "north" ? -1 : face === "south" ? 1 : 0;
  const shopX = x + inward * (w / 2 + 0.04);
  const shopZ = z + along * (d / 2 + 0.04);
  if (inward !== 0) {
    addBox(0.08, 2.1, d * 0.62, mats.shutter, shopX, 1.15, z, false);
    addBox(0.7, 0.08, d * 0.7, mats.awning, x + inward * (w / 2 + 0.35), 2.35, z, false);
    addBox(0.06, 0.42, 1.6, plaster(0x1f4e79), shopX, 2.7, z, false);
    addBox(0.08, 0.9, 0.7, mats.window, shopX, 3.5, z - 1.1, false);
    addBox(0.08, 0.9, 0.7, mats.window, shopX, 3.5, z + 1.1, false);
    if (h > 7) {
      addBox(0.08, 0.8, 0.7, mats.window, shopX, 5.3, z - 1.1, false);
      addBox(0.08, 0.8, 0.7, mats.window, shopX, 5.3, z + 1.1, false);
    }
  } else {
    addBox(w * 0.62, 2.1, 0.08, mats.shutter, x, 1.15, shopZ, false);
    addBox(w * 0.7, 0.08, 0.7, mats.awning, x, 2.35, z + along * (d / 2 + 0.35), false);
    addBox(0.7, 0.9, 0.08, mats.window, x - 1.1, 3.5, shopZ, false);
    addBox(0.7, 0.9, 0.08, mats.window, x + 1.1, 3.5, shopZ, false);
  }
}

function addLantern(x, y, z) {
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), mats.lantern);
  lamp.scale.set(1, 1.25, 1);
  lamp.position.set(x, y, z);
  scene.add(lamp);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.08, 8), mats.awning);
  cap.position.set(x, y + 0.32, z);
  scene.add(cap);
}

function addWire(x1, z1, x2, z2, y) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const wire = new THREE.Mesh(new THREE.BoxGeometry(len, 0.03, 0.03), mats.wire);
  wire.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
  wire.rotation.y = -Math.atan2(dz, dx);
  scene.add(wire);
}

function addScooter(x, z, color, yaw = 0) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 1.15), plaster(color));
  body.position.y = 0.48;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.42), mats.tire);
  seat.position.set(0, 0.7, -0.12);
  const wheelF = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 10), mats.tire);
  wheelF.rotation.z = Math.PI / 2;
  wheelF.position.set(0, 0.22, 0.42);
  const wheelB = wheelF.clone();
  wheelB.position.z = -0.4;
  group.add(body, seat, wheelF, wheelB);
  group.position.set(x, 0, z);
  group.rotation.y = yaw;
  scene.add(group);
  colliders.push({ minX: x - 0.45, maxX: x + 0.45, minZ: z - 0.7, maxZ: z + 0.7 });
  return group;
}

const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 220), mats.walk);
ground.rotation.x = -Math.PI / 2;
ground.position.set(4, 0, 70);
scene.add(ground);

const road = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 200), mats.road);
road.rotation.x = -Math.PI / 2;
road.position.set(0, 0.01, 70);
scene.add(road);

for (let z = 4; z < 150; z += 8) {
  const hL = 6.4 + ((z * 3) % 5);
  const hR = 7.2 + ((z * 5) % 4);
  addShophouse(-6.3, z, 6, 7.2, hL, facades[(z / 8) % facades.length | 0], "left");
  if (z < 124) addShophouse(6.3, z, 6, 7.2, hR, facades[(z / 8 + 3) % facades.length | 0], "right");
  if (z % 16 === 4) {
    addLantern(-1.6, 3.6, z);
    addLantern(1.6, 3.5, z + 1.2);
    addWire(-3.2, z, 3.2, z + 0.4, 5.4);
    addWire(-3.2, z + 0.3, 3.2, z - 0.2, 5.7);
  }
}

const road2 = new THREE.Mesh(new THREE.PlaneGeometry(32, 14), mats.road);
road2.rotation.x = -Math.PI / 2;
road2.position.set(12, 0.015, 146);
scene.add(road2);

addShophouse(10, 157, 7.2, 6, 8, facades[1], "north");
addShophouse(30, 157, 7.2, 6, 8.5, facades[4], "north");
addBox(6, 7, 8, plaster(facades[2]), 30, 3.5, 148);
addLantern(16, 3.7, 146);
addLantern(20, 3.6, 148);

const road3 = new THREE.Mesh(new THREE.PlaneGeometry(8, 46), mats.road);
road3.rotation.x = -Math.PI / 2;
road3.position.set(20, 0.01, 168);
scene.add(road3);

for (let z = 164; z < 196; z += 8) {
  addShophouse(12.8, z, 6, 7.2, 7.4, facades[(z / 8) % facades.length | 0], "left");
  addShophouse(27.2, z, 6, 7.2, 8.1, facades[(z / 8 + 2) % facades.length | 0], "right");
  addLantern(18.6, 3.6, z);
  addWire(15.9, z, 24.1, z + 0.3, 5.5);
}

const obstacles = [
  addScooter(-1.6, 28, 0x1f4e79, 0.2),
  addScooter(1.8, 52, 0xb4332a, -0.15),
  addScooter(-2.3, 78, 0x2f2f2f, 0.1),
  addScooter(1.5, 108, 0xc47a2c, -0.2),
  addScooter(12.2, 151.2, 0x1f4e79, 1.4),
  addScooter(21.4, 176, 0xb4332a, 0.1),
];

// Parked bikes along the curb, outside the racing line.
addScooter(-2.55, 18, 0x333333, 0.1);
addScooter(2.55, 40, 0x8a3030, -0.05);
addScooter(-2.5, 64, 0x24543a, 0.08);
addScooter(2.55, 96, 0x222222, 0);
addScooter(-2.5, 120, 0x1f4e79, 0.12);

function addStool(x, z) {
  const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.32, 8), plaster(0xc4332a));
  stool.position.set(x, 0.16, z);
  scene.add(stool);
}
addStool(-2.7, 22);
addStool(-2.45, 23.1);
addStool(2.6, 46);
addStool(2.7, 70);
addStool(-2.65, 100);

const finishZ = 188;
addBox(7.2, 0.25, 0.4, mats.finish, 20, 0.2, finishZ, false);
addBox(0.3, 3.2, 0.3, mats.finish, 16.4, 1.6, finishZ, false);
addBox(0.3, 3.2, 0.3, mats.finish, 23.6, 1.6, finishZ, false);
addLantern(18.2, 3.4, finishZ);
addLantern(21.8, 3.4, finishZ);

const bike = new THREE.Group();
const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 1.35), mats.bike);
body.position.y = 0.52;
const seat = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.46), mats.tire);
seat.position.set(0, 0.74, -0.12);
const rider = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.62, 0.28), mats.rider);
rider.position.set(0, 1.12, -0.04);
const hat = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 10), mats.hat);
hat.position.set(0, 1.52, -0.04);
const wheelF = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.1, 12), mats.tire);
wheelF.rotation.z = Math.PI / 2;
wheelF.position.set(0, 0.26, 0.58);
const wheelB = wheelF.clone();
wheelB.position.z = -0.52;
const bar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.05), mats.tire);
bar.position.set(0, 0.95, 0.42);
bike.add(body, seat, rider, hat, wheelF, wheelB, bar);
scene.add(bike);

const keys = { gas: false, brake: false, left: false, right: false };
const state = {
  mode: "menu",
  x: 0,
  z: 2,
  yaw: 0,
  speed: 0,
  time: 0,
  score: 0,
  hits: 0,
  invuln: 0,
};

function resetRun() {
  state.x = 0;
  state.z = 2;
  state.yaw = 0;
  state.speed = 0;
  state.time = 0;
  state.score = 0;
  state.hits = 0;
  state.invuln = 0;
  bike.position.set(state.x, 0, state.z);
  bike.rotation.set(0, 0, 0);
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
    : "Hết 90 giây. Thử lại và né xe đang đỗ.";
}

function begin() {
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
const camPos = new THREE.Vector3(0, 3.2, -4);
const camLook = new THREE.Vector3();

function tick() {
  const dt = Math.min(clock.getDelta(), 0.05);
  shopGlow.position.set(state.x, 2.4, state.z + 6);

  if (state.mode === "play") {
    state.time += dt;
    state.invuln = Math.max(0, state.invuln - dt);
    if (keys.gas) state.speed += 14 * dt;
    else state.speed -= 6 * dt;
    if (keys.brake) state.speed -= 22 * dt;
    state.speed = Math.max(0, Math.min(16, state.speed));
    const steer = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
    state.yaw -= steer * 1.8 * dt * (0.35 + state.speed / 16);

    const nx = state.x + Math.sin(state.yaw) * state.speed * dt;
    const nz = state.z + Math.cos(state.yaw) * state.speed * dt;
    if (!hitsSolid(nx, nz, 0.45)) {
      state.x = nx;
      state.z = nz;
    } else {
      state.speed *= 0.4;
      if (state.invuln <= 0) {
        state.hits += 1;
        state.score = Math.max(0, state.score - 25);
        state.invuln = 0.6;
      }
    }

    state.score += state.speed * dt * 2;
    bike.position.set(state.x, 0, state.z);
    bike.rotation.y = state.yaw;
    bike.rotation.z = -steer * 0.18;

    if (state.z > finishZ - 1.2 && state.z < finishZ + 1.6 && Math.abs(state.x - 20) < 3.4) {
      state.score += Math.max(0, 400 - state.time * 4);
      showEnd(true);
    } else if (state.time >= 90) {
      showEnd(false);
    }

    timeEl.textContent = state.time.toFixed(1);
    scoreEl.textContent = String(Math.round(state.score));
    gateEl.textContent = state.mode === "end" ? "1/1" : "0/1";
    speedEl.textContent = `${Math.round(state.speed * 6)} km/h`;
  }

  const back = 5.2;
  const desired = new THREE.Vector3(
    state.x - Math.sin(state.yaw) * back,
    2.8,
    state.z - Math.cos(state.yaw) * back,
  );
  camPos.lerp(desired, 1 - Math.pow(0.001, dt));
  camera.position.copy(camPos);
  camLook.set(state.x + Math.sin(state.yaw) * 6, 1.1, state.z + Math.cos(state.yaw) * 6);
  camera.lookAt(camLook);

  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

resetRun();
tick();

window.__game = {
  state,
  keys,
  begin,
  obstacles: obstacles.length,
};
