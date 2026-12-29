// Real-time 3D objects between the name and the portrait. Two chrome stars, plus black glass nods to the work: a keycap, a ring, a sphere.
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
  // four-point star with pinched sides, a puffed middle and a ridge down each arm
  const makeStar = (pinch, depth, ridged, lean) => {
    const around = 192, rings = 40, pos = [], index = [];
    for (const side of [1, -1]) {
      const base = pos.length / 3;
      for (let i = 0; i <= rings; i++) {
        const k = i / rings;
        for (let j = 0; j < around; j++) {
          const a = (j / around) * Math.PI * 2, c = Math.cos(a), n = Math.sin(a);
          const ridge = 1 + ridged * Math.pow(Math.abs(Math.cos(2 * a)), 12);
          const y = k * Math.sign(n) * Math.abs(n) ** pinch * 1.3;
          pos.push(k * Math.sign(c) * Math.abs(c) ** pinch * 1.3 + y * lean, y,
            side * depth * Math.pow(Math.max(0, 1 - k ** 1.5), 0.85) * ridge);
        }
      }
      for (let i = 0; i < rings; i++) for (let j = 0; j < around; j++) {
        const p = base + i * around + j, q = base + i * around + ((j + 1) % around);
        const tri = [p, p + around, q + around, p, q + around, q];
        index.push(...(side > 0 ? tri : tri.reverse()));
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  };
  const star = makeStar(3, 0.26, 0.45, 0), spark = makeStar(4, 0.3, 0, 0.36);
  // chrome needs contrast to read, so it reflects its own studio: dark floor and walls with bright softboxes
  const studio = document.createElement("canvas");
  studio.width = 1024; studio.height = 512;
  const pen = studio.getContext("2d"), sky = pen.createLinearGradient(0, 0, 0, 512);
  [[0, "#fff"], [0.28, "#8d939c"], [0.46, "#15161a"], [0.54, "#f4f4f4"], [0.66, "#5b5f66"], [0.82, "#0c0c0e"], [1, "#8a857c"]]
    .forEach(([at, c]) => sky.addColorStop(at, c));
  pen.fillStyle = sky; pen.fillRect(0, 0, 1024, 512);
  pen.filter = "blur(10px)";
  for (const [x, y, w, h, c] of [[80, 90, 90, 280, "#fff"], [330, 60, 40, 380, "#050506"], [620, 120, 150, 220, "#fff"], [860, 40, 50, 400, "#0a0a0c"]]) {
    pen.fillStyle = c; pen.fillRect(x, y, w, h);
  }
  const room = new THREE.CanvasTexture(studio);
  room.mapping = THREE.EquirectangularReflectionMapping;
  room.colorSpace = THREE.SRGBColorSpace;
  const chrome = new THREE.MeshPhysicalMaterial({ color: 0xe6eaf0, metalness: 1, roughness: 0.07, envMap: room, envMapIntensity: 1.25 });
  // [geometry, material, desktop [x, y], phone [x, y], size], x and y as fractions of the half view
  const items = [
    [star, chrome, [-0.75, 0.0], [-0.7, 0.2], 0.9],
    [new THREE.TorusGeometry(0.75, 0.27, 48, 120), glass(), [0.74, 0.42], [0.68, 0.64], 0.75],
    [new RoundedBoxGeometry(1.1, 0.8, 1.1, 6, 0.18), glass(), [-0.66, -0.55], [0.72, -0.1], 0.65],
    [new THREE.SphereGeometry(0.55, 64, 48), glass(), [-0.6, 0.55], [-0.72, 0.68], 0.55],
    [spark, chrome, [0.76, -0.12], [0.12, 0.74], 0.75],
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
      const [x, y] = phone ? tall : wide, depth = 0.5 + (i % 4) * 0.25;
      mesh.position.set(x * halfW - px * depth, y * halfH + py * depth + Math.sin(t * 0.8 + i * 2) * 0.14 + (still ? 0 : scrollY / innerHeight * depth * 1.5), 0);
      mesh.scale.setScalar(size * (phone ? 0.55 : Math.min(1, halfW / 3.6)));
      if (mesh.geometry === star || mesh.geometry === spark) { // stars sway so they never turn edge-on
        mesh.rotation.set(Math.sin(t * 0.5) * 0.25 + py * 0.5, Math.sin(t * 0.7) * 0.55 + px, Math.sin(t * 0.3) * 0.15);
        continue;
      }
      mesh.rotation.x = 0.5 + i + t * 0.18;
      mesh.rotation.y = i * 1.7 + t * 0.3 + px;
    }
    renderer.render(scene, camera);
  };
  const run = (on) => renderer.setAnimationLoop(on && !still ? draw : null);
  new ResizeObserver(() => { resize(); draw(performance.now()); }).observe(layers);
  new IntersectionObserver(([e]) => run(e.isIntersecting)).observe(layers);
}
