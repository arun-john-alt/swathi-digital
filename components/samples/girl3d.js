// The 3D character on /samples/swathi-3d/. Loaded only by that page, after first paint (Swathi3D.jsx imports this
// file with import()), so no other page pays for three.js.
// The model has no skeleton, so she moves as one body: she turns to look at the scene beside her, hops when the
// stop changes, waddles while the page is scrolling and breathes when it is still. She is drawn unlit: her
// texture is a finished painting with the shading already in it (scripts/3d/bake.py), and lighting it again made
// the skin dull. Her turn is kept within about a third of a circle, because the painting is only on her front.
import { Box3, Group, MeshBasicMaterial, PerspectiveCamera, Scene, SRGBColorSpace, Vector3, WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const MAX_TURN = 0.6;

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
  pivot.position.y = -0.75;
  pivot.add(model);
  scene.add(pivot);

  const s = { want: 0, turn: 0, turnV: 0, hop: 1, walk: 0, walkAmt: 0, lookX: 0, lookY: 0, lx: 0, ly: 0, t: 0 };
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
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    s.t += dt;
    // a soft spring to the wanted turn, with a little overshoot so the turn has weight
    s.turnV += ((s.want - s.turn) * 60 - s.turnV * 11) * dt;
    s.turn += s.turnV * dt;
    s.hop = Math.min(1, s.hop + dt / 0.55);
    s.walkAmt += ((0 - s.walkAmt) * 5) * dt; // the waddle fades when scrolling stops
    s.lx += (s.lookX - s.lx) * Math.min(1, dt * 5);
    s.ly += (s.lookY - s.ly) * Math.min(1, dt * 5);

    const hopY = Math.sin(Math.PI * s.hop) * 0.13 * (s.hop < 1 ? 1 : 0);
    const land = s.hop < 1 ? Math.max(0, Math.sin(Math.PI * (s.hop - 0.82) / 0.18)) * (s.hop > 0.82 ? 1 : 0) : 0;
    const breathe = Math.sin(s.t * 1.9) * 0.006;
    const step = Math.sin(s.walk);
    pivot.position.y = -0.75 + hopY + Math.abs(step) * 0.035 * s.walkAmt;
    pivot.rotation.y = s.turn + s.lx * 0.12;
    pivot.rotation.x = s.ly * 0.05;
    pivot.rotation.z = step * 0.07 * s.walkAmt;
    const squash = 1 + breathe - land * 0.05 + hopY * 0.25;
    pivot.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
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
      if (hop) s.hop = 0;
    },
    // called with the scroll distance moved since the last call, in screen heights
    walk(delta) {
      s.walk += delta * 22;
      s.walkAmt = Math.min(1, s.walkAmt + Math.abs(delta) * 30);
    },
    look(x, y) {
      s.lookX = x;
      s.lookY = y;
    },
    hop() {
      s.hop = 0;
    },
    dispose() {
      stop();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      renderer.dispose();
    },
  };
}
