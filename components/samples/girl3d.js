// The 3D character on /samples/swathi-3d/. Loaded only by that page, after first paint (Swathi3D.jsx imports this
// file with import()), so no other page pays for three.js.
// She has a skeleton (scripts/3d/rig2.py: head, chest, hips, two-part arms with hands, legs, three chains of hair,
// two earrings; the hands were modelled in Blender, scripts/3d/bl_hand.py). Nothing is a recorded animation: every
// frame, stepMotion() below works out where each bone should be from what is happening on the page, so she can
// walk at the speed of the scroll, turn her head to a scene, raise an arm towards it, wave, hop, and let her hair
// and earrings swing behind all of it.
//  - her eyes are paint, not shapes, so each eye is treated as a ball behind the face: the shader works out which
//    point of that ball each pixel of the eye opening shows, turns the ball, and looks the iris up there
//    (eyes.webp, made by scripts/3d/eyes.py). So the iris rolls, narrows as it turns away and slides under the
//    lids. The lids, lashes and catch-lights stay where they are, which keeps the face looking like her.
// She is drawn unlit: her texture is a finished painting with the shading already in it (scripts/3d/bake.py), and
// lighting it again made the skin dull. Body and head together turn at most about a third of a circle, because
// the painting is only on her front.
import { DoubleSide, Group, LinearFilter, NoColorSpace, PerspectiveCamera, Quaternion, Scene, ShaderMaterial, TextureLoader, Vector2, Vector3, WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const MODEL = 'girl5.glb'; // a new name whenever the model changes, so no phone keeps an old one
const HOME_Y = -0.75;
const SCALE = 1.5; // the model is 1 unit tall
// the box the drawing was laid over when it was baked (rig2.py); the eye positions are measured in it
const BOX_MIN = [-0.32141, -0.49943, -0.25464];
const BOX_MAX = [0.32019, 0.49982, 0.27353];
// from scripts/3d/eyes.json: where each eye's tile sits on the drawing (x right, y down, 0..1), where the iris is
// in that tile and how big, and the lid colour
const EYES = [
  { c: [0.349, 0.32113], h: [0.095, 0.061015], iris: [0.56053, 0.51316, 0.28737], lid: [0.89, 0.56, 0.4] },
  { c: [0.639, 0.31728], h: [0.095, 0.061015], iris: [0.53421, 0.50263, 0.27579], lid: [0.93, 0.59, 0.42] },
];
const GAZE_YAW = 0.3; // how far the eyes turn, in radians: sideways there is white to roll into,
const GAZE_PITCH = 0.17; // up and down much less
export const BONES = ['root', 'hips', 'chest', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'legL', 'legR', 'hairL1', 'hairL2', 'hairR1', 'hairR2', 'hairB1', 'hairB2', 'earL', 'earR'];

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
    want: 0, turn: 0, turnV: 0, side: 0, hop: 1, hopAgain: false, moved: 0, vel: 0, walk: 0, walkAmt: 0, lean: 0, t: 0,
    gKind: 'wave', gAge: -0.8, // what her arms are doing and for how long; she starts with a wave
    // eyes: where the pointer is (-1..1 from her face), how long ago it moved, how long this stop has shown
    lookX: 0, lookY: 0, lookAge: 99, stopAge: 99, gx: 0, gy: 0, dartX: 0, dartY: 0, dartIn: 2, blink: 1, blinkIn: 2.5, blinkTwice: false,
    sp: {}, // springs, by name: [value, speed]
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
  const hopY = up * 0.13;
  const land = s.hop > 0.8 && s.hop < 1 ? Math.sin((Math.PI * (s.hop - 0.8)) / 0.2) : 0;
  const breathe = Math.sin(t * 1.9);
  const step = Math.sin(s.walk);
  const pose = {
    y: HOME_Y + hopY + step * step * 0.022 * amt,
    ry: turn,
    rx: s.lean * 0.03,
    rz: step * 0.03 * amt,
    squash: 1 + breathe * 0.004 - land * 0.035 - crouch * 0.045 + hopY * 0.25,
    air: up, // 0 on the ground, 1 at the top of a hop: the page shrinks her shadow by it
    t,
  };
  const b = {};
  for (const n of BONES) b[n] = [0, 0, 0];
  pose.bones = b;

  // ----- hips, chest and legs: the walk -----
  b.hips[1] = step * 0.07 * amt;
  b.chest[1] = -step * 0.1 * amt;
  b.chest[2] = step * 0.03 * amt;
  b.chest[0] = breathe * 0.012 + s.lean * 0.03;
  b.legL[0] = step * 0.42 * amt - up * 0.25;
  b.legR[0] = -step * 0.42 * amt - up * 0.25;

  // ----- head: turns further than the body towards the scene, tilts, nods on landing -----
  const headYaw = spring(s, 'headYaw', s.side * 0.24, 26, 8, dt);
  s.gAge += dt;
  const g = Math.max(0, s.gAge);
  const kind = s.gKind;
  let present = 0;
  let wave = 0;
  let cheer = 0;
  if (kind === 'present') present = ss(0.1, 0.55, g) * (1 - 0.8 * ss(2.6, 3.6, g));
  if (kind === 'wave') wave = ss(0, 0.4, g) * (1 - ss(1.9, 2.5, g));
  if (kind === 'cheer') cheer = ss(0.1, 0.5, g) * (1 - 0.72 * ss(1.7, 2.6, g));
  const headTilt = spring(s, 'headTilt', -s.side * 0.07 * present + wave * -0.06 + step * 0.025 * amt, 30, 8, dt) + Math.sin(t * 0.63) * 0.022;
  b.head[0] = Math.sin(t * 0.47 + 1) * 0.018 + land * 0.07 - cheer * 0.05;
  b.head[1] = headYaw - step * 0.03 * amt;
  b.head[2] = headTilt;

  // ----- arms: rest, swing while walking, and what the stop asks for (a turn about z lifts an arm sideways,
  //       about x swings it forward and back; the two sides mirror) -----
  for (const [side, sgn] of [['L', -1], ['R', 1]]) {
    const near = s.side === sgn ? present : 0; // the arm on the scene's side shows it
    const wav = sgn === 1 ? wave : 0; // she waves with the arm on the visitor's right
    const idle = 0.05 + Math.sin(t * 1.3 + sgn) * 0.025;
    const swing = -sgn * step * 0.42 * amt;
    const lift = idle + near * 0.9 + wav * 1.1 + cheer * 0.85 + up * 0.25;
    const a = 'arm' + side;
    const f = 'fore' + side;
    const hnd = 'hand' + side;
    b[a][2] = sgn * spring(s, a + 'z', lift, 70, 11, dt);
    b[a][0] = spring(s, a + 'x', swing - near * 0.6 - wav * 0.45 - cheer * 0.5, 70, 11, dt); // forward too, or her hair hides the arm
    b[f][2] = sgn * spring(s, f + 'z', near * 0.5 + wav * (0.45 + Math.sin(g * 10.5) * 0.35) + cheer * 0.45, 90, 12, dt);
    b[f][0] = spring(s, f + 'x', -0.3 * amt - near * 0.15, 70, 11, dt);
    // the wrist turns as the arm rises, so her thumb is on top and her palm faces the visitor
    b[hnd][3] = -sgn * (0.5 + 0.95 * clamp((Math.abs(b[a][2]) - 0.12) / 0.6, 0, 1)); // a little even at rest, or a hanging hand is seen edge-on
    b[hnd][2] = sgn * spring(s, hnd + 'z', near * 0.2 + wav * Math.sin(g * 10.5 + 0.7) * 0.35 + cheer * 0.2, 90, 10, dt);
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
  if (s.blink < 1) s.blink = Math.min(1, s.blink + dt / 0.2);
  const bl = s.blink < 1 ? Math.sin(Math.PI * s.blink) : 0;
  pose.gx = s.gx;
  pose.gy = s.gy;
  // the upper lid follows the eye down a little, as real lids do
  pose.blink = Math.max(Math.min(1, bl * 1.35), clamp(s.gy, 0, 1) * 0.16);

  // ----- hair and earrings: dragged by her movement, then swinging back past where they hang -----
  const now = { ry: turn + b.head[1], rz: pose.rz + b.head[2], y: pose.y, rx: b.head[0] };
  const was = s.prev || now;
  s.prev = now;
  const vTwist = clamp((now.ry - was.ry) / dt, -4, 4);
  const vSide = clamp((now.rz - was.rz) / dt, -2, 2);
  const vUp = clamp((now.y - was.y) / dt, -1.2, 1.2);
  const vNod = clamp((now.rx - was.rx) / dt, -2, 2);
  for (const [c, k, d, ph] of [['L', 55, 4.6, 0], ['R', 47, 4.2, 2.1], ['B', 40, 5, 4]]) {
    const one = 'hair' + c + '1';
    const two = 'hair' + c + '2';
    const sgn = c === 'L' ? -1 : c === 'R' ? 1 : 0;
    // the lengths lie on her shoulders and hang from her chest bone, so they stay put when the head turns; the
    // swings are kept small, because hair that swings far cuts through her clothes. As she comes down from a hop
    // the sides flare outwards and the back lifts away behind her, never forwards into her
    const yaw = spring(s, one + 'y', clamp(-vTwist * 0.05, -0.12, 0.12), k, d, dt);
    const roll = spring(s, one + 'z', clamp(vSide * 0.1 + vTwist * 0.015 * sgn, -0.1, 0.1) + sgn * clamp(-vUp * 0.14, 0, 0.11) + Math.sin(t * 0.9 + ph) * 0.02 * Math.abs(sgn), k, d, dt);
    const nod = spring(s, one + 'x', (sgn === 0 ? clamp(-vUp * 0.14, 0, 0.11) : 0) + (sgn === 0 ? Math.sin(t * 0.8 + ph) * 0.015 : 0), k, d, dt);
    b[one] = [nod, yaw, roll];
    // the ends lag behind the lengths and swing further
    b[two] = [spring(s, two + 'x', nod * 0.9, k * 0.55, d * 0.7, dt), spring(s, two + 'y', yaw * 0.5, k * 0.55, d * 0.7, dt), spring(s, two + 'z', roll * 0.9, k * 0.55, d * 0.7, dt)];
  }
  for (const c of ['L', 'R']) {
    const e = 'ear' + c;
    b[e][2] = spring(s, e + 'z', -now.rz * 0.85 + clamp(-vSide * 0.16 - vTwist * 0.035, -0.22, 0.22), 95, 3.4, dt);
    b[e][0] = spring(s, e + 'x', clamp(vUp * 0.2 - vNod * 0.15, -0.18, 0.18), 95, 3.4, dt);
  }
  return pose;
}

const VERT = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
attribute vec4 _fx; // x how freely the hair may drift, y hand shade
uniform vec3 boxMin;
uniform vec3 boxSize;
uniform float uTime;
varying vec2 vUv;
varying vec3 vT;
varying float vHand;
varying vec3 vN;
void main() {
  vUv = uv;
  vT = (position - boxMin) / boxSize; // before anything moves, so the eyes stay where they were painted
  vHand = _fx.y;
  vec3 transformed = position;
  // a slow drift that travels down the lengths of her hair, the two sides out of step (the bones do the swinging)
  float w = _fx.x;
  float side = position.x < 0.0 ? -1.0 : 1.0;
  float ph = position.y * 9.0 + position.x * 4.0;
  transformed.x += w * (sin(uTime * 1.25 + ph) * 0.005 + sin(uTime * 2.1 + ph * 1.7) * 0.002 + side * sin(uTime * 0.8 + position.y * 5.0) * 0.003);
  transformed.z += w * cos(uTime * 1.05 + ph * 1.3) * 0.0035;
  vec3 objectNormal = normal;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  vN = normalMatrix * objectNormal;
  #include <skinning_vertex>
  #include <project_vertex>
}`;

const FRAG = /* glsl */ `
uniform sampler2D map;
uniform sampler2D eyes;
uniform vec2 eyeC[2];
uniform vec2 eyeH[2];
uniform vec3 eyeIris[2];
uniform vec3 eyeLid[2];
uniform vec2 uGaze; // how far the eyes are turned: x to her left as the visitor sees it (+ is right), y up
uniform float uBlink;
varying vec2 vUv;
varying vec3 vT;
varying float vHand;
varying vec3 vN;
const vec3 HAND_LIGHT = vec3(0.925, 0.655, 0.490);
const vec3 HAND_DARK = vec3(0.640, 0.350, 0.265);
const float BALL = 2.5; // the eyeball's radius, in iris radii
vec4 tile(float col, float row, vec2 q) {
  q = clamp(q, 0.004, 0.996);
  return texture2D(eyes, vec2((col + q.x) / 3.0, (row + q.y) / 2.0));
}
void main() {
  vec3 col = texture2D(map, vUv).rgb;
  if (vHand > 0.01) col = mix(HAND_DARK, HAND_LIGHT, smoothstep(0.25, 1.0, vHand));
  else if (vT.y > 0.12 && vT.y < 0.262 && abs(abs(vT.x - 0.5) - 0.3) < 0.1 && col.r > 0.35 && col.r > col.g * 1.15 && col.g > col.b * 1.05) {
    // beside each hand the drawing's old fingers were painted onto the hair behind them: back to hair colour
    col = vec3(0.085, 0.08, 0.085);
  }
  if (vT.z > 0.6) { // only her face: the same spot seen from behind is hair
    vec2 at = vec2(vT.x, 1.0 - vT.y);
    // which way the eyes point
    vec3 fwd = vec3(sin(uGaze.x) * cos(uGaze.y), sin(uGaze.y), cos(uGaze.x) * cos(uGaze.y));
    vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), fwd));
    vec3 upv = cross(fwd, right);
    for (int i = 0; i < 2; i++) {
      vec2 q = (at - eyeC[i]) / (2.0 * eyeH[i]) + 0.5;
      if (q.x <= 0.0 || q.x >= 1.0 || q.y <= 0.0 || q.y >= 1.0) continue;
      float row = float(i);
      vec4 plate = tile(0.0, row, q);
      vec4 more = tile(2.0, row, q);
      float lidAt = more.g;
      // the point of the eyeball this pixel shows (the ball sits behind the face, centred on the painted iris)
      vec2 d = (q - eyeIris[i].xy) / (eyeIris[i].z * BALL);
      d.y = -d.y;
      float r2 = dot(d, d);
      vec3 n = vec3(d, sqrt(max(0.0, 1.0 - r2)));
      vec3 eye = plate.rgb * (0.9 + 0.1 * n.z); // the white rounds away at its edges
      eye *= 1.0 - 0.17 * (1.0 - smoothstep(0.0, 0.35, lidAt)); // and the upper lid shades it
      // the same point on the turned ball: where on the iris it falls, if it falls on it
      vec3 m = vec3(dot(n, right), dot(n, upv), dot(n, fwd));
      vec2 qi = eyeIris[i].xy + vec2(m.x, -m.y) * BALL * eyeIris[i].z;
      if (r2 < 1.0 && m.z > 0.0 && qi.x > 0.0 && qi.x < 1.0 && qi.y > 0.0 && qi.y < 1.0) {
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
  // a soft light along her edges, as a studio render has: it lifts her off the background and rounds her shapes
  float edge = 1.0 - abs(normalize(vN).z);
  col += vec3(1.0, 0.96, 0.9) * (edge * edge * edge) * 0.16 * (0.35 + 0.65 * smoothstep(0.0, 0.45, dot(col, vec3(0.333))) + 0.25);
  gl_FragColor = vec4(min(col, 1.0), 1.0);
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
    eyeIris: { value: EYES.map((e) => new Vector3(...e.iris)) },
    eyeLid: { value: EYES.map((e) => new Vector3(...e.lid)) },
    uTime: { value: 0 },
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
    o.geometry.computeVertexNormals(); // for the edge light; the file carries none
    o.frustumCulled = false; // her bones move her, so the stored bounds are not the whole truth
  });
  const bones = {};
  for (const n of BONES) bones[n] = model.getObjectByName(n);
  model.scale.setScalar(SCALE);
  model.position.set((-(BOX_MIN[0] + BOX_MAX[0]) / 2) * SCALE, -BOX_MIN[1] * SCALE, (-(BOX_MIN[2] + BOX_MAX[2]) / 2) * SCALE); // feet on y = 0 of the pivot
  const pivot = new Group(); // turns, hops and squashes about her feet
  pivot.position.y = HOME_Y;
  pivot.add(model);
  scene.add(pivot);

  const s = newMotion();
  const twist = new Quaternion();
  const axis = new Vector3();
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

  function draw(p) {
    pivot.position.y = p.y;
    pivot.rotation.set(p.rx, p.ry, p.rz);
    const wide = 1 / Math.sqrt(p.squash);
    pivot.scale.set(wide, p.squash, wide);
    for (const n of BONES) {
      const r = (p.bones && p.bones[n]) || [0, 0, 0];
      if (!bones[n]) continue;
      bones[n].rotation.set(r[0], r[1], r[2]);
      if (r[3]) bones[n].quaternion.multiply(twist.setFromAxisAngle(axis.copy(bones[n].position).normalize(), r[3])); // a turn of the wrist
    }
    if (p.air !== lastAir && canvas.parentElement) canvas.parentElement.style.setProperty('--air', (lastAir = p.air || 0).toFixed(3));
    uniforms.uTime.value = p.t;
    uniforms.uGaze.value.set(p.gx * GAZE_YAW, -p.gy * GAZE_PITCH);
    uniforms.uBlink.value = p.blink;
    renderer.render(scene, camera);
  }
  const REST = { y: HOME_Y, rx: 0, ry: 0, rz: 0, squash: 1, t: 0, gx: 0, gy: 0, blink: 0, bones: { armL: [0, 0, -0.05], armR: [0, 0, 0.05], handL: [0, 0, 0, 0.5], handR: [0, 0, 0, -0.5] } };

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
      s.want = s.side * 0.3;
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
    // one frame of a given pose, for the checks
    pose(p) {
      fit();
      draw({ ...REST, ...p, bones: { ...REST.bones, ...(p.bones || {}) } });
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
