// Direction C mock-up: "The scan mat". The whole site is laid out on the printed
// marker mat the foot scanner uses, at true scale (1 unit = 1 mm), and the visitor
// browses by rolling a tennis ball from station to station.
//
// This is a design prototype, not site code: it imports three.js straight from
// node_modules and is served from the repo root by shoot.mjs. On the real site the
// same scene would only start on a real GPU (src/scripts/gpu.ts) and after first
// interaction; here it renders in software so the screenshots can be taken.

import * as THREE from 'three';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';

const INK = '#1A1C1E';
const INK_SOFT = '#4A4F55';
const PAPER = '#ECE8DF';
const ICE = '#4DF3FF';
const BALL = '#D4FF3A';

const MAT_W = 1400; // mm
const MAT_D = 900;
const BALL_R = 33.5; // a real tennis ball is about 67 mm across

// Every station is something already on the site. Positions are mat millimetres
// from the centre (x right, z towards the viewer).
export const STATIONS = [
  { id: 'foot', n: '01', name: 'Foot scanner', x: -230, z: 40, r: 150 },
  { id: 'log', n: '02', name: 'Build log', x: 470, z: -150, r: 130 },
  { id: 'math', n: '03', name: 'Mathematics', x: 170, z: -300, r: 120 },
  { id: 'tennis', n: '04', name: 'Tennis', x: 420, z: 240, r: 150 },
  { id: 'chess', n: '05', name: 'Chess', x: 60, z: 270, r: 110 },
  { id: 'ml', n: '06', name: 'Machine learning', x: -490, z: 270, r: 130 },
];

/** Builds the world into `canvas`. mode: 'home' | 'case'. Resolves to null if
 *  the scene can't be built (no WebGL context, STL fails to load); the page then
 *  falls back to its list or still, because world-on is taken off again. */
export async function createWorld(canvas, options) {
  try {
    return await build(canvas, options);
  } catch (err) {
    console.error(err);
    document.documentElement.classList.remove('world-on');
    return null;
  }
}

