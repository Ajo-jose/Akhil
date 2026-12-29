// Real-time chrome and black-glass stars between the name and the portrait.
import * as THREE from "./vendor/three.module.min.js";

// A star inflated like a balloon: solve "Laplacian u = -1" over its outline and take sqrt(u) as the thickness.
// That gives round arms that taper with their width and a smooth swelling middle, with no creases.
function makeStar(pinch, lean, puff) {
  const around = 240, rings = 48, n = 1 + rings * around;
  const x = new Float64Array(n), y = new Float64Array(n), tris = [];
  const id = (i, j) => (i === 0 ? 0 : 1 + (i - 1) * around + (j % around));
  // outline points spaced evenly along the edge, so no part of the mesh gets crushed together
  const dense = [], run = [0];
  for (let j = 0; j <= 20000; j++) {
    const a = (j / 20000) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    dense.push([Math.sign(c) * Math.abs(c) ** pinch, Math.sign(s) * Math.abs(s) ** pinch]);
    if (j) run.push(run[j - 1] + Math.hypot(dense[j][0] - dense[j - 1][0], dense[j][1] - dense[j - 1][1]));
  }
  const edge = [];
  for (let j = 0, m = 0; j < around; j++) {
    while (run[m] < (j / around) * run[20000]) m++;
    edge.push(dense[m]);
  }
  for (let i = 1; i <= rings; i++) {
    const k = Math.sin((i / rings) * Math.PI / 2); // closer rings near the rim, where the surface curves fastest
    for (let j = 0; j < around; j++) {
      const v = id(i, j);
      y[v] = k * edge[j][1];
      x[v] = k * edge[j][0] + y[v] * lean;
    }
  }
  for (let j = 0; j < around; j++) tris.push([0, id(1, j), id(1, j + 1)]);
  for (let i = 1; i < rings; i++) for (let j = 0; j < around; j++)
    tris.push([id(i, j), id(i + 1, j), id(i + 1, j + 1)], [id(i, j), id(i + 1, j + 1), id(i, j + 1)]);

  const near = Array.from({ length: n }, () => new Map()), load = new Float64Array(n);
  for (const t of tris) {
    const area = Math.abs((x[t[1]] - x[t[0]]) * (y[t[2]] - y[t[0]]) - (x[t[2]] - x[t[0]]) * (y[t[1]] - y[t[0]])) / 2;
    for (let e = 0; e < 3; e++) {
      const [p, q, r] = [t[e], t[(e + 1) % 3], t[(e + 2) % 3]];
      const cot = ((x[p] - x[r]) * (x[q] - x[r]) + (y[p] - y[r]) * (y[q] - y[r])) / Math.max(2 * area, 1e-12);
      const w = cot / 2; // keep negative weights: clamping them leaves creases
      near[p].set(q, (near[p].get(q) || 0) + w);
      near[q].set(p, (near[q].get(p) || 0) + w);
      load[t[e]] += area / 3;
    }
  }
  // conjugate gradient on the inner vertices; the rim stays at zero
  const inner = 1 + (rings - 1) * around;
  const diag = near.map((m) => { let s = 0; for (const w of m.values()) s += w; return s; });
  const u = new Float64Array(n), r = load.slice(), z = new Float64Array(n), d = new Float64Array(n), q = new Float64Array(n);
  let rz = 0;
  for (let v = 0; v < inner; v++) { d[v] = z[v] = r[v] / diag[v]; rz += r[v] * z[v]; }
  const first = rz;
  for (let it = 0; it < 1500 && rz > first * 1e-12; it++) {
    let dq = 0;
    for (let v = 0; v < inner; v++) {
      let s = diag[v] * d[v];
      for (const [o, w] of near[v]) s -= w * d[o];
      q[v] = s; dq += d[v] * s;
    }
    const alpha = rz / dq;
    let next = 0;
    for (let v = 0; v < inner; v++) { u[v] += alpha * d[v]; r[v] -= alpha * q[v]; z[v] = r[v] / diag[v]; next += r[v] * z[v]; }
    for (let v = 0; v < inner; v++) d[v] = z[v] + (next / rz) * d[v];
    rz = next;
  }
  const pos = [], index = [], back = (v) => (v < inner ? n + v : v); // front and back share the rim
  for (const side of [1, -1]) for (let v = 0; v < (side > 0 ? n : inner); v++) pos.push(x[v], y[v], side * puff * Math.sqrt(Math.max(u[v], 0)));
  for (const [a, b, c] of tris) index.push(a, b, c, back(a), back(c), back(b));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

// the studio the metal reflects: soft gradients and a few softboxes
function studio() {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 512;
  const p = c.getContext("2d"), sky = p.createLinearGradient(0, 0, 0, 512);
  [[0, "#ffffff"], [0.3, "#a9adb3"], [0.5, "#24262a"], [0.62, "#c4c6c9"], [0.8, "#3a3c40"], [1, "#8d8a84"]].forEach(([at, col]) => sky.addColorStop(at, col));
  p.fillStyle = sky; p.fillRect(0, 0, 1024, 512);
  p.filter = "blur(22px)";
  for (const [bx, by, w, h, col] of [[120, 110, 110, 200, "#fff"], [330, 90, 90, 330, "#101114"], [600, 70, 200, 150, "#fff"], [700, 300, 160, 60, "#fff"], [880, 80, 80, 350, "#141518"]]) {
    p.fillStyle = col; p.fillRect(bx, by, w, h);
  }
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const layers = document.querySelector(".layers"), cut = layers.querySelector(".cut").closest("picture");
let renderer;
try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }); } catch { /* no WebGL: the hero works without it */ }
if (renderer) {
  const canvas = renderer.domElement;
  canvas.id = "gl";
  canvas.setAttribute("aria-hidden", "true");
  layers.insertBefore(canvas, cut);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.z = 10;
  scene.environment = studio();

  const chrome = new THREE.MeshStandardMaterial({ color: 0xe4e7ec, metalness: 1, roughness: 0.12 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x050506, metalness: 0.2, roughness: 0.04, clearcoat: 1, envMapIntensity: 1.6 });
  const tall4 = makeStar(3.6, 0.3, 1.5), even4 = makeStar(3.2, 0, 1.35);
  // [geometry, material, desktop [x, y], phone [x, y], size, depth], x and y as fractions of the half view
  const items = [
    [tall4, chrome, [-0.66, 0.2], [-0.66, 0.36], 1.05, 0.9],
    [even4, chrome, [0.68, 0.5], [0.66, 0.66], 0.72, 0.5],
    [even4, glass, [0.72, -0.34], [0.74, 0.0], 0.42, 1.3],
    [tall4, glass, [-0.5, 0.74], [-0.56, 0.72], 0.3, 0.3],
  ].map(([geo, m, wide, tall, size, depth], i) => {
    const mesh = new THREE.Mesh(geo, m);
    scene.add(mesh);
    return { mesh, wide, tall, size, depth, i };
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
    for (const { mesh, wide, tall, size, depth, i } of items) {
      const [fx, fy] = phone ? tall : wide;
      mesh.position.set(fx * halfW - px * depth, fy * halfH + py * depth + Math.sin(t * 0.7 + i * 2) * 0.1 + (still ? 0 : scrollY / innerHeight * depth * 1.5), 0);
      mesh.scale.setScalar(size * (phone ? 0.6 : Math.min(1, halfW / 3.6)));
      // a slow sway, so a star never turns edge-on
      mesh.rotation.set(Math.sin(t * 0.5 + i) * 0.3 + py * 0.6, Math.sin(t * 0.6 + i * 2) * 0.5 + px * 0.8, Math.sin(t * 0.3 + i) * 0.12);
    }
    renderer.render(scene, camera);
  };
  const run = (on) => renderer.setAnimationLoop(on && !still ? draw : null);
  new ResizeObserver(() => { resize(); draw(performance.now()); }).observe(layers);
  new IntersectionObserver(([e]) => run(e.isIntersecting)).observe(layers);
}
