/* Asrorbek Hasanov — page script (ES module)
   1. Menu, current section, language memory
   2. Memristor model (ion drift, Strukov et al. 2008) shared by the 3D view and the I–V inset
   3. Three.js device built and switched by scroll (GSAP ScrollTrigger) */

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 1. Navigation ---------- */
const nav = $('.nav');
const toggle = $('.nav__toggle');
const setOpen = (open) => {
  nav.classList.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', String(open));
};
toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
$$('.nav__links a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
$$('.lang a').forEach((a) => a.addEventListener('click', () => {
  try { localStorage.setItem('lang', a.hreflang); } catch (e) { /* private mode */ }
}));

const links = new Map($$('.nav__links a').map((a) => [a.getAttribute('href').slice(1), a]));
const spy = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) links.forEach((a, id) => a.classList.toggle('is-current', id === e.target.id));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
links.forEach((_, id) => { const el = document.getElementById(id); if (el) spy.observe(el); });

/* ---------- 2. Memristor model ---------- */
const N = 400;
const model = (() => {
  const Ron = 1, Roff = 14, mu = 2.2, pts = [];
  let x = 0.08;
  for (let period = 0; period < 4; period++) {
    for (let i = 0; i < N; i++) {
      const V = Math.sin((i / N) * Math.PI * 2);
      x += mu * V * (x * (1 - x) + 0.004) * ((Math.PI * 2) / N);
      x = clamp(x, 0.02, 0.98);
      if (period === 3) pts.push({ V, I: V / (Roff - (Roff - Ron) * x), x });
    }
  }
  const Imax = Math.max(...pts.map((p) => Math.abs(p.I)));
  const xs = pts.map((p) => p.x);
  const lo = Math.min(...xs), hi = Math.max(...xs);
  pts.forEach((p) => {
    p.px = 120 + p.V * 100;
    p.py = 85 - (p.I / Imax) * 72;
    p.k = (p.x - lo) / (hi - lo || 1); // filament length 0..1
  });
  return pts;
})();
const pathOf = (arr) => arr.map((p, i) => (i ? 'L' : 'M') + p.px.toFixed(1) + ' ' + p.py.toFixed(1)).join('');
$('#ivGhost').setAttribute('d', pathOf(model) + 'Z');

const iv = { box: $('#iv'), path: $('#ivPath'), dot: $('#ivDot'), v: $('#ivV'), state: $('#ivState'), last: -1 };
// s: 0..6 along the six steps. SET is s 4..5 (positive half-cycle), RESET is s 5..6.
const cycleIndex = (s) => Math.round(clamp((s - 4) / 2, 0, 1) * (N - 1));
const renderIV = (s) => {
  iv.box.classList.toggle('is-on', s > 3.85);
  const i = cycleIndex(s);
  if (i === iv.last) return;
  iv.last = i;
  const p = model[i];
  iv.path.setAttribute('d', pathOf(model.slice(0, i + 1)));
  iv.dot.setAttribute('cx', p.px.toFixed(1));
  iv.dot.setAttribute('cy', p.py.toFixed(1));
  iv.v.textContent = (p.V >= 0 ? '+' : '−') + Math.abs(p.V).toFixed(2);
  const on = p.k > 0.5;
  iv.state.textContent = on ? 'LRS' : 'HRS';
  iv.state.classList.toggle('is-on', on);
};

/* ---------- 3. 3D device ---------- */
const hasWebGL = (() => {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
})();

const listMode = () => root.classList.add('no-webgl');

if (!hasWebGL || reduced || !window.gsap || !window.ScrollTrigger) {
  listMode();
} else {
  import('./assets/vendor/three.custom.min.js').then(start3D).catch(listMode);
}

