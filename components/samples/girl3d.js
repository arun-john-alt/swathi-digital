// The 3D character on /samples/swathi-3d/. Loaded only by that page, after first paint (Swathi3D.jsx imports this
// file with import()), so no other page pays for three.js.
// She is one of the VRoid Project's public-domain sample characters (opengameart.org/content/vroid-studio-cc0-models;
// the licence inside the file allows commercial use and changes, no credit needed), restyled and shrunk for the
// page by scripts/3d/vrm_opt.py: black hair, brown eyes, warmer skin, her dress in teal and pink. A character
// artist made her, so she has a proper face, a full skeleton, face shapes (blink, smile) and chains of small bones
// through her hair and skirt.
// Nothing here is a recorded animation: every frame, stepMotion() works out where each bone should be from what is
// happening on the page, so she can walk at the speed of the scroll, turn her head to a scene, raise an arm
// towards it, wave, hop, follow the pointer with her eyes, blink and smile, with her hair and skirt swinging behind.
// Angles in stepMotion are as the visitor sees her: x to the visitor's right, y up, z towards the visitor, and
// "R" means the arm on the visitor's right. mountGirl() turns them into the model's own bones (she is stored
// facing away, with her arms straight out).
import { Box3, Group, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const MODEL = 'girl8.glb'; // a new name whenever the model changes, so no phone keeps an old one
const HOME_Y = -0.84;
const TALL = 1.62; // how tall she is drawn
const ARM_DOWN = 1.2; // how far her arms come down from straight out to hang at her sides
const BODY = ['hips', 'spine', 'chest', 'neck', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'legL', 'shinL', 'legR', 'shinR'];
// which of the model's own bones each of those is (she faces away in the file, so her left is the visitor's right)
const HUMAN = { hips: 'hips', spine: 'spine', chest: 'chest', neck: 'neck', head: 'head', armR: 'leftUpperArm', foreR: 'leftLowerArm', handR: 'leftHand', armL: 'rightUpperArm', foreL: 'rightLowerArm', handL: 'rightHand', legR: 'leftUpperLeg', shinR: 'leftLowerLeg', legL: 'rightUpperLeg', shinL: 'rightLowerLeg', eyeR: 'leftEye', eyeL: 'rightEye' };

const ease = (rate, dt) => 1 - Math.exp(-rate * dt); // the same glide at 30, 60 or 120 frames a second
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ss = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// One frame of her motion, kept apart from three.js so it can be checked with plain numbers.
// Scrolling arrives in lumps (a mouse wheel moves the page about 100 px at a time, a phone sends uneven touch
// moves), so nothing here follows the scroll position directly: the lumps feed a smoothed speed, and her steps
// run from that speed.
export function newMotion() {
  return {
    want: 0, turn: 0, side: 0, hop: 1, hopAgain: false, moved: 0, vel: 0, walk: 0, walkAmt: 0, lean: 0, t: 0,
    gKind: 'wave', gAge: -0.8, // what her arms are doing and for how long; she starts with a wave
    // eyes: where the pointer is (-1..1 from her face), how long ago it moved, how long this stop has shown
    lookX: 0, lookY: 0, lookAge: 99, stopAge: 99, gx: 0, gy: 0, dartX: 0, dartY: 0, dartIn: 2, blink: 1, blinkIn: 2.5, blinkTwice: false,
    sp: {}, // springs, by name: [value, speed]
    chains: [], // her hair and skirt, filled in from the model: { id, px, pz (which way out from her), k, d, ph, skirt }
    prev: null, // last frame's pose, to measure how fast she is moving (what her hair trails behind)
  };
}

// a spring that is pulled to `to` and overshoots a little, in small steps so a slow frame cannot make it lurch
function spring(s, name, to, stiff, damp, dt) {
  const c = s.sp[name] || (s.sp[name] = [to, 0]);
  const parts = Math.max(1, Math.ceil(dt / 0.008));
  const h = dt / parts;
  for (let i = 0; i < parts; i++) {
    c[1] += ((to - c[0]) * stiff - c[1] * damp) * h;
    c[0] += c[1] * h;
  }
  return c[0];
}

export function stepMotion(s, dt, rnd = Math.random) {
  s.t += dt;
  const t = s.t;
  // ----- the whole body: turn, steps, hop -----
  const turn = spring(s, 'turn', s.want, 42, 10.5, dt);
  s.turn = turn;
  const raw = clamp(s.moved / dt, -6, 6); // scroll speed in screens a second
  s.moved = 0;
  s.vel += (raw - s.vel) * ease(7, dt);
  const speed = Math.abs(s.vel);
  s.walk += 7.5 * Math.tanh(s.vel * 1.6) * dt; // her pace tops out, however fast the page is flung
  const amt0 = Math.min(1, speed * 1.4);
  s.walkAmt += (amt0 - s.walkAmt) * ease(amt0 > s.walkAmt ? 6 : 2.6, dt);
  const amt = s.walkAmt;
  s.lean += (Math.tanh(s.vel * 0.8) - s.lean) * ease(5, dt);
  if (s.hop < 1) s.hop = Math.min(1, s.hop + dt / 0.72);
  else if (s.hopAgain) {
    s.hopAgain = false;
    s.hop = 0;
  }
  // a hop starts with a small crouch (the first sixth), then she leaves the ground
  const crouch = s.hop < 0.16 ? Math.sin((Math.PI * s.hop) / 0.16) : 0;
  const up0 = s.hop > 0.16 && s.hop < 1 ? Math.sin((Math.PI * (s.hop - 0.16)) / 0.84) : 0;
  const up = up0 * up0;
  const hopY = up * 0.12;
  const land = s.hop > 0.8 && s.hop < 1 ? Math.sin((Math.PI * (s.hop - 0.8)) / 0.2) : 0;
  const breathe = Math.sin(t * 1.9);
  const step = Math.sin(s.walk);
  const bend = crouch * 0.5 + land * 0.35; // knees give as she takes off and lands
  const pose = {
    y: HOME_Y + hopY + step * step * 0.012 * amt - bend * 0.03,
    ry: turn,
    rx: s.lean * 0.02,
    rz: step * 0.02 * amt,
    squash: 1,
    air: up, // 0 on the ground, 1 at the top of a hop: the page shrinks her shadow by it
    t,
  };
  const b = {};
  for (const n of BODY) b[n] = [0, 0, 0];
  pose.bones = b;

  // ----- hips, spine and legs: the walk (a turn about x swings a leg forward and back) -----
  b.hips[1] = step * 0.09 * amt;
  b.hips[2] = step * 0.03 * amt;
  b.spine[1] = -step * 0.07 * amt;
  b.spine[0] = s.lean * 0.04 + bend * 0.12;
  b.chest[1] = -step * 0.08 * amt;
  b.chest[0] = breathe * 0.012;
  b.legL[0] = -step * 0.5 * amt - bend * 0.5 - up * 0.2;
  b.legR[0] = step * 0.5 * amt - bend * 0.5 - up * 0.2;
  b.shinL[0] = Math.max(0, step) * 0.7 * amt + bend * 1.0 + up * 0.5; // the knee of the leg that is swinging back bends
  b.shinR[0] = Math.max(0, -step) * 0.7 * amt + bend * 1.0 + up * 0.5;

  // ----- head: turns further than the body towards the scene, tilts, nods on landing -----
  const headYaw = spring(s, 'headYaw', s.side * 0.26, 26, 8, dt);
  s.gAge += dt;
  const g = Math.max(0, s.gAge);
  const kind = s.gKind;
  let present = 0;
  let wave = 0;
  let cheer = 0;
  if (kind === 'present') present = ss(0.1, 0.55, g) * (1 - 0.8 * ss(2.6, 3.6, g));
  if (kind === 'wave') wave = ss(0, 0.4, g) * (1 - ss(2.0, 2.6, g));
  if (kind === 'cheer') cheer = ss(0.1, 0.5, g) * (1 - 0.72 * ss(1.7, 2.6, g));
  const tilt = spring(s, 'headTilt', -s.side * 0.08 * present - wave * 0.1 + step * 0.02 * amt, 30, 8, dt) + Math.sin(t * 0.63) * 0.025;
  b.neck[1] = headYaw * 0.4;
  b.head[0] = Math.sin(t * 0.47 + 1) * 0.02 + land * 0.08 - cheer * 0.08;
  b.head[1] = headYaw * 0.6 - step * 0.03 * amt;
  b.head[2] = tilt;

  // ----- arms (0 = hanging): about z lifts an arm out to its side, about x swings it forward and back -----
  for (const [side, sgn] of [['L', -1], ['R', 1]]) {
    const near = s.side === sgn ? present : 0; // the arm on the scene's side shows it
    const wav = sgn === 1 ? wave : 0; // she waves with the arm on the visitor's right
    const idle = 0.04 + Math.sin(t * 1.3 + sgn) * 0.02;
    const lift = spring(s, 'lift' + side, idle + near * 1.0 + wav * 1.25 + cheer * 1.7 + up * 0.25, 70, 11, dt);
    const fwd = spring(s, 'fwd' + side, -sgn * step * 0.45 * amt - near * 0.5 - wav * 0.25 - cheer * 0.15, 70, 11, dt);
    b['arm' + side] = [fwd, 0, sgn * lift];
    // the elbow: bends up when she shows a scene, waves or cheers, and a little forward as she walks
    const upBend = spring(s, 'elb' + side, near * 0.75 + wav * (1.25 + Math.sin(g * 10.5) * 0.38) + cheer * 0.55, 90, 12, dt);
    const fwdBend = spring(s, 'elf' + side, 0.12 + 0.3 * amt + near * 0.15, 70, 11, dt);
    b['fore' + side] = [0, -sgn * fwdBend, sgn * upBend];
    b['hand' + side] = [0, 0, sgn * spring(s, 'hnd' + side, wav * Math.sin(g * 10.5 + 0.7) * 0.3 + near * 0.15, 90, 10, dt)];
  }

  // ----- eyes -----
  s.lookAge += dt;
  s.stopAge += dt;
  let tx = 0;
  let ty = 0;
  if (s.lookAge < 3) {
    tx = s.lookX; // the pointer or a finger, while it is moving
    ty = s.lookY;
  } else if (s.stopAge < 2.4 && s.side !== 0) {
    tx = s.side * 0.95; // a glance up at the scene that has just appeared beside her
    ty = -0.5;
  } else {
    s.dartIn -= dt; // otherwise she looks at the visitor, with a small glance away now and then
    if (s.dartIn <= 0) {
      const away = rnd() < 0.45;
      s.dartX = away ? (rnd() * 2 - 1) * 0.5 : 0;
      s.dartY = away ? (rnd() * 2 - 1) * 0.3 : 0;
      s.dartIn = away ? 0.5 + rnd() * 0.9 : 1.6 + rnd() * 2.6;
    }
    tx = s.dartX;
    ty = s.dartY;
  }
  tx -= (turn + headYaw) * 1.6; // her eyes stay on what she is looking at while her body and head turn
  const far = Math.hypot(tx, ty);
  if (far > 1) {
    tx /= far;
    ty /= far;
  }
  const jump = Math.hypot(tx - s.gx, ty - s.gy);
  s.gx += (tx - s.gx) * ease(jump > 0.25 ? 26 : 14, dt); // eyes move in quick jumps, then settle
  s.gy += (ty - s.gy) * ease(jump > 0.25 ? 26 : 14, dt);
  s.blinkIn -= dt;
  if (s.blinkIn <= 0 && s.blink >= 1) {
    s.blink = 0;
    s.blinkTwice = !s.blinkTwice && rnd() < 0.18; // now and then two blinks close together, never three
    s.blinkIn = s.blinkTwice ? 0.32 : 2.6 + rnd() * 3.4;
  }
  if (jump > 0.9 && s.blink >= 1 && s.blinkIn > 0.4) s.blink = 0; // people blink when their eyes jump a long way
  if (s.blink < 1) s.blink = Math.min(1, s.blink + dt / 0.18);
  const bl = s.blink < 1 ? Math.sin(Math.PI * s.blink) : 0;
  pose.gx = s.gx;
  pose.gy = s.gy;
  pose.blink = Math.min(1, bl * 1.4);
  pose.smile = spring(s, 'smile', 0.22 + wave * 0.6 + cheer * 0.7 + present * 0.25, 40, 9, dt);

  // ----- hair and skirt: dragged by her movement, then swinging back past where they hang -----
  const now = { ry: turn + b.neck[1] + b.head[1], rz: pose.rz + b.head[2], y: pose.y };
  const was = s.prev || now;
  s.prev = now;
  const vTwist = clamp((now.ry - was.ry) / dt, -4, 4);
  const vSide = clamp((now.rz - was.rz) / dt, -2, 2);
  const vUp = clamp((now.y - was.y) / dt, -1.2, 1.2);
  const flare = clamp(-vUp * 0.45, -0.1, 0.3); // as she comes down from a hop, everything loose lifts outwards
  pose.chains = {};
  for (const c of s.chains) {
    // what the end of this chain should do: a small swing to the visitor's right (sx) and towards them (sz)
    const gain = c.skirt ? 0.6 : 1;
    let sx = -vTwist * 0.11 * c.pz * gain + vSide * 0.16 + c.px * flare + Math.sin(t * 0.9 + c.ph) * 0.012 + (c.skirt ? step * 0.05 * amt * c.pz : step * 0.04 * amt);
    let sz = vTwist * 0.11 * c.px * gain + c.pz * flare + Math.cos(t * 0.7 + c.ph * 1.3) * 0.01 - s.vel * 0.04 + (c.skirt ? Math.abs(step) * 0.05 * amt * c.pz : 0);
    sx = clamp(sx, -0.3, 0.3);
    sz = clamp(sz, -0.3, 0.3);
    const inward = -(sx * c.px + sz * c.pz) - 0.03; // never far inwards, where her body is
    if (inward > 0) {
      sx += c.px * inward;
      sz += c.pz * inward;
    }
    pose.chains[c.id] = [spring(s, c.id + 'x', sx, c.k, c.d, dt), spring(s, c.id + 'z', sz, c.k, c.d, dt)];
  }
  return pose;
}

// `opts.still` draws nothing by itself: the caller sets a pose and asks for one frame (used by the checks in
// scripts/3d and to make the still picture).
export async function mountGirl(canvas, base, opts = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power', preserveDrawingBuffer: !!opts.still });
  const scene = new Scene();
  // same camera as the still picture shown before she loads, so the swap is not a jump
  const camera = new PerspectiveCamera(opts.fov || 24, 1, 0.1, 50);
  camera.position.set(...(opts.eye || [0, 0.1, 4.6]));
  camera.lookAt(...(opts.at || [0, 0.02, 0]));

  // opts.glb: the model file, if the page has already started downloading it (Swathi3D.jsx does, while this
  // script is still on its way, so a slow phone is not kept waiting for one after the other)
  const loader = new GLTFLoader();
  const gltf = await (opts.glb ? opts.glb.then((buf) => loader.parseAsync(buf, `${base}/`)) : loader.loadAsync(`${base}/${MODEL}`));
  const notes = (gltf.asset && gltf.asset.extras) || {};
  const model = gltf.scene;
  const faces = []; // the pieces of her face that carry the face shapes
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false; // her bones move her, so the stored bounds are not the whole truth
    if (o.material.map) o.material.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    if (o.morphTargetInfluences) faces.push(o);
  });
  // she is stored facing away, at her own size: turn her round, and scale her to stand TALL with her feet on the pivot
  model.rotation.y = Math.PI;
  const box = new Box3().setFromObject(model);
  const k = TALL / (box.max.y - box.min.y);
  model.scale.setScalar(k);
  model.position.y = -box.min.y * k;
  const pivot = new Group(); // turns and hops about her feet
  pivot.position.y = HOME_Y;
  pivot.add(model);
  scene.add(pivot);
  pivot.updateMatrixWorld(true);

  const bones = {};
  for (const n in HUMAN) bones[n] = model.getObjectByName((notes.bones || {})[HUMAN[n]]);
  // hair and skirt: each is a chain of small bones from the one the notes name; which way it hangs out from her
  // (as the visitor sees her) decides how it swings
  const chains = [];
  const at = new Vector3();
  (notes.springs || []).forEach((sp, i) => {
    if (sp.kind === 'bust') return;
    const links = [];
    for (let o = model.getObjectByName(sp.bone); o && o.isBone; o = o.children.find((c) => c.isBone)) links.push(o);
    if (!links.length) return;
    links[0].getWorldPosition(at);
    const far = Math.hypot(at.x, at.z) || 1;
    const skirt = sp.kind === 'skirt';
    chains.push({ id: 'c' + i, links, px: at.x / far, pz: at.z / far, skirt, k: (skirt ? 60 : 30) + ((i * 7) % 14), d: (skirt ? 7 : 3.6) + ((i * 5) % 7) * 0.2, ph: i * 1.7 });
  });

  const s = newMotion();
  s.chains = chains;
  let lastAir = -1;
  let raf = 0;
  let last = 0;
  let running = false;
  let w = 0;
  let h = 0;

  function fit() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || (r.width === w && r.height === h)) return;
    w = r.width;
    h = r.height;
    renderer.setPixelRatio(opts.ratio || Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function shape(name, amount) {
    for (const [, index, weight] of (notes.shapes || {})[name] || []) for (const f of faces) f.morphTargetInfluences[index] = amount * weight;
  }

  function draw(p) {
    pivot.position.y = p.y;
    pivot.rotation.set(p.rx, p.ry, p.rz);
    const pb = p.bones || {};
    for (const n of BODY) {
      const o = bones[n];
      if (!o) continue;
      const r = pb[n] || [0, 0, 0];
      // her arms are stored straight out: bring them down to her sides first
      const down = n === 'armR' ? -ARM_DOWN : n === 'armL' ? ARM_DOWN : 0;
      o.rotation.set(-r[0], r[1], -(r[2] + down)); // her own axes: x and z run the other way, as she is stored facing away
    }
    const gx = p.gx || 0;
    const gy = p.gy || 0;
    for (const n of ['eyeL', 'eyeR']) if (bones[n]) bones[n].rotation.set(-gy * 0.1, gx * 0.16, 0);
    shape('blink', Math.max(p.blink || 0, clamp(gy, 0, 1) * 0.18)); // her lids follow her eyes down a little
    shape('fun', p.smile || 0);
    for (const c of chains) {
      const v = (p.chains && p.chains[c.id]) || [0, 0];
      // the same small bend at every link, so the chain curves; less at the root, which sits against her
      c.links.forEach((o, i) => o.rotation.set(v[1] * (i ? 0.6 : 0.35), 0, -v[0] * (i ? 0.6 : 0.35)));
    }
    if (p.air !== lastAir && canvas.parentElement) canvas.parentElement.style.setProperty('--air', (lastAir = p.air || 0).toFixed(3));
    renderer.render(scene, camera);
  }
  const REST = { y: HOME_Y, rx: 0, ry: 0, rz: 0, t: 0, smile: 0.22, bones: { armL: [0, 0, -0.04], armR: [0, 0, 0.04], foreL: [0, 0.12, 0], foreR: [0, -0.12, 0] } };

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.max(0.001, Math.min(0.05, (now - last) / 1000 || 0.016));
    last = now;
    draw(stepMotion(s, dt));
  }

  function start() {
    if (running || opts.still) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }
  const onVis = () => (document.hidden ? stop() : start());
  document.addEventListener('visibilitychange', onVis);
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);
  fit();
  draw(REST);
  start();

  return {
    // a stop of the page: which side its scene is on (-1 left, 0 none, 1 right, as the visitor sees it) and what
    // her arms do about it: 'present' shows the scene, 'wave' says hello, 'cheer' lifts both
    face(dir, hop = true, kind = dir ? 'present' : 'none') {
      s.side = Math.sign(dir);
      s.want = s.side * 0.28;
      s.stopAge = 0;
      if (hop) {
        s.gKind = kind;
        s.gAge = -0.15;
        this.hop();
      }
    },
    // called with the scroll distance moved since the last call, in screen heights
    walk(delta) {
      s.moved += delta;
    },
    // where the pointer or a finger is, -1..1 each way from her face; only her eyes follow it
    look(x, y) {
      s.lookX = clamp(x, -1, 1);
      s.lookY = clamp(y, -1, 1);
      s.lookAge = 0;
    },
    // a hop asked for while she is in the air waits until she lands, so she never snaps back to the floor
    hop() {
      if (s.hop >= 1) s.hop = 0;
      else if (s.hop > 0.5) s.hopAgain = true;
    },
    // a tap on her: a hop and a wave
    greet() {
      this.hop();
      if (s.gKind !== 'wave' || s.gAge > 2.5) {
        s.gKind = 'wave';
        s.gAge = 0;
      }
    },
    // one frame of a given pose, for the checks: bones (as stepMotion names them), gx, gy, blink, smile, chains
    pose(p) {
      fit();
      draw({ ...REST, ...p, bones: { ...REST.bones, ...(p.bones || {}) } });
    },
    dispose() {
      stop();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      model.traverse((o) => {
        if (!o.isMesh) return;
        o.geometry.dispose();
        if (o.material.map) o.material.map.dispose();
        o.material.dispose();
      });
      renderer.dispose();
    },
  };
}
