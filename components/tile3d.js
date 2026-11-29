// The pendulum's weight as a real 3D tile, for desktops only (Pendulum loads this file after the page has loaded,
// and only on a wide screen with a mouse; phones keep the CSS tile and never download three.js).
// A glossy, rounded, dark-brown block with the mark on its face and a metal ring on top for the cord. It turns a
// little towards the swing and leans back as it speeds up, which a flat CSS tile can't do.
import {
  ACESFilmicToneMapping,
  CanvasTexture,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  OrthographicCamera,
  PMREMGenerator,
  PlaneGeometry,
  SRGBColorSpace,
  Scene,
  Shape,
  TorusGeometry,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MARK_SVG } from './LogoMark';

const VIEW = 0.8; // half the canvas, in tile widths: room for the ring and for the corners as it turns

// A rounded square, 1 unit wide, corners about a quarter of the side.
function roundedSquare() {
  const s = new Shape();
  const a = 0.5, r = 0.24;
  s.moveTo(-a + r, -a);
  s.lineTo(a - r, -a);
  s.quadraticCurveTo(a, -a, a, -a + r);
  s.lineTo(a, a - r);
  s.quadraticCurveTo(a, a, a - r, a);
  s.lineTo(-a + r, a);
  s.quadraticCurveTo(-a, a, -a, a - r);
  s.lineTo(-a, -a + r);
  s.quadraticCurveTo(-a, -a, -a + r, -a);
  return s;
}

// The logo's mark on the face (the i with its hanging dot-tile), drawn from the same SVG as the flat weight.
async function faceTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(MARK_SVG())}`;
  await img.decode();
  // The mark's box is 93 x 122: draw it 76% of the face tall, centred.
  const h = 512 * 0.76, w = (h * 93) / 122;
  g.drawImage(img, (512 - w) / 2, (512 - h) / 2 + 6, w, h);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export async function mountTile3D(host) {
  const canvas = document.createElement('canvas');
  canvas.className = 'pd-tile3d';
  canvas.setAttribute('aria-hidden', 'true');
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.45; // a bright room greys the brown; keep it dark with a crisp highlight
  pmrem.dispose();

  const camera = new OrthographicCamera(-VIEW, VIEW, VIEW, -VIEW, 0.1, 10);
  camera.position.set(0, 0, 4);

  const depth = 0.16;
  const body = new ExtrudeGeometry(roundedSquare(), {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.07,
    bevelSegments: 8,
    curveSegments: 16,
  });
  body.translate(0, 0, -depth / 2);
  body.scale(0.86, 0.86, 1); // the bevel adds 0.07 a side: keep the whole tile one unit wide
  const shell = new MeshPhysicalMaterial({
    color: 0x2a0c03,
    roughness: 0.34,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
  });
  const tile = new Mesh(body, shell);

  const tex = await faceTexture();
  const faceGeo = new PlaneGeometry(0.86, 0.86);
  const faceMat = new MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false });
  const face = new Mesh(faceGeo, faceMat);
  face.position.z = depth / 2 + 0.071;

  const ringGeo = new TorusGeometry(0.075, 0.019, 14, 40);
  const ringMat = new MeshStandardMaterial({ color: 0x8a4a2e, metalness: 1, roughness: 0.32 });
  const ring = new Mesh(ringGeo, ringMat);
  ring.position.y = 0.58;

  const key = new DirectionalLight(0xffe2cc, 1.4);
  key.position.set(-1.5, 2, 3);
  scene.add(key);

  const group = new Group();
  group.add(tile, face, ring);
  scene.add(group);

  // Compile the shaders off the main thread where the browser can (KHR_parallel_shader_compile), so the first
  // frame doesn't freeze the page.
  try {
    await renderer.compileAsync(scene, camera);
  } catch {}

  host.appendChild(canvas);
  let size = 0;
  let alive = true;
  const onLost = (e) => {
    e.preventDefault();
    alive = false;
    host.classList.remove('pd-3d');
  };
  canvas.addEventListener('webglcontextlost', onLost);

  return {
    canvas,
    // px: the canvas's width on screen; angle: the tile's tilt (radians); vel: how fast it's swinging.
    render(px, angle, vel) {
      if (!alive) return;
      const s = Math.round(px);
      if (s !== size) {
        size = s;
        renderer.setSize(s, s, false);
      }
      const v = Math.max(-4, Math.min(4, vel)); // a hard fling shouldn't spin it round
      group.rotation.set(0.1 + 0.03 * v, -0.45 * angle + 0.08 * v, angle);
      renderer.render(scene, camera);
      if (!host.classList.contains('pd-3d')) host.classList.add('pd-3d');
    },
    dispose() {
      alive = false;
      host.classList.remove('pd-3d');
      canvas.removeEventListener('webglcontextlost', onLost);
      [body, faceGeo, ringGeo].forEach((g) => g.dispose());
      [shell, faceMat, ringMat].forEach((m) => m.dispose());
      tex.dispose();
      env.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
