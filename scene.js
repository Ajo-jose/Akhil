// Real-time 3D objects between the name and the portrait. Black glass nods to the work: a gem, a keycap, a ring, a sphere.
import * as THREE from "./vendor/three.module.min.js";
import { RoomEnvironment } from "./vendor/RoomEnvironment.js";
import { RoundedBoxGeometry } from "./vendor/RoundedBoxGeometry.js";

const layers = document.querySelector(".layers"), cut = layers.querySelector(".cut").closest("picture");
let renderer;
try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }); } catch { /* no WebGL: the hero works without it */ }
if (renderer) {
  const canvas = renderer.domElement;
  canvas.id = "gl";
  canvas.setAttribute("aria-hidden", "true");
  layers.insertBefore(canvas, cut);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.z = 10;
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.position.set(-3, 4, 5);
  scene.add(sun);

  // black glass: dark, slightly see-through, with sharp reflections
  const glass = (o) => new THREE.MeshPhysicalMaterial({ color: 0x07080a, metalness: 0.35, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02,
    ior: 1.7, envMapIntensity: 2.4, transparent: true, opacity: 0.85, ...o });
  const gem = new THREE.LatheGeometry([[0, -1], [0.72, -0.2], [0.72, 0.35], [0.4, 0.75], [0, 0.75]].map(([x, y]) => new THREE.Vector2(x, y)), 8);
  // [geometry, material, desktop [x, y], phone [x, y], size], x and y as fractions of the half view
  const items = [
    [gem, glass({ flatShading: true, envMapIntensity: 1.3 }), [-0.73, 0.02], [-0.7, 0.2], 0.8],
    [new THREE.TorusGeometry(0.75, 0.27, 48, 120), glass(), [0.74, 0.42], [0.68, 0.64], 0.75],
    [new RoundedBoxGeometry(1.1, 0.8, 1.1, 6, 0.18), glass(), [0.7, -0.3], [0.72, -0.1], 0.65],
    [new THREE.SphereGeometry(0.55, 64, 48), glass(), [-0.6, 0.55], [-0.72, 0.68], 0.55],
  ].map(([geo, m, wide, tall, size], i) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.rotation.set(0.5 + i, i * 1.7, 0.3 * i);
    scene.add(mesh);
    return { mesh, wide, tall, size, i };
  });

  let halfW = 1, halfH = 1, phone = false;
  const resize = () => {
    const w = layers.clientWidth, h = layers.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    halfH = Math.tan(THREE.MathUtils.degToRad(15)) * 10;
    halfW = halfH * camera.aspect;
    phone = w <= 700;
  };
  let px = 0, py = 0, tx = 0, ty = 0;
  addEventListener("pointermove", (e) => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; });
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const draw = (ms) => {
    const t = still ? 0 : ms / 1000;
    px += (tx - px) * 0.05; py += (ty - py) * 0.05;
    for (const { mesh, wide, tall, size, i } of items) {
      const [x, y] = phone ? tall : wide, depth = 0.5 + i * 0.25;
      mesh.position.set(x * halfW - px * depth, y * halfH + py * depth + Math.sin(t * 0.8 + i * 2) * 0.14 + (still ? 0 : scrollY / innerHeight * depth * 1.5), 0);
      mesh.scale.setScalar(size * (phone ? 0.55 : Math.min(1, halfW / 3.6)));
      mesh.rotation.x = 0.5 + i + t * 0.18;
      mesh.rotation.y = i * 1.7 + t * 0.3 + px;
    }
    renderer.render(scene, camera);
  };
  const run = (on) => renderer.setAnimationLoop(on && !still ? draw : null);
  new ResizeObserver(() => { resize(); draw(performance.now()); }).observe(layers);
  new IntersectionObserver(([e]) => run(e.isIntersecting)).observe(layers);
}