function start3D(THREE) {
  gsap.registerPlugin(ScrollTrigger);

  const canvas = $('#device');
  const view = $('.stage__view');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);

  scene.add(new THREE.HemisphereLight(0xfff1c4, 0x6b4a10, 2.2));
  const key = new THREE.DirectionalLight(0xffe9b0, 2.6);
  key.position.set(5, 9, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffc24a, 1.2);
  rim.position.set(-6, 3, -4);
  scene.add(rim);

  const device = new THREE.Group();
  scene.add(device);

  // Mask-plot hatching for the silicon substrate
  const hatch = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#3a3040';
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(242, 178, 27, 0.32)';
    g.lineWidth = 3;
    for (let i = -128; i < 256; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke(); }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 1);
    return t;
  })();

  const W = 4.4, D = 3.2;
  const inkLines = new THREE.LineBasicMaterial({ color: 0x23180a, transparent: true, opacity: 0.85 });
  const makeLayer = (name, h, y, material) => {
    const geo = new THREE.BoxGeometry(W, h, D);
    const mesh = new THREE.Mesh(geo, material);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), inkLines.clone());
    const g = new THREE.Group();
    g.add(mesh, edges);
    g.position.y = y;
    g.userData = { name, y, h, mesh, edges, baseOpacity: material.opacity ?? 1 };
    device.add(g);
    return g;
  };
  const metal = () => new THREE.MeshStandardMaterial({ color: 0xd9ccb0, metalness: 0.75, roughness: 0.32, transparent: true });
  const layers = {
    sub: makeLayer('sub', 0.9, -0.45, new THREE.MeshStandardMaterial({ map: hatch, roughness: 0.6, metalness: 0.15, transparent: true })),
    be: makeLayer('be', 0.16, 0.08, metal()),
    ox: makeLayer('ox', 0.9, 0.61, new THREE.MeshStandardMaterial({ color: 0xfff1c8, roughness: 0.15, transparent: true, opacity: 0.3, depthWrite: false })),
    te: makeLayer('te', 0.16, 1.14, metal()),
  };

  // Oxygen vacancies: the first SLOTS instances can join the filament
  const COUNT = 84, SLOTS = 12;
  const OX_BOTTOM = 0.16, OX_TOP = 1.06;
  const FIL = new THREE.Vector3(0.7, 0, D / 2 - 0.45);
  const vac = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.085, 14, 10),
    new THREE.MeshStandardMaterial({ roughness: 0.4, transparent: true }),
    COUNT,
  );
  device.add(vac);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const home = [], cur = [];
  for (let i = 0; i < COUNT; i++) {
    let p;
    do {
      p = new THREE.Vector3(-W / 2 + 0.2 + rnd() * (W - 0.4), OX_BOTTOM + 0.08 + rnd() * (OX_TOP - OX_BOTTOM - 0.16), -D / 2 + 0.2 + rnd() * (D - 0.4));
    } while (Math.hypot(p.x - FIL.x, p.z - FIL.z) < 0.35);
    home.push(p);
    cur.push(p.clone());
  }
  const slotPos = (j) => new THREE.Vector3(FIL.x + (j % 2 ? 0.05 : -0.05), OX_BOTTOM + 0.04 + (j / (SLOTS - 1)) * (OX_TOP - OX_BOTTOM - 0.08), FIL.z);
  const INK = new THREE.Color(0x2a1c0a), RED = new THREE.Color(0xc4301a);
  const m4 = new THREE.Matrix4();

  // Faint channel that lights up when the filament conducts
  const glow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, OX_TOP - OX_BOTTOM, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xc4301a, transparent: true, opacity: 0, depthWrite: false }),
  );
  glow.position.set(FIL.x, (OX_TOP + OX_BOTTOM) / 2, FIL.z);
  device.add(glow);

  // HTML labels pinned to the front-right edge of each layer
  const tags = $$('.tag3d').map((el) => ({ el, layer: layers[el.dataset.anchor] }));
  const v3 = new THREE.Vector3();

  const state = { s: 0, k: 0, pointer: 0, presence: { sub: 1, be: 1, ox: 1, te: 1 } };

  const presenceAt = (s) => ({
    sub: 1,
    be: s < 1 ? 1 - smooth(s / 0.3) : smooth((s - 1) / 0.7),
    ox: s < 2 ? 1 - smooth(s / 0.3) : smooth((s - 2) / 0.7),
    te: s < 3 ? 1 - smooth(s / 0.3) : smooth((s - 3) / 0.7),
  });

  let target = new THREE.Vector3(), camDist = 12, wide = true;
  const resize = () => {
    const w = view.clientWidth, h = view.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    wide = w >= 900;
    // Wide screens: device sits right of the text. Narrow: device in the upper half.
    target.set(wide ? -2.0 : 0.1, wide ? 0.3 : -3.4, 0);
    camDist = wide ? 16.5 : clamp(14.5 / camera.aspect, 18, 34);
    camera.updateProjectionMatrix();
  };
  resize();
  addEventListener('resize', resize);
  addEventListener('pointermove', (e) => { state.pointer = (e.clientX / innerWidth - 0.5) * 2; }, { passive: true });

  const frame = (time) => {
    const t = time / 1000;
    const s = state.s;
    const pr = presenceAt(s);

    for (const [name, g] of Object.entries(layers)) {
      const p = pr[name];
      g.position.y = g.userData.y + (1 - p) * 1.8;
      g.userData.mesh.material.opacity = g.userData.baseOpacity * p;
      g.userData.edges.material.opacity = 0.85 * p;
      g.visible = p > 0.01;
    }

    // Filament length follows the model's state variable
    const k = s < 4 ? model[0].k : model[cycleIndex(s)].k;
    const conducting = k > 0.5;
    const vacOpacity = pr.ox;
    vac.material.opacity = vacOpacity;
    vac.visible = vacOpacity > 0.01;
    for (let i = 0; i < COUNT; i++) {
      const inFil = i < SLOTS && i < k * SLOTS;
      const goal = inFil ? slotPos(i) : home[i];
      cur[i].lerp(goal, 0.12);
      const wob = reduced ? 0 : Math.sin(t * 2 + i) * 0.012;
      m4.makeTranslation(cur[i].x, cur[i].y + wob, cur[i].z);
      vac.setMatrixAt(i, m4);
      vac.setColorAt(i, inFil && conducting ? RED : INK);
    }
    vac.instanceMatrix.needsUpdate = true;
    if (vac.instanceColor) vac.instanceColor.needsUpdate = true;
    glow.material.opacity += ((conducting && s >= 4 ? 0.42 : 0) - glow.material.opacity) * 0.1;

    device.rotation.y = -0.55 + clamp(s, 0, 6) * 0.09 + (reduced ? 0 : Math.sin(t * 0.4) * 0.05) + state.pointer * 0.08;
    device.rotation.x = 0;
    camera.position.set(target.x + camDist * 0.5, target.y + camDist * 0.3 + (wide ? 0 : 2.1), camDist * 0.81);
    camera.lookAt(target);

    renderer.render(scene, camera);

    // Labels
    const w = view.clientWidth, h = view.clientHeight;
    for (const { el, layer } of tags) {
      const p = pr[layer.userData.name];
      v3.set(W / 2, layer.position.y, D / 2);
      device.localToWorld(v3);
      v3.project(camera);
      const x = (v3.x * 0.5 + 0.5) * w + 10, y = (-v3.y * 0.5 + 0.5) * h;
      el.style.transform = `translate(${x.toFixed(1)}px, ${(y - 6).toFixed(1)}px)`;
      el.style.opacity = p > 0.7 ? '1' : '0';
    }
  };

  // Render only while the stage is on screen
  let running = false;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !running) { renderer.setAnimationLoop(frame); running = true; }
    else if (!e.isIntersecting && running) { renderer.setAnimationLoop(null); running = false; }
  }).observe($('.stage'));

  // Scroll drives one timeline across the six steps
  gsap.timeline({
    scrollTrigger: { trigger: '.steps', start: 'top 75%', end: 'bottom bottom', scrub: 0.6 },
    defaults: { ease: 'none' },
  }).fromTo(state, { s: 0 }, { s: 6, duration: 6, onUpdate: () => renderIV(state.s) });

  $$('.steps .step').forEach((step) => {
    ScrollTrigger.create({ trigger: step, start: 'top 62%', end: 'bottom 62%', toggleClass: 'is-active' });
  });

  renderIV(0);
}