async function build(canvas, { mode = 'home', still = false, paused: startPaused = false, onFrame, onRoll, onBounce } = {}) {
  await document.fonts.ready;
  await Promise.all([
    document.fonts.load('500 40px "IBM Plex Mono"'),
    document.fonts.load('800 40px Unbounded'),
  ]).catch(() => {});

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -4000, 8000);

  // Light: a cool sky and one warm key, like a desk lamp over the mat.
  scene.add(new THREE.HemisphereLight('#dfe9ff', '#2a2633', 1.6));
  const key = new THREE.DirectionalLight('#fff6ea', 2.4);
  key.position.set(-500, 900, 450);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -800, right: 800, top: 600, bottom: -600, near: 10, far: 3000 });
  key.shadow.bias = -0.0004;
  key.shadow.radius = 4;
  scene.add(key);

  // ---- The mat -----------------------------------------------------------------
  const matTex = new THREE.CanvasTexture(drawMat());
  matTex.colorSpace = THREE.SRGBColorSpace;
  matTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const mat = new THREE.Mesh(
    new THREE.BoxGeometry(MAT_W, 3, MAT_D),
    [
      side(), side(), new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.92 }), side(), side(), side(),
    ]
  );
  mat.position.y = -1.5;
  mat.receiveShadow = true;
  scene.add(mat);
  function side() {
    return new THREE.MeshStandardMaterial({ color: '#cfcabf', roughness: 1 });
  }

  // ---- Objects -----------------------------------------------------------------
  const clay = new THREE.MeshStandardMaterial({ color: '#2b3342', roughness: 0.55, metalness: 0.05 });
  const printed = new THREE.MeshStandardMaterial({ color: '#c9d3dd', roughness: 0.6 });
  const edgeMat = new THREE.LineBasicMaterial({ color: ICE, transparent: true, opacity: 0.85 });
  const at = (id) => STATIONS.find((s) => s.id === id);
  const groups = {};

  function addEdges(mesh, angle = 28) {
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, angle), edgeMat);
    mesh.add(e);
  }
  function place(id, obj) {
    const s = at(id);
    obj.position.x += s.x;
    obj.position.z += s.z;
    obj.traverse((o) => {
      if (o.isMesh) o.castShadow = o.receiveShadow = true;
    });
    scene.add(obj);
    groups[id] = obj;
    return obj;
  }

  // 01: the real calibration object from public/models, 150 x 70 x 35 mm.
  const stl = await new STLLoader().loadAsync('../../public/models/footscan-calibration-object.stl');
  stl.computeVertexNormals();
  stl.translate(-75, -35, 0);
  stl.rotateX(-Math.PI / 2); // STL is z-up; the mat is y-up
  const calib = new THREE.Mesh(stl, printed);
  addEdges(calib, 35);
  const calibG = new THREE.Group();
  calibG.add(calib);
  calibG.rotation.y = 0.35;
  place('foot', calibG);

  // 02: the build log, one slab per published entry, stepping up like a stair.
  const logG = new THREE.Group();
  [0, 1].forEach((i) => {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(130, 10, 80), clay);
    slab.position.set(-30 + i * 55, 5 + i * 10, 10 - i * 30);
    addEdges(slab);
    logG.add(slab);
  });
  place('log', logG);

  // 03: a gyroid, cut to a cube, the same surface as the current home hero.
  const gyroid = new MarchingCubes(44, nodeMatLight(), false, false, 60000);
  gyroid.isolation = 0;
  const N = gyroid.size;
  for (let k = 0; k < N; k++)
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const edge = Math.min(i, j, k, N - 1 - i, N - 1 - j, N - 1 - k);
        const [x, y, z] = [i, j, k].map((v) => (v / (N - 1)) * Math.PI * 4);
        const g = Math.sin(x) * Math.cos(y) + Math.sin(y) * Math.cos(z) + Math.sin(z) * Math.cos(x);
        gyroid.field[i + j * N + k * N * N] = edge < 2 ? -1 : 0.45 - Math.abs(g);
      }
  gyroid.update();
  gyroid.scale.setScalar(52);
  gyroid.position.y = 52;
  const gyroG = new THREE.Group();
  gyroG.add(gyroid);
  gyroG.rotation.y = 0.5;
  place('math', gyroG);

  // 04: a short length of net.
  const netG = new THREE.Group();
  const postGeo = new THREE.CylinderGeometry(4, 4, 92, 12);
  [-120, 120].forEach((x) => {
    const p = new THREE.Mesh(postGeo, clay);
    p.position.set(x, 46, 0);
    netG.add(p);
  });
  const mesh = [];
  for (let x = -116; x <= 116; x += 8) mesh.push(x, 8, 0, x, 80, 0);
  for (let y = 8; y <= 80; y += 8) mesh.push(-116, y, 0, 116, y, 0);
  const netGeo = new THREE.BufferGeometry();
  netGeo.setAttribute('position', new THREE.Float32BufferAttribute(mesh, 3));
  netG.add(new THREE.LineSegments(netGeo, new THREE.LineBasicMaterial({ color: '#39424f' })));
  const tape = new THREE.Mesh(new THREE.BoxGeometry(236, 7, 3), new THREE.MeshStandardMaterial({ color: '#f4f4f0' }));
  tape.position.y = 82;
  netG.add(tape);
  netG.rotation.y = -0.5;
  place('tennis', netG);

  // 05: a knight, extruded from a drawn profile on a turned base.
  const knightG = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.LatheGeometry(
      [[0, 0], [34, 0], [34, 6], [29, 10], [27, 16], [22, 20], [22, 24], [0, 24]].map(([x, y]) => new THREE.Vector2(x, y)),
      48
    ),
    clay
  );
  knightG.add(base);
  const prof = new THREE.Shape();
  [[-18, 0], [20, 0], [16, 22], [22, 44], [20, 62], [10, 76], [-4, 84], [-6, 92], [-12, 84], [-26, 74],
   [-34, 60], [-30, 54], [-14, 58], [-6, 50], [-20, 30]].forEach(([x, y], i) => (i ? prof.lineTo(x, y) : prof.moveTo(x, y)));
  prof.closePath();
  const head = new THREE.Mesh(
    new THREE.ExtrudeGeometry(prof, { depth: 26, bevelEnabled: true, bevelSize: 3, bevelThickness: 3, bevelSegments: 3 }),
    clay
  );
  head.position.set(0, 24, -13);
  addEdges(head, 40);
  knightG.add(head);
  knightG.rotation.y = -0.9;
  place('chess', knightG);

  // 06: a small network, three layers on a plinth.
  const mlG = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(150, 12, 70), clay);
  plinth.position.y = 6;
  addEdges(plinth);
  mlG.add(plinth);
  const layers = [3, 4, 2];
  const nodes = layers.map((count, li) =>
    Array.from({ length: count }, (_, ni) => new THREE.Vector3(-55 + li * 55, 45 + (ni - (count - 1) / 2) * 26, 0))
  );
  const nodeMat = new THREE.MeshStandardMaterial({ color: '#c9d3dd', roughness: 0.4, emissive: ICE, emissiveIntensity: 0.12 });
  nodes.flat().forEach((p) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(8, 24, 16), nodeMat);
    s.position.copy(p);
    mlG.add(s);
  });
  const wires = [];
  for (let l = 0; l < nodes.length - 1; l++)
    for (const a of nodes[l]) for (const b of nodes[l + 1]) wires.push(a.x, a.y, a.z, b.x, b.y, b.z);
  const wireGeo = new THREE.BufferGeometry();
  wireGeo.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
  mlG.add(new THREE.LineSegments(wireGeo, new THREE.LineBasicMaterial({ color: '#2b7d86' })));
  mlG.rotation.y = 0.25;
  place('ml', mlG);

  // ---- The ball ----------------------------------------------------------------
  const ballTex = new THREE.CanvasTexture(drawBall());
  ballTex.colorSpace = THREE.SRGBColorSpace;
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(BALL_R, 48, 32),
    new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.85, emissive: BALL, emissiveIntensity: 0.08 })
  );
  ball.castShadow = true;
  scene.add(ball);

  // Where the ball has been: a dotted trail pressed into the mat.
  const trailDots = new THREE.InstancedMesh(
    new THREE.CircleGeometry(4, 12).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#8a9a2a', transparent: true }),
    60
  );
  trailDots.position.y = 0.4;
  scene.add(trailDots);

  // The ring that marks the station the ball is parked at.
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1, 1.035, 96).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#00a9b8', transparent: true, opacity: 0.9 })
  );
  ring.position.y = 0.6;
  scene.add(ring);

  // ---- Case-study extras: dimension lines on the calibration object -----------------
  const dims = new THREE.Group();
  if (mode === 'case') {
    const dimMat = new THREE.LineBasicMaterial({ color: '#00808b' });
    const L = (pts) => {
      const g = new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(...p)));
      dims.add(new THREE.LineSegments(g, dimMat));
    };
    // 150 along the front edge, 70 along the side, 35 up the corner (object-local mm).
    L([[-75, 0.5, 52], [75, 0.5, 52], [-75, 0.5, 44], [-75, 0.5, 60], [75, 0.5, 44], [75, 0.5, 60]]);
    L([[92, 0.5, -35], [92, 0.5, 35], [84, 0.5, -35], [100, 0.5, -35], [84, 0.5, 35], [100, 0.5, 35]]);
    L([[-90, 0, -35], [-90, 35, -35], [-96, 35, -35], [-84, 35, -35], [-96, 0, -35], [-84, 0, -35]]);
    calibG.add(dims);
  }

  // ---- Ball physics ------------------------------------------------------------------
  // A felt ball on paper: it rolls where it's pushed, slows down by itself, and
  // bounces off the objects and the edge of the mat. Each object is a capsule on
  // the mat (a segment plus a radius), close enough to its footprint for a ball.
  const SHAPES = {
    foot: { half: 42, r: 36, rot: 0.35 },
    log: { a: [-50, 15], b: [45, -22], r: 44 },
    math: { half: 0, r: 64 },
    tennis: { half: 120, r: 5, rot: -0.5 },
    chess: { half: 0, r: 34 },
    ml: { half: 42, r: 36, rot: 0.25 },
  };
  const colliders = STATIONS.map((s) => {
    const c = SHAPES[s.id];
    if (c.a) return { id: s.id, a: [s.x + c.a[0], s.z + c.a[1]], b: [s.x + c.b[0], s.z + c.b[1]], r: c.r };
    // Rotating a group by θ about y turns its x axis to (cos θ, 0, -sin θ).
    const dx = Math.cos(c.rot || 0) * c.half, dz = -Math.sin(c.rot || 0) * c.half;
    return { id: s.id, a: [s.x - dx, s.z - dz], b: [s.x + dx, s.z + dz], r: c.r };
  });

  const START = new THREE.Vector3(80, BALL_R, 40);
  const pos = START.clone();
  const vel = new THREE.Vector2(); // mm/s on the mat (x, z)
  const keys = new Set();
  let target = null; // a point the ball is steering to
  let targetSince = 0;
  let parkedId = null; // the station the ball was sent to, if any
  let active = null;
  let dragPoint = null;
  let ready = false;
  const trail = [];
  let sinceDot = 0;
  let speedNow = 0;

  const frontOf = (s) => new THREE.Vector3(s.x + s.r * 0.55, BALL_R, s.z + s.r * 0.75);
  // During the dive the ball rolls aside, along the front of the object and out of
  // the frame, so the case study's object stands alone with its labels.
  const caseSpot = (s) => new THREE.Vector3(s.x - 172, BALL_R, s.z + 195);
  const asidePath = (from, s) => new THREE.CatmullRomCurve3([from, new THREE.Vector3(s.x - 40, BALL_R, s.z + 165), caseSpot(s)]);

  function park(id) {
    const s = at(id);
    target = frontOf(s);
    targetSince = performance.now();
    parkedId = id;
    active = s;
    kick();
  }

  function rollTo(x, z) {
    const s = STATIONS.find((st) => Math.hypot(st.x - x, st.z - z) < st.r);
    if (s) return park(s.id);
    target = new THREE.Vector3(clampX(x), BALL_R, clampZ(z));
    targetSince = performance.now();
    parkedId = null;
    kick();
  }

  function reset() {
    pos.copy(START);
    vel.set(0, 0);
    target = null;
    parkedId = null;
    active = null;
    trail.length = 0;
    updateTrail();
    ball.position.copy(pos);
    kick();
  }

  const clampX = (x) => THREE.MathUtils.clamp(x, -MAT_W / 2 + BALL_R, MAT_W / 2 - BALL_R);
  const clampZ = (z) => THREE.MathUtils.clamp(z, -MAT_D / 2 + BALL_R, MAT_D / 2 - BALL_R);

  // Push the ball out of anything it overlaps; with `bounce`, reflect its velocity.
  function resolve(bounce) {
    for (const c of colliders) {
      if (sunk(c.id)) continue;
      const [ax, az] = c.a, [bx, bz] = c.b;
      const ex = bx - ax, ez = bz - az;
      const len2 = ex * ex + ez * ez;
      const k = len2 ? THREE.MathUtils.clamp(((pos.x - ax) * ex + (pos.z - az) * ez) / len2, 0, 1) : 0;
      const qx = ax + ex * k, qz = az + ez * k;
      let nx = pos.x - qx, nz = pos.z - qz;
      const d = Math.hypot(nx, nz) || 0.001;
      const min = c.r + BALL_R;
      if (d >= min) continue;
      nx /= d;
      nz /= d;
      pos.x = qx + nx * min;
      pos.z = qz + nz * min;
      const vn = vel.x * nx + vel.y * nz;
      if (bounce && vn < 0) {
        vel.x -= 1.55 * vn * nx;
        vel.y -= 1.55 * vn * nz;
        if (-vn > 80) onBounce?.(-vn);
      }
    }
    // The edge of the mat: a soft bounce, as if it had a lip.
    for (const [axis, lim, comp] of [['x', MAT_W / 2 - BALL_R, 'x'], ['z', MAT_D / 2 - BALL_R, 'y']]) {
      if (Math.abs(pos[axis]) > lim) {
        pos[axis] = Math.sign(pos[axis]) * lim;
        if (bounce && Math.sign(vel[comp]) === Math.sign(pos[axis])) {
          if (Math.abs(vel[comp]) > 80) onBounce?.(Math.abs(vel[comp]));
          vel[comp] *= -0.5;
        }
      }
    }
  }

  // Arrow keys push relative to the screen, not the mat, so "up" always rolls away.
  function screenDir(dx, dz) {
    const yaw = cam.yaw;
    const right = [Math.cos(yaw), -Math.sin(yaw)];
    const away = [-Math.sin(yaw), -Math.cos(yaw)];
    return [right[0] * dx + away[0] * -dz, right[1] * dx + away[1] * -dz];
  }

  function stepPhysics(dt) {
    let kx = 0, kz = 0;
    if (keys.has('ArrowRight')) kx += 1;
    if (keys.has('ArrowLeft')) kx -= 1;
    if (keys.has('ArrowDown')) kz += 1;
    if (keys.has('ArrowUp')) kz -= 1;

    if (dragPoint) {
      // The ball follows the pointer; its velocity is real, so it can still bounce.
      vel.set((dragPoint.x - pos.x) / dt, (dragPoint.z - pos.z) / dt).clampLength(0, 2500);
    } else if (kx || kz) {
      target = null;
      parkedId = null;
      const [ax, az] = screenDir(kx, kz);
      const n = Math.hypot(ax, az);
      vel.x += (ax / n) * 1100 * dt;
      vel.y += (az / n) * 1100 * dt;
    } else if (target) {
      const dx = target.x - pos.x, dz = target.z - pos.z;
      const dist = Math.hypot(dx, dz);
      // Give up on a point the ball can't reach (something in the way).
      if ((dist < 3 && vel.length() < 25) || performance.now() - targetSince > 5000) {
        if (dist < 3) pos.set(target.x, BALL_R, target.z);
        target = null;
        vel.set(0, 0);
      } else {
        const want = new THREE.Vector2(dx * 4, dz * 4).clampLength(0, 700);
        vel.x += (want.x - vel.x) * Math.min(1, 6 * dt);
        vel.y += (want.y - vel.y) * Math.min(1, 6 * dt);
      }
    }
    if (!target && !dragPoint && !(kx || kz)) {
      vel.multiplyScalar(Math.exp(-1.1 * dt)); // felt on paper
      if (vel.length() < 6) vel.set(0, 0);
    }
    vel.clampLength(0, dragPoint ? 2500 : 1400);

    const before = pos.clone();
    pos.x += vel.x * dt;
    pos.z += vel.y * dt;
    resolve(!dragPoint);
    roll(pos.clone().sub(before));
    speedNow = vel.length();
  }

  // Paused or reduced motion: nothing rolls on its own; the ball goes straight
  // to wherever it is sent.
  function stepInstant() {
    const before = pos.clone();
    if (dragPoint) pos.set(dragPoint.x, BALL_R, dragPoint.z);
    else if (target) pos.copy(target);
    target = null;
    vel.set(0, 0);
    resolve(false);
    roll(pos.clone().sub(before));
    speedNow = 0;
  }

  function roll(step, leaveTrail = true) {
    const dist = Math.hypot(step.x, step.z);
    ball.position.copy(pos);
    if (dist < 0.01) return;
    ball.rotateOnWorldAxis(new THREE.Vector3(step.z, 0, -step.x).normalize(), dist / BALL_R);
    if (!leaveTrail) return;
    sinceDot += dist;
    if (sinceDot > 22) {
      sinceDot = 0;
      trail.push(new THREE.Vector3(pos.x, 0, pos.z));
      if (trail.length > 60) trail.shift();
      updateTrail();
    }
  }

  const m4 = new THREE.Matrix4();
  function updateTrail() {
    trail.forEach((p, i) => trailDots.setMatrixAt(i, m4.makeTranslation(p.x, 0, p.z)));
    trailDots.count = trail.length;
    trailDots.instanceMatrix.needsUpdate = true;
  }

  // Which station's card is open: the one the ball was sent to, or one it has
  // rolled into and slowed down at.
  function updateActive() {
    if (parkedId) {
      active = at(parkedId);
      const f = frontOf(active);
      if (!target && Math.hypot(f.x - pos.x, f.z - pos.z) > active.r) parkedId = null;
      return;
    }
    const near = STATIONS.find((s) => Math.hypot(s.x - pos.x, s.z - pos.z) < s.r * 1.2);
    if (near && speedNow < 260) active = near;
    else if (active && Math.hypot(active.x - pos.x, active.z - pos.z) > active.r * 1.35) active = null;
  }

  // The mock-up's opening moment: the ball has rolled from the start mark to the
  // foot scanner, leaving its trail.
  if (mode === 'home') {
    const f = frontOf(at('foot'));
    const curve = new THREE.CatmullRomCurve3([START, new THREE.Vector3(10, BALL_R, 150), new THREE.Vector3(-90, BALL_R, 200), f]);
    for (let i = 0; i < 46; i++) trail.push(curve.getPoint(i / 46).setY(0));
    pos.copy(f);
    parkedId = 'foot';
    active = at('foot');
  } else {
    // In the case study only the object stays on the mat; the ball is where the
    // dive left it, out of frame.
    pos.copy(caseSpot(at('foot')));
    active = at('foot');
    for (const id in groups) if (id !== 'foot') groups[id].visible = false;
  }
  ball.position.copy(pos);
  ball.rotation.set(0.6, 0.4, 0.2);
  updateTrail();

  // ---- Camera, and the dive into a project ----------------------------------------------
  // The dive runs from the mat's framing (0) to exactly the case study's opening
  // framing (1), so the page change at the end lands on the same picture.
  let diveP = 0;
  let diveFrom = null;
  let divePath = null;
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const sunk = (id) => diveP > 0.15 && id !== 'foot';
  const cam = { yaw: 0 };

  function framing(which, aspect) {
    // Both pages ask the page width, the same breakpoint as the CSS: the canvas's
    // own aspect differs between them (on case.html it is only the right-hand
    // column), and the dive's last frame must match the case study's first.
    const wide = !matchMedia('(max-width: 700px)').matches;
    if (which === 'home')
      return { look: new THREE.Vector3(wide ? 0 : -150, 0, wide ? -110 : 60), half: wide ? 500 : 560, yaw: 0.62, pitch: 0.82, fx: 0.5, fy: 0.5 };
    const s = at('foot');
    const look = new THREE.Vector3(s.x, 12, s.z);
    if (mode === 'case') return { look, half: wide ? 150 : 135, yaw: 0.85, pitch: 0.5, fx: 0.5, fy: 0.5 };
    // From the home page: where case.html puts the object. Desktop: the middle of
    // the right 60%. Phone: the middle of the top 52%, at the same size.
    return wide
      ? { look, half: 150, yaw: 0.85, pitch: 0.5, fx: 0.7, fy: 0.5 }
      : { look, half: 135 / 0.52, yaw: 0.85, pitch: 0.5, fx: 0.5, fy: 0.26 };
  }

  function placeCamera(time) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const aspect = w / h;
    const a = framing('home', aspect);
    const b = framing(mode === 'case' ? 'case' : 'dive', aspect);
    const p = mode === 'case' ? 1 : ease(diveP);
    const L = THREE.MathUtils.lerp;
    const half = Math.exp(L(Math.log(a.half), Math.log(b.half), p));
    const fx = L(a.fx, b.fx, p), fy = L(a.fy, b.fy, p);
    const look = a.look.clone().lerp(b.look, p);
    const pitch = L(a.pitch, b.pitch, p);
    // A very slow drift so the world never looks frozen: about 6 degrees over 40 s.
    const yaw = L(a.yaw, b.yaw, p) + Math.sin(time / 6400) * 0.05 * (1 - p);
    cam.yaw = yaw;

    camera.left = -2 * half * aspect * fx;
    camera.right = camera.left + 2 * half * aspect;
    camera.top = 2 * half * fy;
    camera.bottom = camera.top - 2 * half;
    const r = 2500;
    camera.position.set(
      look.x + r * Math.cos(pitch) * Math.sin(yaw),
      look.y + r * Math.sin(pitch),
      look.z + r * Math.cos(pitch) * Math.cos(yaw)
    );
    camera.lookAt(look);
    camera.updateProjectionMatrix();
  }

  function frame() {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  }
  frame();
  // A resize clears the canvas, so a still has to be drawn again.
  addEventListener('resize', () => {
    frame();
    kick();
  });

  let paused = still || startPaused;
  let t0 = performance.now();
  let t = 0;

  function update(time, dt) {
    if (diveP > 0 && mode === 'home') {
      // Everything but the chosen object sinks into the mat, and the ball rolls
      // aside to where the case study keeps it.
      const sink = ease(THREE.MathUtils.clamp((diveP - 0.05) / 0.55, 0, 1)) * 140;
      for (const id in groups) if (id !== 'foot') groups[id].position.y = -sink;
      const before = pos.clone();
      divePath ??= asidePath(diveFrom, at('foot'));
      pos.copy(divePath.getPoint(ease(THREE.MathUtils.clamp(diveP / 0.8, 0, 1))));
      const step = pos.clone().sub(before);
      roll(step, false);
      // The trail fades out with the other objects: the case study has none.
      trailDots.material.opacity = 1 - THREE.MathUtils.clamp(diveP / 0.6, 0, 1);
      speedNow = dt ? step.length() / dt : 0; // the roll sound follows the ball aside
    } else if (mode === 'home') {
      trailDots.material.opacity = 1;
      if (!paused && !still) stepPhysics(dt);
      else stepInstant();
      updateActive();
    }
    if (mode === 'case') calibG.rotation.y = 0.35 + Math.sin(time / 9000) * 0.12;
    placeCamera(time);

    ring.visible = !!active && mode === 'home' && diveP < 0.2;
    if (active) {
      const pulse = 1 + Math.sin(time / 700) * 0.02;
      ring.position.set(active.x, 0.6, active.z);
      ring.scale.setScalar(active.r * pulse);
    }
    onRoll?.(speedNow);
  }

  function project(v) {
    const p = v.clone().project(camera);
    return { x: ((p.x + 1) / 2) * canvas.clientWidth, y: ((1 - p.y) / 2) * canvas.clientHeight };
  }

  // Anchors for the HTML that sits over the scene.
  function anchors() {
    const out = {};
    for (const s of STATIONS) {
      const box = new THREE.Box3().setFromObject(groups[s.id]);
      out[s.id] = project(new THREE.Vector3(s.x, Math.max(box.max.y, 0) + 14, s.z));
    }
    const c = project(pos);
    const edge = project(pos.clone().add(new THREE.Vector3(Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)).multiplyScalar(BALL_R)));
    out.ball = { x: c.x, y: c.y, r: Math.hypot(edge.x - c.x, edge.y - c.y) };
    out.active = active?.id;
    out.dive = diveP;
    out.ballMm = { x: Math.round(pos.x + MAT_W / 2), y: Math.round(pos.z + MAT_D / 2) };
    if (mode === 'case') {
      const loc = (x, y, z) => project(calibG.localToWorld(new THREE.Vector3(x, y, z)));
      out.dome = loc(-45, 30, 0);
      out.ramp = loc(8, 24, 0);
      out.terraces = loc(55, 36, -20);
      out.d150 = loc(0, 0, 60);
      out.d70 = loc(104, 0, 0);
      out.d35 = loc(-98, 18, -35);
    }
    return out;
  }

  function draw(now) {
    const dt = Math.min((now - t0) / 1000, 1 / 30);
    t0 = now;
    if (!paused) t += dt * 1000;
    update(t, dt);
    renderer.render(scene, camera);
    onFrame?.(anchors());
  }
  function loop(now) {
    draw(now);
    requestAnimationFrame(loop);
  }
  // Reduced motion draws only when something changes.
  function kick() {
    if (still && ready) draw(performance.now());
  }
  ready = true;
  if (still) draw(performance.now());
  else requestAnimationFrame(loop);

  // ---- Input -----------------------------------------------------------------------------
  const raycaster = new THREE.Raycaster();
  function matPoint(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1), camera);
    const hit = raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
    return hit && { x: clampX(hit.x), z: clampZ(hit.z) };
  }

  if (mode === 'home') {
    // A tap or click on the mat (not a drag or a scroll) rolls the ball there.
    let down = null;
    canvas.addEventListener('pointerdown', (e) => (down = { x: e.clientX, y: e.clientY }));
    canvas.addEventListener('pointerup', (e) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8 || diveP) return;
      down = null;
      const p = matPoint(e.clientX, e.clientY);
      if (p) rollTo(p.x, p.z);
    });
  }

  /** Makes `el` (an element the page keeps over the ball) the handle for dragging
   *  and flicking it. It needs touch-action: none so a phone doesn't scroll instead. */
  function attachGrab(el, onGrab) {
    let samples = [];
    let id = null;
    el.addEventListener('pointerdown', (e) => {
      if (diveP) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      id = e.pointerId;
      target = null;
      parkedId = null;
      samples = [];
      onGrab?.();
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return;
      const p = matPoint(e.clientX, e.clientY);
      if (!p) return;
      dragPoint = p;
      samples.push({ ...p, t: performance.now() });
      if (samples.length > 5) samples.shift();
      kick();
    });
    const release = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      dragPoint = null;
      // The flick: the pointer's speed over its last few moves.
      const a = samples[0], b = samples.at(-1);
      // Held still before letting go: that's placing the ball, not flicking it.
      if (a && b && b !== a && !paused && !still && performance.now() - b.t < 80) {
        const s = Math.max((b.t - a.t) / 1000, 0.016);
        vel.set((b.x - a.x) / s, (b.z - a.z) / s).clampLength(0, 1400);
      } else vel.set(0, 0);
      kick();
    };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
  }

  return {
    park,
    reset,
    attachGrab,
    setPaused(p) {
      paused = p;
      if (p) {
        vel.set(0, 0);
        keys.clear(); // a key held through the pause must not roll the ball afterwards
      }
    },
    /** Arrow keys. Rolling holds a key down; paused, each press nudges 40 mm. */
    key(code, down) {
      if (!down) keys.delete(code); // always, so a key can't stay stuck down
      if (diveP) return;
      if (paused || still) {
        if (!down) return;
        const dirs = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
        const [dx, dz] = screenDir(...dirs[code]);
        const n = Math.hypot(dx, dz);
        target = new THREE.Vector3(clampX(pos.x + (dx / n) * 40), BALL_R, clampZ(pos.z + (dz / n) * 40));
        parkedId = null;
        kick();
      } else if (down) keys.add(code);
    },
    /** Shows the dive at a fixed point, 0 to 1 (for the stills). */
    setDive(p) {
      diveFrom ??= pos.clone();
      diveP = p;
      kick();
    },
    /** Runs the dive into the foot scanner, then resolves. */
    diveTo() {
      diveFrom = pos.clone();
      divePath = null;
      vel.set(0, 0);
      keys.clear();
      dragPoint = null;
      return new Promise((done) => {
        const t1 = performance.now();
        const step = (now) => {
          diveP = Math.min(1, (now - t1) / 1400);
          if (diveP < 1) requestAnimationFrame(step);
          else setTimeout(done, 120);
        };
        requestAnimationFrame(step);
      });
    },
    get active() {
      return active;
    },
  };
}

