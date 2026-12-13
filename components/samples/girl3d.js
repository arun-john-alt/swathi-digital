// The 3D character on /samples/swathi-3d/. Loaded only by that page, after first paint (Swathi3D.jsx imports this
// file with import()), so no other page pays for three.js.
// The model has no skeleton, so she moves as one body: she turns to look at the scene beside her, hops when the
// stop changes, waddles while the page is scrolling and breathes when it is still. She is drawn unlit: her
// texture is a finished painting with the shading already in it (scripts/3d/bake.py), and lighting it again made
// the skin dull. Her turn is kept within about a third of a circle, because the painting is only on her front.
import { Box3, Group, MeshBasicMaterial, PerspectiveCamera, Scene, SRGBColorSpace, Vector3, WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const MAX_TURN = 0.6;
const HOME_Y = -0.75;

// One frame of her motion, kept apart from three.js so it can be checked with plain numbers.
// Scrolling arrives in lumps (a mouse wheel moves the page about 100 px at a time, a phone sends uneven touch
// moves), so nothing here follows the scroll position directly: the lumps feed a smoothed speed, and her steps
// and sway run from that speed. Driving her steps straight from the scroll made her jump between poses.
export function newMotion() {
  return { want: 0, turn: 0, turnV: 0, hop: 1, hopAgain: false, moved: 0, vel: 0, walk: 0, walkAmt: 0, lean: 0, lookX: 0, lookY: 0, lx: 0, ly: 0, t: 0 };
}
const ease = (rate, dt) => 1 - Math.exp(-rate * dt); // the same glide at 30, 60 or 120 frames a second

export function stepMotion(s, dt) {
  s.t += dt;
  // a soft spring to the wanted turn, in small steps so a slow frame cannot make it lurch
  const parts = Math.max(1, Math.ceil(dt / 0.008));
  const h = dt / parts;
  for (let i = 0; i < parts; i++) {
    s.turnV += ((s.want - s.turn) * 42 - s.turnV * 10.5) * h;
    s.turn += s.turnV * h;
  }
  // scroll speed in screens a second, smoothed
  const raw = Math.max(-6, Math.min(6, s.moved / dt));
  s.moved = 0;
  s.vel += (raw - s.vel) * ease(7, dt);
  const speed = Math.abs(s.vel);
  s.walk += 7.5 * Math.tanh(s.vel * 1.6) * dt; // her pace tops out, however fast the page is flung
  const amt = Math.min(1, speed * 1.4);
  s.walkAmt += (amt - s.walkAmt) * ease(amt > s.walkAmt ? 6 : 2.6, dt);
  s.lean += (Math.tanh(s.vel * 0.8) - s.lean) * ease(5, dt);
  s.lx += (s.lookX - s.lx) * ease(5, dt);
  s.ly += (s.lookY - s.ly) * ease(5, dt);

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
  return {
    y: HOME_Y + hopY + sway * sway * 0.03 * s.walkAmt,
    ry: s.turn + s.lx * 0.12,
    rx: s.ly * 0.05 + s.lean * 0.035,
    rz: sway * 0.06 * s.walkAmt,
    squash,
  };
}

export async function mountGirl(canvas, url) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = SRGBColorSpace;
  const scene = new Scene();
  // same camera as the still picture shown before she loads (scripts/3d/view3.html), so the swap is not a jump
  const camera = new PerspectiveCamera(24, 1, 0.1, 50);
  camera.position.set(0, 0.1, 4.6);
  camera.lookAt(0, 0.02, 0);

  const gltf = await new GLTFLoader().loadAsync(url);
  const model = gltf.scene;
  const box = new Box3().setFromObject(model);
  const size = box.getSize(new Vector3());
  const mid = box.getCenter(new Vector3());
  const k = 1.5 / size.y;
  model.scale.setScalar(k);
  model.position.set(-mid.x * k, -box.min.y * k, -mid.z * k); // feet on y = 0 of the pivot
  model.traverse((o) => {
    if (!o.isMesh) return;
    const map = o.material.map;
    if (map) map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    o.material = new MeshBasicMaterial({ map });
  });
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.max(0.001, Math.min(0.05, (now - last) / 1000 || 0.016));
    last = now;
    const p = stepMotion(s, dt);
    pivot.position.y = p.y;
    pivot.rotation.set(p.rx, p.ry, p.rz);
    const wide = 1 / Math.sqrt(p.squash);
    pivot.scale.set(wide, p.squash, wide);
    renderer.render(scene, camera);
  }

  function start() {
    if (running) return;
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
  renderer.render(scene, camera);
  start();

  return {
    // which way she looks: -1 left, 0 ahead, 1 right (as the visitor sees it)
    face(dir, hop = true) {
      s.want = Math.max(-MAX_TURN, Math.min(MAX_TURN, dir * 0.45));
      if (hop) this.hop();
    },
    // called with the scroll distance moved since the last call, in screen heights
    walk(delta) {
      s.moved += delta;
    },
    look(x, y) {
      s.lookX = x;
      s.lookY = y;
    },
    // a hop asked for while she is in the air waits until she lands, so she never snaps back to the floor
    hop() {
      if (s.hop >= 1) s.hop = 0;
      else if (s.hop > 0.5) s.hopAgain = true;
    },
    dispose() {
      stop();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      renderer.dispose();
    },
  };
}
