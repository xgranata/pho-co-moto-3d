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

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9a9a9a);
scene.fog = new THREE.Fog(0x9a9a9a, 28, 90);

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 200);
const hemi = new THREE.HemisphereLight(0xffffff, 0x666666, 1.1);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 0.7);
sun.position.set(8, 18, 6);
scene.add(sun);

const grey = (shade) => new THREE.MeshLambertMaterial({ color: shade });
const mats = {
  road: grey(0x6e6e6e),
  walk: grey(0x8a8a8a),
  wall: grey(0xb0b0b0),
  wall2: grey(0x9c9c9c),
  bike: grey(0x4a4a4a),
  rider: grey(0x3a3a3a),
  block: grey(0x5c5c5c),
  finish: new THREE.MeshLambertMaterial({ color: 0xc4452d }),
};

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

// A short grey street that turns twice, then a red finish gate.
const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 220), mats.walk);
ground.rotation.x = -Math.PI / 2;
ground.position.set(4, 0, 70);
scene.add(ground);

const road = new THREE.Mesh(new THREE.PlaneGeometry(8, 200), mats.road);
road.rotation.x = -Math.PI / 2;
road.position.set(0, 0.01, 70);
scene.add(road);

for (let z = 4; z < 150; z += 8) {
  const hL = 6 + ((z * 3) % 5);
  const hR = 7 + ((z * 5) % 4);
  addBox(6, hL, 7.2, z % 16 < 8 ? mats.wall : mats.wall2, -7.2, hL / 2, z);
  // Leave a gap on the right so the street can turn.
  if (z < 124) addBox(6, hR, 7.2, z % 16 < 8 ? mats.wall2 : mats.wall, 7.2, hR / 2, z);
}

// Second stretch, shifted right, so the ride is not one straight line.
const road2 = new THREE.Mesh(new THREE.PlaneGeometry(32, 14), mats.road);
road2.rotation.x = -Math.PI / 2;
road2.position.set(12, 0.015, 146);
scene.add(road2);

addBox(7.2, 8, 6, mats.wall, 10, 4, 157);
addBox(7.2, 8, 6, mats.wall, 30, 4, 157);
// Close the far side of the corner so the lane does not open into the void.
addBox(6, 7, 8, mats.wall, 30, 3.5, 148);

const road3 = new THREE.Mesh(new THREE.PlaneGeometry(8, 46), mats.road);
road3.rotation.x = -Math.PI / 2;
road3.position.set(20, 0.01, 168);
scene.add(road3);

for (let z = 164; z < 196; z += 8) {
  addBox(6, 7, 7.2, mats.wall, 12.8, 3.5, z);
  addBox(6, 8, 7.2, mats.wall2, 27.2, 4, z);
}

// Grey obstacles on the lane.
const obstacles = [
  addBox(1.4, 1.1, 1.6, mats.block, -1.6, 0.55, 28),
  addBox(1.2, 1.4, 1.2, mats.block, 1.8, 0.7, 52),
  addBox(1.6, 1.0, 1.8, mats.block, -2.3, 0.5, 78),
  addBox(1.3, 1.2, 1.4, mats.block, 1.5, 0.6, 108),
  addBox(1.5, 1.1, 1.5, mats.block, 12.2, 0.55, 151.2),
  addBox(1.4, 1.3, 1.3, mats.block, 21.4, 0.65, 176),
];

const finishZ = 188;
const finish = addBox(7.2, 0.25, 0.4, mats.finish, 20, 0.2, finishZ, false);
const postL = addBox(0.3, 3.2, 0.3, mats.finish, 16.4, 1.6, finishZ, false);
const postR = addBox(0.3, 3.2, 0.3, mats.finish, 23.6, 1.6, finishZ, false);
void finish;
void postL;
void postR;

const bike = new THREE.Group();
const body = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.38, 1.5), mats.bike);
body.position.y = 0.55;
const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.5), mats.rider);
seat.position.set(0, 0.82, -0.15);
const rider = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.7, 0.32), mats.rider);
rider.position.set(0, 1.2, -0.05);
const wheelF = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.55, 0.55), mats.block);
wheelF.position.set(0, 0.28, 0.62);
const wheelB = wheelF.clone();
wheelB.position.z = -0.58;
bike.add(body, seat, rider, wheelF, wheelB);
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
    : "Hết 90 giây. Thử lại và né các khối xám.";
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
  if (state.mode === "play") {
    state.time += dt;
    state.invuln = Math.max(0, state.invuln - dt);
    if (keys.gas) state.speed += 14 * dt;
    else state.speed -= 6 * dt;
    if (keys.brake) state.speed -= 22 * dt;
    state.speed = Math.max(0, Math.min(16, state.speed));
    const steer = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
    // Facing +Z, a left turn decreases yaw.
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
