// The 3D character on /samples/swathi-3d/. Loaded only by that page, after first paint (Swathi3D.jsx imports this
// file with import()), so no other page pays for three.js.
// The model has no skeleton, so her body moves as one piece: she turns to the scene beside her, hops when the stop
// changes, waddles while the page scrolls and breathes when it is still. Three things move on their own:
//  - her eyes: they are paint, not shapes, so the iris is a separate small picture (eyes.webp, made by
//    scripts/3d/eyes.py) that the shader slides inside the opening of each eye. The lids, lashes and catch-lights
//    stay where they are, which is what keeps the face looking like her. She also blinks.
//  - her hair and earrings: each vertex carries a weight (scripts/3d/rig.py) saying how freely it may move, none on
//    the scalp and all of it at the ends. The vertex shader drifts them and lets them trail behind her movements.
//  - her hands are small rounded shapes rig.py puts in place of the generator's claws, shaded here.
// She is drawn unlit: her texture is a finished painting with the shading already in it (scripts/3d/bake.py), and
// lighting it again made the skin dull. Her turn is kept within about a third of a circle, because the painting
// is only on her front.
import { DoubleSide, Group, LinearFilter, NoColorSpace, PerspectiveCamera, Scene, ShaderMaterial, TextureLoader, Vector2, Vector3, WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const MODEL = 'girl3.glb'; // a new name whenever the model changes, so no phone keeps an old one
const MAX_TURN = 0.6;
const HOME_Y = -0.75;
const SCALE = 1.5; // the model is 1 unit tall
// the box the drawing was laid over when it was baked (rig.py prints it); the eye positions are measured in it
const BOX_MIN = [-0.32141, -0.49943, -0.25464];
const BOX_MAX = [0.32019, 0.49982, 0.27353];
// from scripts/3d/eyes.json: where each eye's tile sits on the drawing (x right, y down, 0..1) and the lid colour
const EYES = [
  { c: [0.349, 0.32113], h: [0.095, 0.061015], lid: [0.89, 0.56, 0.4] },
  { c: [0.639, 0.31728], h: [0.095, 0.061015], lid: [0.93, 0.59, 0.42] },
];
// how far the iris may slide, as a share of its tile: sideways there is white to move into, up and down hardly any
const GAZE_X = 0.052;
const GAZE_Y = 0.026;

// One frame of her motion, kept apart from three.js so it can be checked with plain numbers.
// Scrolling arrives in lumps (a mouse wheel moves the page about 100 px at a time, a phone sends uneven touch
// moves), so nothing here follows the scroll position directly: the lumps feed a smoothed speed, and her steps
// and sway run from that speed. Driving her steps straight from the scroll made her jump between poses.
export function newMotion() {
  return {
    want: 0, turn: 0, turnV: 0, hop: 1, hopAgain: false, moved: 0, vel: 0, walk: 0, walkAmt: 0, lean: 0, t: 0,
    // eyes: where the pointer is (lookX, lookY, -1..1 from her face), how long ago it moved, how long this stop has shown
    lookX: 0, lookY: 0, lookAge: 99, stopAge: 99, gx: 0, gy: 0, dartX: 0, dartY: 0, dartIn: 2, blink: 1, blinkIn: 2.5, blinkTwice: false,
    // hair and earrings: three trailing springs (twist, up and down, sideways) and the last pose to measure speed from
    hx: 0, hxV: 0, hy: 0, hyV: 0, hz: 0, hzV: 0, ex: 0, exV: 0, pry: 0, py: HOME_Y, prz: 0, first: true,
  };
}
const ease = (rate, dt) => 1 - Math.exp(-rate * dt); // the same glide at 30, 60 or 120 frames a second
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// a spring that is pulled to `to` and overshoots a little: returns the new [value, speed]
function spring(v, sp, to, stiff, damp, dt) {
  const parts = Math.max(1, Math.ceil(dt / 0.008));
  const h = dt / parts;
  for (let i = 0; i < parts; i++) {
    sp += ((to - v) * stiff - sp * damp) * h;
    v += sp * h;
  }
  return [v, sp];
}

export function stepMotion(s, dt, rnd = Math.random) {
  s.t += dt;
  // a soft spring to the wanted turn, in small steps so a slow frame cannot make it lurch
  [s.turn, s.turnV] = spring(s.turn, s.turnV, s.want, 42, 10.5, dt);
  // scroll speed in screens a second, smoothed
  const raw = clamp(s.moved / dt, -6, 6);
  s.moved = 0;
  s.vel += (raw - s.vel) * ease(7, dt);
  const speed = Math.abs(s.vel);
  s.walk += 7.5 * Math.tanh(s.vel * 1.6) * dt; // her pace tops out, however fast the page is flung
  const amt = Math.min(1, speed * 1.4);
  s.walkAmt += (amt - s.walkAmt) * ease(amt > s.walkAmt ? 6 : 2.6, dt);
  s.lean += (Math.tanh(s.vel * 0.8) - s.lean) * ease(5, dt);

  if (s.hop < 1) s.hop = Math.min(1, s.hop + dt / 0.62);
  else if (s.hopAgain) {
    s.hopAgain = false;
    s.hop = 0;
  }
  const up = s.hop < 1 ? Math.sin(Math.PI * s.hop) : 0;
  const hopY = up * up * 0.13; // eased at take-off and landing
  const land = s.hop > 0.8 && s.hop < 1 ? Math.sin((Math.PI * (s.hop - 0.8)) / 0.2) : 0;
  const breathe = Math.sin(s.t * 1.9) * 0.006;
  const sway = Math.sin(s.walk);
  const squash = 1 + breathe - land * 0.035 + hopY * 0.25;
  const pose = {
    y: HOME_Y + hopY + sway * sway * 0.03 * s.walkAmt,
    ry: s.turn,
    rx: s.lean * 0.035,
    rz: sway * 0.06 * s.walkAmt,
    squash,
  };

  // --- eyes ---
  s.lookAge += dt;
  s.stopAge += dt;
  let tx = 0;
  let ty = 0;
  if (s.lookAge < 3) {
    tx = s.lookX; // the pointer or a finger, while it is moving
    ty = s.lookY;
  } else if (s.stopAge < 2.4 && s.want !== 0) {
    tx = Math.sign(s.want) * 0.95; // a glance up at the scene that has just appeared beside her
    ty = -0.6;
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
  tx -= s.turn * 1.5; // her eyes stay on what she is looking at while her body turns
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
  if (s.blink < 1) s.blink = Math.min(1, s.blink + dt / 0.2);
  const b = s.blink < 1 ? Math.sin(Math.PI * s.blink) : 0;
  pose.gx = s.gx;
  pose.gy = s.gy;
  pose.blink = Math.min(1, b * 1.35); // shut for a moment at the middle of the blink

  // --- hair and earrings: they are dragged by her movement and spring back past the rest position ---
  if (s.first) {
    s.first = false;
    s.pry = pose.ry;
    s.py = pose.y;
    s.prz = pose.rz;
  }
  const vTwist = clamp((pose.ry - s.pry) / dt, -4, 4);
  const vUp = clamp((pose.y - s.py) / dt, -1.2, 1.2);
  const vSide = clamp((pose.rz - s.prz) / dt, -1.5, 1.5);
  s.pry = pose.ry;
  s.py = pose.y;
  s.prz = pose.rz;
  [s.hx, s.hxV] = spring(s.hx, s.hxV, clamp(-vTwist * 0.11, -0.2, 0.2), 70, 5.2, dt);
  [s.hy, s.hyV] = spring(s.hy, s.hyV, clamp(-vUp * 0.045, -0.03, 0.03), 95, 7, dt);
  [s.hz, s.hzV] = spring(s.hz, s.hzV, clamp(vSide * 0.05, -0.04, 0.04), 60, 5, dt);
  [s.ex, s.exV] = spring(s.ex, s.exV, clamp(-vTwist * 0.02 + vSide * 0.03, -0.03, 0.03), 110, 3.2, dt);
  pose.hx = s.hx;
  pose.hy = s.hy;
  pose.hz = s.hz;
  pose.ex = s.ex;
  pose.t = s.t;
  return pose;
}

const VERT = /* glsl */ `
attribute vec3 _fx; // x how freely the hair may move, y hand shade, z earring
uniform vec3 boxMin;
uniform vec3 boxSize;
uniform float uTime;
uniform vec3 uHair; // twist, up and down, sideways
uniform float uEar;
varying vec2 vUv;
varying vec3 vT;
varying float vHand;
void main() {
  vUv = uv;
  vT = (position - boxMin) / boxSize; // before anything moves, so the eyes stay where they were painted
  vHand = _fx.y;
  vec3 p = position;
  float w = _fx.x;
  float side = p.x < 0.0 ? -1.0 : 1.0;
  float ph = p.y * 9.0 + p.x * 4.0;
  // a slow drift that travels down the lengths, the two sides out of step
  p.x += w * (sin(uTime * 1.25 + ph) * 0.0075 + sin(uTime * 2.1 + ph * 1.7) * 0.003 + side * sin(uTime * 0.8 + p.y * 5.0) * 0.004);
  p.z += w * cos(uTime * 1.05 + ph * 1.3) * 0.005;
  // trailing behind her turn (around her), her hop (up and down) and her waddle (sideways)
  float ww = w * w;
  p.x += ww * (uHair.x * p.z * 2.2 + uHair.z);
  p.z -= ww * uHair.x * p.x * 2.2;
  p.y += ww * uHair.y;
  p.x += _fx.z * uEar * 0.35; // a small swing: more than this pulls the earrings out of shape
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const FRAG = /* glsl */ `
uniform sampler2D map;
uniform sampler2D eyes;
uniform vec2 eyeC[2];
uniform vec2 eyeH[2];
uniform vec3 eyeLid[2];
uniform vec2 uGaze;
uniform float uBlink;
varying vec2 vUv;
varying vec3 vT;
varying float vHand;
const vec3 HAND_LIGHT = vec3(0.925, 0.655, 0.490);
const vec3 HAND_DARK = vec3(0.700, 0.405, 0.300);
vec4 tile(float col, float row, vec2 q) {
  q = clamp(q, 0.004, 0.996);
  return texture2D(eyes, vec2((col + q.x) / 3.0, (row + q.y) / 2.0));
}
void main() {
  vec3 col = texture2D(map, vUv).rgb;
  if (vHand > 0.01) col = mix(HAND_DARK, HAND_LIGHT, smoothstep(0.3, 1.0, vHand));
  else if (vT.y > 0.12 && vT.y < 0.262 && abs(abs(vT.x - 0.5) - 0.3) < 0.1 && col.r > 0.35 && col.r > col.g * 1.15 && col.g > col.b * 1.05) {
    // beside each hand the drawing's old fingers were painted onto the hair behind them: back to hair colour
    col = vec3(0.085, 0.08, 0.085);
  }
  if (vT.z > 0.6) { // only her face: the same spot seen from behind is hair
    vec2 at = vec2(vT.x, 1.0 - vT.y);
    for (int i = 0; i < 2; i++) {
      vec2 q = (at - eyeC[i]) / (2.0 * eyeH[i]) + 0.5;
      if (q.x <= 0.0 || q.x >= 1.0 || q.y <= 0.0 || q.y >= 1.0) continue;
      float row = float(i);
      vec4 plate = tile(0.0, row, q);
      vec4 more = tile(2.0, row, q);
      float lidAt = more.g;
      vec3 eye = plate.rgb * (1.0 - 0.16 * (1.0 - smoothstep(0.0, 0.35, lidAt))); // the upper lid shades the white
      vec2 qi = q - uGaze;
      if (qi.x > 0.0 && qi.x < 1.0 && qi.y > 0.0 && qi.y < 1.0) {
        vec4 iris = tile(1.0, row, qi);
        eye = mix(eye, iris.rgb, iris.a);
      }
      eye = mix(eye, vec3(1.0), more.r * 0.97); // catch-lights do not move with the iris
      col = mix(col, eye, plate.a);
      // a blink: the lid comes down to just above the lower lashes, with the upper lashes along its edge
      float edge = uBlink * 0.88;
      float shut = (1.0 - smoothstep(edge - 0.03, edge + 0.03, lidAt)) * step(0.001, uBlink);
      shut = max(shut, smoothstep(0.85, 1.0, uBlink)); // fully shut: nothing shows under the lashes
      vec3 lid = eyeLid[i] * (0.86 + 0.14 * smoothstep(0.0, 0.8, lidAt));
      float lash = (1.0 - smoothstep(0.02, 0.1, abs(lidAt - edge))) * smoothstep(0.05, 0.3, uBlink);
      col = mix(col, mix(lid, vec3(0.07, 0.05, 0.05), lash), max(shut, lash) * more.b);
    }
  }
  gl_FragColor = vec4(col, 1.0);
}`;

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
  const [gltf, atlas] = await Promise.all([
    opts.glb ? opts.glb.then((buf) => loader.parseAsync(buf, `${base}/`)) : loader.loadAsync(`${base}/${MODEL}`),
    new TextureLoader().loadAsync(`${base}/eyes.webp`),
  ]);
  // both pictures are used as they are (their colours are already the finished ones), so neither is converted
  atlas.colorSpace = NoColorSpace;
  atlas.flipY = false;
  atlas.generateMipmaps = false;
  atlas.minFilter = LinearFilter;
  atlas.magFilter = LinearFilter;
  const uniforms = {
    map: { value: null },
    eyes: { value: atlas },
    boxMin: { value: new Vector3(...BOX_MIN) },
    boxSize: { value: new Vector3(BOX_MAX[0] - BOX_MIN[0], BOX_MAX[1] - BOX_MIN[1], BOX_MAX[2] - BOX_MIN[2]) },
    eyeC: { value: EYES.map((e) => new Vector2(...e.c)) },
    eyeH: { value: EYES.map((e) => new Vector2(...e.h)) },
    eyeLid: { value: EYES.map((e) => new Vector3(...e.lid)) },
    uTime: { value: 0 },
    uHair: { value: new Vector3() },
    uEar: { value: 0 },
    uGaze: { value: new Vector2() },
    uBlink: { value: 0 },
  };
  const material = new ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, side: DoubleSide });
  const model = gltf.scene;
  model.traverse((o) => {
    if (!o.isMesh) return;
    const map = o.material.map;
    map.colorSpace = NoColorSpace;
    map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    map.needsUpdate = true;
    uniforms.map.value = map;
    o.material = material;
    o.frustumCulled = false; // the shader moves her hair, so the stored bounds are not the whole truth
  });
  model.scale.setScalar(SCALE);
  model.position.set((-(BOX_MIN[0] + BOX_MAX[0]) / 2) * SCALE, -BOX_MIN[1] * SCALE, (-(BOX_MIN[2] + BOX_MAX[2]) / 2) * SCALE); // feet on y = 0 of the pivot
  const pivot = new Group(); // turns, hops and squashes about her feet
  pivot.position.y = HOME_Y;
  pivot.add(model);
  scene.add(pivot);

  const s = newMotion();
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

  function draw(p) {
    pivot.position.y = p.y;
    pivot.rotation.set(p.rx, p.ry, p.rz);
    const wide = 1 / Math.sqrt(p.squash);
    pivot.scale.set(wide, p.squash, wide);
    uniforms.uTime.value = p.t;
    uniforms.uHair.value.set(p.hx, p.hy, p.hz);
    uniforms.uEar.value = p.ex;
    uniforms.uGaze.value.set(p.gx * GAZE_X, p.gy * GAZE_Y);
    uniforms.uBlink.value = p.blink;
    renderer.render(scene, camera);
  }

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
  draw({ y: HOME_Y, rx: 0, ry: 0, rz: 0, squash: 1, t: 0, hx: 0, hy: 0, hz: 0, ex: 0, gx: 0, gy: 0, blink: 0 });
  start();

  return {
    // which way she looks: -1 left, 0 ahead, 1 right (as the visitor sees it)
    face(dir, hop = true) {
      s.want = Math.max(-MAX_TURN, Math.min(MAX_TURN, dir * 0.45));
      s.stopAge = 0;
      if (hop) this.hop();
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
    // one frame of a given pose, for the checks
    pose(p) {
      fit();
      draw({ y: HOME_Y, rx: 0, ry: 0, rz: 0, squash: 1, t: 0, hx: 0, hy: 0, hz: 0, ex: 0, gx: 0, gy: 0, blink: 0, ...p });
    },
    dispose() {
      stop();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      atlas.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