function nodeMatLight() {
  return new THREE.MeshStandardMaterial({ color: '#b9c4d0', roughness: 0.45, emissive: ICE, emissiveIntensity: 0.06 });
}

// ---- Textures ----------------------------------------------------------------------

function drawMat() {
  const S = 2; // px per mm
  const c = document.createElement('canvas');
  c.width = MAT_W * S;
  c.height = MAT_D * S;
  const g = c.getContext('2d');
  g.scale(S, S);
  g.fillStyle = PAPER;
  g.fillRect(0, 0, MAT_W, MAT_D);

  // Millimetre paper: 10, 50 and 100 mm lines.
  const lines = (step, color, w) => {
    g.strokeStyle = color;
    g.lineWidth = w;
    g.beginPath();
    for (let x = 0; x <= MAT_W; x += step) g.moveTo(x, 0), g.lineTo(x, MAT_D);
    for (let y = 0; y <= MAT_D; y += step) g.moveTo(0, y), g.lineTo(MAT_W, y);
    g.stroke();
  };
  lines(10, 'rgba(26,28,30,0.06)', 0.5);
  lines(50, 'rgba(26,28,30,0.10)', 0.6);
  lines(100, 'rgba(26,28,30,0.16)', 0.8);

  // Square fiducial markers around the border, like the scanner's mat. The bit
  // patterns are generated here and mean nothing.
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const marker = (x, y, s) => {
    g.fillStyle = INK;
    g.fillRect(x, y, s, s);
    const cell = s / 7;
    g.fillStyle = PAPER;
    for (let i = 1; i < 6; i++) for (let j = 1; j < 6; j++) if (rnd() > 0.5) g.fillRect(x + i * cell, y + j * cell, cell, cell);
  };
  for (let x = 40; x < MAT_W - 60; x += 150) {
    marker(x, 24, 42);
    marker(x, MAT_D - 66, 42);
  }
  for (let y = 174; y < MAT_D - 120; y += 150) {
    marker(24, y, 42);
    marker(MAT_W - 66, y, 42);
  }

  // The 100 mm check bar, which the person measures with a ruler before scanning.
  const bx = 600, by = 100;
  g.fillStyle = INK;
  g.fillRect(bx, by, 100, 6);
  g.lineWidth = 0.8;
  g.strokeStyle = INK;
  for (let i = 0; i <= 100; i += 10) {
    g.beginPath();
    g.moveTo(bx + i, by + 6);
    g.lineTo(bx + i, by + (i % 50 ? 11 : 15));
    g.stroke();
  }
  g.font = '500 9px "IBM Plex Mono"';
  g.fillStyle = INK_SOFT;
  g.fillText('100 MM CHECK BAR', bx, by - 6);

  // Title block, bottom right: a nod to the drawing-sheet design the site started with.
  g.strokeStyle = INK;
  g.lineWidth = 1;
  g.strokeRect(1110, 770, 220, 62);
  g.beginPath();
  g.moveTo(1110, 796);
  g.lineTo(1330, 796);
  g.stroke();
  g.font = '800 15px Unbounded';
  g.fillStyle = INK;
  g.fillText('BRANDON GREENE', 1120, 790);
  g.font = '500 8.5px "IBM Plex Mono"';
  g.fillStyle = INK_SOFT;
  g.fillText('SCAN MAT · SCALE 1:1 · UNITS MM', 1120, 812);
  g.fillText('SHEET 1 OF 1', 1120, 825);

  // The start mark in the middle.
  const cx = MAT_W / 2 + 80, cz = MAT_D / 2 + 40;
  g.strokeStyle = INK;
  g.lineWidth = 1;
  g.beginPath();
  g.arc(cx, cz, 42, 0, Math.PI * 2);
  g.moveTo(cx - 54, cz);
  g.lineTo(cx + 54, cz);
  g.moveTo(cx, cz - 54);
  g.lineTo(cx, cz + 54);
  g.stroke();
  g.font = '500 9px "IBM Plex Mono"';
  g.fillStyle = INK_SOFT;
  g.fillText('START', cx + 48, cz + 60);

  // A placement pad for each station, printed like a crop mark, with its number.
  for (const s of STATIONS) {
    const x = s.x + MAT_W / 2, z = s.z + MAT_D / 2, r = s.r * 0.86, k = 14;
    g.strokeStyle = INK;
    g.lineWidth = 1.2;
    g.beginPath();
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      g.moveTo(x + sx * r, z + sz * (r - k));
      g.lineTo(x + sx * r, z + sz * r);
      g.lineTo(x + sx * (r - k), z + sz * r);
    }
    g.stroke();
    g.font = '500 11px "IBM Plex Mono"';
    g.fillStyle = INK;
    g.fillText(`${s.n}  ${s.name.toUpperCase()}`, x - r, z + r + 16);
  }
  return c;
}

function drawBall() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = BALL;
  g.fillRect(0, 0, 512, 256);
  // Felt: a little noise.
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = `rgba(${Math.random() > 0.5 ? '255,255,220' : '120,140,0'},0.08)`;
    g.fillRect(Math.random() * 512, Math.random() * 256, 2, 2);
  }
  // The seam: two interlocking curves, approximated on the unwrapped sphere.
  g.strokeStyle = '#f7f9ef';
  g.lineWidth = 9;
  g.beginPath();
  for (let x = 0; x <= 512; x += 2) {
    const y = 128 + Math.sin((x / 512) * Math.PI * 2) * 70;
    x ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.stroke();
  return c;
}
