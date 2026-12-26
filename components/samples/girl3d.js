// The 3D character on /samples/swathi-3d/. Loaded only by that page, after first paint (Swathi3D.jsx imports this
// file with import()), so no other page pays for three.js.
// She is built from separate clean parts measured off one approved drawing (scripts/3d/girl6/parts.py makes her
// body and clothes; scripts/3d/girl8/: head8.py makes her head and hair, pack8.py the picture and the file; bl_ao.py the
// soft shade), with a skeleton: head, chest, hips, two-part arms
// with hands, legs, three chains of hair, two earrings. Nothing is a recorded animation: every
// frame, stepMotion() below works out where each bone should be from what is happening on the page, so she can
// walk at the speed of the scroll, turn her head to a scene, raise an arm towards it, wave, hop, and let her hair
// and earrings swing behind all of it.
//  - her eyes are paint, not shapes, so each eye is treated as a ball behind the face: the shader works out which
//    point of that ball each pixel of the eye opening shows, turns the ball, and looks the iris up there
//    (eyes8.webp, made by pack8.py). So the iris rolls, narrows as it turns away and slides under the
//    lids. The lids, lashes and catch-lights stay where they are, which keeps the face looking like her.
// Her face is the drawing itself, laid straight on from the front; it has its own shading, so the light only touches it
// lightly. Clothes, hands, feet and hair are lit as she moves. Her hair is separate thick locks: each point knows which
// way its strands run, so the shine slides along them as she turns.
import { DoubleSide, Group, LinearFilter, NoColorSpace, PerspectiveCamera, Quaternion, Scene, ShaderMaterial, TextureLoader, Vector2, Vector3, WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const MODEL = 'girl10.glb'; // a new name whenever the model changes, so no phone keeps an old one
const HOME_Y = -0.75;
const SCALE = 1.5 / 0.96; // the model is stored 0.96 units tall, so every position fits in 16 bits
// printed by pack.py: where each eye's tile sits on her picture (x right, y down, 0..1), where the iris is
// in that tile and how big
const EYES = [
  { c: [0.1826, 0.36188], h: [0.06757, 0.06906], iris: [0.53, 0.53, 0.32125] },
  { c: [0.41334, 0.36188], h: [0.06757, 0.06906], iris: [0.4668, 0.53, 0.32125] },
];
const GAZE_YAW = 0.25; // how far the eyes turn, in radians: sideways there is white to roll into,
const GAZE_PITCH = 0.17; // up and down much less
export const BONES = ['root', 'hips', 'chest', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'legL', 'legR', 'hairL1', 'hairL2', 'hairR1', 'hairR2', 'hairB1', 'hairB2', 'earL', 'earR', 'fingL', 'fingR'];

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
  const headYaw = spring(s, 'headYaw', s.side * 0.17, 26, 8, dt);
  s.gAge += dt;
  const g = Math.max(0, s.gAge);
  const kind = s.gKind;
  let present = 0;
  let wave = 0;
  let cheer = 0;
  if (kind === 'present') present = ss(0.1, 0.55, g) * (1 - 0.8 * ss(2.6, 3.6, g));
  if (kind === 'wave') wave = ss(0, 0.4, g) * (1 - ss(1.9, 2.5, g));
  if (kind === 'cheer') cheer = ss(0.1, 0.5, g) * (1 - 0.72 * ss(1.7, 2.6, g));
  const headTilt = spring(s, 'headTilt', s.side * 0.015 * present + wave * -0.06 + step * 0.025 * amt, 30, 8, dt) + Math.sin(t * 0.63) * 0.022;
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
    const lift = idle + near * 0.9 + wav * 1.1 + cheer * 1.1 + up * 0.25;
    const a = 'arm' + side;
    const f = 'fore' + side;
    const hnd = 'hand' + side;
    b[a][2] = sgn * spring(s, a + 'z', lift, 70, 11, dt);
    b[a][0] = spring(s, a + 'x', swing - near * 0.6 - wav * 0.8 - cheer * 0.5, 70, 11, dt); // forward too, or her hair hides the arm
    b[a][1] = -sgn * spring(s, a + 'y', wav * 0.6 + cheer * 0.25, 70, 11, dt); // a raised arm comes round in front of her hair
    b[f][2] = sgn * spring(s, f + 'z', near * 0.5 + wav * (0.42 + Math.sin(g * 10.5) * 0.24) + cheer * 0.7, 90, 12, dt);
    b[f][0] = spring(s, f + 'x', -0.16 * amt - near * 0.15, 70, 11, dt);
    // 0 hanging by her side, 1 raised: draw() turns the wrist from the one to the other, and her fingers open
    const up1 = ss(0.14, 0.62, Math.abs(b[a][2]));
    b[hnd][3] = up1;
    b['fing' + side][3] = 0.24 - 0.16 * up1 + Math.sin(t * 0.9 + sgn) * 0.03;
    b[hnd][2] = sgn * spring(s, hnd + 'z', near * 0.2 + wav * Math.sin(g * 10.5 + 0.7) * 0.35 + cheer * 0.2, 90, 10, dt);
  }

  // ----- her face: a bigger smile and a small lift of the brows when she waves, cheers or hops -----
  pose.smile = 1 + 0.55 * Math.max(wave, cheer) + 0.2 * present;
  pose.brow = 1 + spring(s, 'brow', 0.9 * Math.max(wave, cheer) + 0.7 * ss(0, 0.3, g) * (1 - ss(0.7, 1.4, g)) * (kind === 'present' ? 1 : 0), 60, 13, dt);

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
attribute vec4 _fx; // x how freely the hair may drift, y how open to the light, z which material, w shine
attribute vec4 _nrm;
attribute vec4 _col;
uniform float uTime;
varying vec2 vUv;
varying vec3 vRest;
varying vec3 vRestN;
varying vec3 vCol;
varying vec4 vFx;
varying vec3 vN;
varying vec3 vT;
void main() {
  vUv = uv;
  vRest = position;
  vCol = _col.rgb;
  vFx = _fx;
  vec3 transformed = position;
  // a slow drift that travels down the lengths of her hair, the two sides out of step (the bones do the swinging)
  float w = _fx.x;
  float side = position.x < 0.0 ? -1.0 : 1.0;
  float ph = position.y * 9.0 + position.x * 4.0;
  transformed.x += w * (sin(uTime * 1.25 + ph) * 0.004 + side * sin(uTime * 0.8 + position.y * 5.0) * 0.003);
  transformed.z += w * cos(uTime * 1.05 + ph * 1.3) * 0.003;
  vec3 objectNormal = normalize(_nrm.xyz * 2.0 - 1.0);
  vRestN = objectNormal;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  vN = normalMatrix * objectNormal;
  vec3 run = _col.rgb * 2.0 - 1.0; // hair keeps the direction of its strands where other parts keep their colour
  #ifdef USE_SKINNING
  run = (skinMatrix * vec4(run, 0.0)).xyz;
  #endif
  vT = normalMatrix * run;
  #include <skinning_vertex>
  #include <project_vertex>
}`;

const FRAG = /* glsl */ `
uniform sampler2D map;
uniform sampler2D eyes;
uniform vec2 eyeC[2];
uniform vec2 eyeH[2];
uniform vec3 eyeIris[2];
uniform vec2 uGaze; // how far the eyes are turned: x to her left as the visitor sees it (+ is right), y up
uniform float uBlink;
uniform vec2 uMood; // x how much she smiles, y how far her brows are lifted (1 = her everyday face)
varying vec2 vUv;
varying vec3 vRest;
varying vec3 vRestN;
varying vec3 vCol;
varying vec4 vFx;
varying vec3 vN;
varying vec3 vT;
const float BALL = 2.5; // the eyeball's radius, in iris radii
const vec3 KEY = vec3(-0.36, 0.55, 0.753); // the big soft light, up and to the left, as in the drawing
vec4 tile(float col, float row, vec2 q) {
  q = clamp(q, 0.004, 0.996);
  return texture2D(eyes, vec2((col + q.x) / 4.0, (row + q.y) / 2.0));
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// Never pow() of something that can be below zero: phone graphics chips answer with rubbish (a grey patch on her face,
// 26 Dec 2026), while a computer hides the mistake.
float sq(float a) { return a * a; }
void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  float mat = floor(vFx.z * 3.0 + 0.5);
  float key = pow(clamp(dot(n, KEY) * 0.5 + 0.5, 0.0, 1.0), 1.5);
  float open = smoothstep(0.02, 0.85, vFx.y);
  vec3 col;
  vec3 light;
  float rim = 1.0 - max(n.z, 0.0);
  if (mat < 0.5) { // face and ears: the drawing already has its own soft shading, so the light only adds roundness
    // her smile and brows: the drawing is read a little to the side of where it lies, so the lines themselves move
    vec2 at = vec2(vUv.x * 1480.0 - 441.0, 2034.0 - vUv.y * 1448.0) / 2066.0, by = vec2(0.0); // where on the drawing this point is
    vec2 m2 = vec2(at.x / 0.062, (at.y - 0.650) / 0.022);
    float mouth = exp(-min(sq(dot(m2, m2)), 40.0)) * uMood.x;
    by += mouth * vec2(-0.17 * at.x, 0.0012 - 3.2 * at.x * at.x);
    float brow = exp(-min(sq(sq((abs(at.x) - 0.088) / 0.062)) * sq((abs(at.x) - 0.088) / 0.062), 40.0)) * smoothstep(0.772, 0.784, at.y) * (1.0 - smoothstep(0.815, 0.832, at.y));
    by.y -= brow * 0.0045 * uMood.y;
    col = mix(vCol, texture2D(map, vUv + by * vec2(2066.0 / 1480.0, -2066.0 / 1448.0)).rgb, vFx.w);
    if (vRestN.z > 0.15) {
      vec3 fwd = vec3(sin(uGaze.x) * cos(uGaze.y), sin(uGaze.y), cos(uGaze.x) * cos(uGaze.y));
      vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), fwd));
      vec3 upv = cross(fwd, right);
      for (int i = 0; i < 2; i++) {
        vec2 q = (vUv - eyeC[i]) / (2.0 * eyeH[i]) + 0.5;
        if (q.x <= 0.0 || q.x >= 1.0 || q.y <= 0.0 || q.y >= 1.0) continue;
        float row = float(i);
        vec4 plate = tile(0.0, row, q);
        vec4 more = tile(2.0, row, q);
        float lidAt = more.g + 1.5 * uBlink * sq(q.x - eyeIris[i].x); // closed, her lashes make a soft smile-shaped curve
        // the point of the eyeball this pixel shows (the ball sits behind the face, centred on the painted iris)
        vec2 d = (q - eyeIris[i].xy) / (eyeIris[i].z * BALL);
        d.y = -d.y;
        float r2 = dot(d, d);
        vec3 b = vec3(d, sqrt(max(0.0, 1.0 - r2)));
        vec3 eye = plate.rgb;
        // the same point on the turned ball: where on the iris it falls, if it falls on it
        vec3 m = vec3(dot(b, right), dot(b, upv), dot(b, fwd));
        vec2 qi = eyeIris[i].xy + vec2(m.x, -m.y) * BALL * eyeIris[i].z;
        if (r2 < 1.0 && m.z > 0.0 && qi.x > 0.0 && qi.x < 1.0 && qi.y > 0.0 && qi.y < 1.0) {
          vec4 iris = tile(1.0, row, qi);
          eye = mix(eye, iris.rgb, iris.a);
        }
        vec2 roll = vec2(fwd.x, -fwd.y) * BALL * eyeIris[i].z * 0.7; // catch-lights follow the iris most of the way, so they stay on it
        eye = mix(eye, vec3(1.0), tile(2.0, row, q - roll).r * 0.97);
        col = mix(col, eye, plate.a);
        // a blink: the lid comes down with the lashes along its edge
        float edge = uBlink * 0.9;
        float shut = (1.0 - smoothstep(edge - 0.03, edge + 0.03, lidAt)) * step(0.001, uBlink);
        shut = max(shut, smoothstep(0.85, 1.0, uBlink));
        vec4 skin = tile(3.0, row, q);
        vec3 lid = skin.rgb * (1.0 - 0.10 * (1.0 - smoothstep(0.0, 0.35, abs(lidAt - edge + 0.12))));
        float lash = (1.0 - smoothstep(0.02, 0.10, abs(lidAt - edge))) * smoothstep(0.05, 0.3, uBlink);
        col = mix(col, mix(lid, vec3(0.05, 0.04, 0.04), lash), max(shut, lash) * mix(more.b, skin.a, smoothstep(0.55, 0.9, uBlink)));
      }
    }
    light = mix(vec3(1.0), vec3(0.66, 0.60, 0.58) + vec3(0.42, 0.485, 0.51) * key, 0.26);
    light *= mix(vec3(0.80, 0.68, 0.62), vec3(1.0), smoothstep(0.02, 0.62, vFx.y));
  } else if (mat < 1.5) { // hair: dark brown locks, fine strands, and a soft shine that slides along them as she turns
    float s = texture2D(map, vUv).g;
    vec3 along = normalize(vT + n * (s - 0.5) * 0.5);
    float across = dot(along, normalize(KEY + vec3(0.0, 0.0, 1.0)));
    float gleam = sqrt(max(0.0, 1.0 - across * across));
    float faceLight = smoothstep(-0.15, 0.75, dot(n, KEY));
    if (!gl_FrontFacing) open *= 0.25; // the inside of her hair, seen past her neck, stays dark
    col = vec3(0.142, 0.106, 0.096) * (0.70 + 0.60 * s) * (0.55 + 0.9 * vFx.w);
    light = (vec3(0.62) + vec3(0.62) * key) * mix(vec3(0.30), vec3(1.0), open);
    col += vec3(0.205, 0.180, 0.168) * (pow(gleam, 46.0) * 0.95 + pow(gleam, 10.0) * 0.22) * faceLight * faceLight * open * (0.45 + 1.1 * s) * mix(0.42, 1.0, smoothstep(0.55, 0.78, vRest.y));
  } else {
    col = mat < 2.5 ? texture2D(map, vUv).rgb : vCol;
    // skin glows a little warm in its shade; cloth goes deeper in its own colour
    float skin = smoothstep(0.03, 0.09, col.r - col.g) * smoothstep(0.02, 0.09, col.g - col.b) * smoothstep(0.45, 0.65, col.r);
    vec3 lo = mix(vec3(0.50, 0.52, 0.56), vec3(0.66, 0.56, 0.52), skin);
    light = lo + (1.06 - lo) * key * 1.17;
    light *= mix(mix(vec3(0.40, 0.42, 0.46), vec3(0.66, 0.50, 0.44), skin), vec3(1.0), open);
    float shine = pow(max(dot(n, normalize(KEY + vec3(0.0, 0.0, 1.0))), 0.0), 26.0);
    float warm = vFx.w * (0.5 + 0.5 * sin(n.y * 9.0 + n.x * 5.0));
    col += vCol * warm * 0.22 * step(0.6, vFx.w);
    light += vFx.w * shine * 1.1;
  }
  col *= light;
  // a soft light along her edges, as a studio render has: it lifts her off the background and rounds her shapes
  col += vec3(1.0, 0.95, 0.88) * rim * rim * rim * (mat > 0.5 && mat < 1.5 ? 0.06 : 0.13) * (0.4 + 0.6 * open);
  gl_FragColor = vec4(min(col, 1.0), 1.0);
}`;

// The model file is stored in an order that zips to less than half (pack8.py, tighten): each number as its step
// from the point before, first bytes together and then second bytes. This puts it back, in place.
export function loosen(buf) {
  const head = new DataView(buf);
  const jl = head.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl)));
  for (const [off, len, size, wide] of (json.extras && json.extras.tight) || []) {
    const at = 20 + jl + 8 + off;
    const n = len / size;
    const rows = n / wide;
    const from = new Uint8Array(buf, at, len).slice();
    const to = size === 2 ? new Uint16Array(buf, at, n) : new Uint8Array(buf, at, n);
    for (let c = 0; c < wide; c++) {
      let v = 0;
      for (let i = 0, k = c * rows; i < rows; i++, k++) {
        const z = size === 2 ? from[k] | (from[n + k] << 8) : from[k];
        v += size === 2 ? (z >>> 1) ^ -(z & 1) : z;
        to[i * wide + c] = v;
      }
    }
  }
  return buf;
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
  const [gltf, atlas] = await Promise.all([
    (opts.glb || fetch(`${base}/${MODEL}`).then((r) => r.arrayBuffer())).then((buf) => loader.parseAsync(loosen(buf), `${base}/`)),
    new TextureLoader().loadAsync(`${base}/eyes8.webp`),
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
    eyeC: { value: EYES.map((e) => new Vector2(...e.c)) },
    eyeH: { value: EYES.map((e) => new Vector2(...e.h)) },
    eyeIris: { value: EYES.map((e) => new Vector3(...e.iris)) },
    uTime: { value: 0 },
    uGaze: { value: new Vector2() },
    uBlink: { value: 0 },
    uMood: { value: new Vector2(1, 1) },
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
    o.frustumCulled = false; // her bones move her, so the stored bounds are not the whole truth
  });
  const bones = {};
  for (const n of BONES) bones[n] = model.getObjectByName(n);
  model.scale.setScalar(SCALE);
  model.position.set(0, 0, -0.02 * SCALE); // her soles are at y = 0 of the pivot
  const pivot = new Group(); // turns, hops and squashes about her feet
  pivot.position.y = HOME_Y;
  pivot.add(model);
  scene.add(pivot);

  const s = newMotion();
  const twist = new Quaternion();
  const back = new Quaternion();
  const chain = [];
  const toVisitor = new Vector3();
  const side = new Vector3();
  // each hand's own directions as she hangs them: along the arm, out of the palm, and across the knuckles
  const hands = ['L', 'R'].map((c) => {
    const s = c === 'L' ? -1 : 1;
    const along = bones['hand' + c].position.clone().normalize();
    const palm = new Vector3(-s, 0, 0).addScaledVector(along, along.x * s).normalize();
    return { s, along, palm, across: new Vector3().crossVectors(along, palm), arm: 'arm' + c, fore: 'fore' + c, hand: 'hand' + c, fing: 'fing' + c };
  });
  let lastAir = -1;
  let raf = 0;
  let last = 0;
  let running = false;
  let w = 0;
  let h = 0;

  function fit() {
    const cw = canvas.clientWidth; // as laid out: the page may scale her up a little when the address bar slides away
    const ch = canvas.clientHeight;
    if (!cw || (cw === w && ch === h)) return;
    w = cw;
    h = ch;
    renderer.setPixelRatio(opts.ratio || Math.min(window.devicePixelRatio || 1, 2, Math.max(1, 1280 / w))); // on phones she is drawn large, so the sharpness is capped to keep her smooth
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
    }
    for (const h of hands) {
      const r = (p.bones && p.bones[h.hand]) || [0, 0, 0, 0];
      const f = (p.bones && p.bones[h.fing]) || [0, 0, 0, 0.5];
      // the turn that would show the visitor her palm, wherever her arm has got to: the way to the visitor, seen from
      // her forearm, measured round the arm
      toVisitor.set(0, 0, 1);
      for (const n of [h.fore, h.arm, 'chest', 'hips']) chain.push(bones[n].quaternion);
      while (chain.length) toVisitor.applyQuaternion(back.copy(chain.pop()).invert());
      const face = Math.atan2(side.crossVectors(h.along, h.palm).dot(toVisitor), h.palm.dot(toVisitor));
      const open = -h.s * clamp(-h.s * face, 0.8, 2.3);
      const hang = h.s * 0.95; // by her side: the back of the hand half turned to the visitor, thumb to the front
      bones[h.hand].quaternion.multiply(twist.setFromAxisAngle(h.along, hang + (open - hang) * (r[3] || 0)));
      bones[h.fing].quaternion.setFromAxisAngle(h.across, f[3] || 0);
    }
    if (p.air !== lastAir && canvas.parentElement) canvas.parentElement.style.setProperty('--air', (lastAir = p.air || 0).toFixed(3));
    uniforms.uTime.value = p.t;
    uniforms.uGaze.value.set(p.gx * GAZE_YAW, -p.gy * GAZE_PITCH);
    uniforms.uBlink.value = p.blink;
    uniforms.uMood.value.set(p.smile ?? 1, p.brow ?? 1);
    renderer.render(scene, camera);
  }
  const REST = { y: HOME_Y, rx: 0, ry: 0, rz: 0, squash: 1, t: 0, gx: 0, gy: 0, blink: 0, bones: { armL: [0, 0, -0.05], armR: [0, 0, 0.05], handL: [0, 0, 0, 0], handR: [0, 0, 0, 0] } };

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
  // a phone short of memory can take the 3D away: the page then shows the still picture until it is given back
  const onLost = (e) => {
    e.preventDefault();
    stop();
    if (opts.onLost) opts.onLost(true);
  };
  const onBack = () => {
    start();
    if (opts.onLost) opts.onLost(false);
  };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onBack);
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
    // where a bone is on the canvas (-1..1 each way), for the checks
    at(name) {
      const v = bones[name].getWorldPosition(new Vector3()).project(camera);
      return [v.x, v.y];
    },
    // one frame of a given pose, for the checks
    pose(p) {
      fit();
      draw({ ...REST, ...p, bones: { ...REST.bones, ...(p.bones || {}) } });
    },
    dispose() {
      stop();
      ro.disconnect();
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onBack);
      document.removeEventListener('visibilitychange', onVis);
      atlas.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
