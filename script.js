/* Asrorbek Hasanov — page script (ES module)
   1. Menu, current section, language memory, publication filter
   2. Memristor model (ion drift, Strukov et al. 2008) shared by the 3D view and the I–V inset
   3. Three.js device: always on screen, slowly turning, drag to rotate; scroll explains and switches it */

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
const onScroll = () => nav.classList.toggle('is-scrolled', scrollY > 8);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

const links = new Map($$('.nav__links a').map((a) => [a.getAttribute('href').slice(1), a]));
const spy = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) links.forEach((a, id) => a.classList.toggle('is-current', id === e.target.id));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
links.forEach((_, id) => { const el = document.getElementById(id); if (el) spy.observe(el); });

/* Publication filter (the list is complete without script; the buttons only narrow it) */
const filter = $('.pfilter');
if (filter) {
  filter.hidden = false;
  const buttons = $$('.pfilter__b', filter);
  const groups = $$('.pgroup');
  filter.addEventListener('click', (e) => {
    const b = e.target.closest('.pfilter__b');
    if (!b) return;
    const f = b.dataset.filter;
    buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    groups.forEach((g) => { g.hidden = f !== 'all' && g.dataset.cat !== f; });
  });
}

/* ---------- 2. Memristor model ----------
   Bipolar resistive switching as measured with a triangular sweep 0 → +1 → 0 → −1 → 0 V:
   abrupt SET at V_set with a current compliance, LRS ohmic, RESET in several steps through
   intermediate states, and a different HRS level and V_set from cycle to cycle.
   Plotted as |I| on a log scale, the way switching curves are usually shown. */
const N = 400;
const Q = N / 4;
const RON = 1e3, ICC = 1e-4, LOG_MIN = -10, LOG_MAX = -3;
const prng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const sweepV = (i) => (i < Q ? i / Q : i < 2 * Q ? 2 - i / Q : i < 3 * Q ? -(i - 2 * Q) / Q : -1 + (i - 3 * Q) / Q);
const makeCycle = (seed) => {
  const r = prng(seed);
  const vSet = 0.55 + r() * 0.2;
  const vReset = -(0.42 + r() * 0.12);
  const rOff = 10 ** (6 + r() * 1.4); // HRS level differs every cycle
  const steps = [vReset, vReset - 0.1 - r() * 0.06, vReset - 0.24 - r() * 0.08]; // RESET in steps
  const levels = [0.62 + r() * 0.1, 0.3 + r() * 0.1, 0];
  const lr = (k) => 10 ** (Math.log10(RON) * k + Math.log10(rOff) * (1 - k));
  let k = 0, step = 0;
  const pts = [];
  for (let i = 0; i < N; i++) {
    const V = sweepV(i);
    if (i < Q && V >= vSet) k = 1; // SET: abrupt jump to LRS
    if (i >= 2 * Q && i < 3 * Q) while (step < 3 && V <= steps[step]) k = levels[step++];
    const R = lr(k);
    let I = (V / R) * (1 + (k < 0.5 ? 2.5 * V * V : 0));
    if (V > 0 && k === 1) I = Math.min(I, ICC); // compliance during the positive sweep
    pts.push({ V, I, k });
  }
  return pts;
};
const toXY = (p) => {
  p.px = 120 + p.V * 100;
  const l = Math.log10(Math.max(Math.abs(p.I), 10 ** LOG_MIN));
  p.py = 162 - ((l - LOG_MIN) / (LOG_MAX - LOG_MIN)) * 150;
  return p;
};
const ghosts = [11, 29, 47].map((sd) => makeCycle(sd).map(toXY));
const model = makeCycle(83).map(toXY);
const pathOf = (arr) => arr.map((p, i) => (i ? 'L' : 'M') + p.px.toFixed(1) + ' ' + p.py.toFixed(1)).join('');
$('#ivGhost').setAttribute('d', ghosts.map(pathOf).join(''));

const iv = { box: $('#iv'), path: $('#ivPath'), dot: $('#ivDot'), v: $('#ivV'), state: $('#ivState'), last: -1 };
// s: 0..6 along the six steps. Steps 1–4 explain the layers, SET is s 4..5, RESET is s 5..6.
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

if (!hasWebGL || !window.gsap || !window.ScrollTrigger) {
  listMode();
} else {
  import('./assets/vendor/three.custom.min.js').then(start3D).catch(listMode);
}

function start3D(THREE) {
  gsap.registerPlugin(ScrollTrigger);

  const canvas = $('#device');
  const view = $('.stage__view');
  const stage = $('.stage');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0xffffff, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xd6dce6, 2.4));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(5, 9, 6);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xdfe8ff, 0.9);
  fill.position.set(-6, 3, -4);
  scene.add(fill);

  const device = new THREE.Group();
  scene.add(device);

  const ACCENT = new THREE.Color(0x2456e8);
  const EDGE = new THREE.Color(0x0d1117);

  // Soft contact shadow under the stack
  const shadow = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(128, 128, 10, 128, 128, 128);
    grd.addColorStop(0, 'rgba(13,17,23,0.30)');
    grd.addColorStop(0.55, 'rgba(13,17,23,0.09)');
    grd.addColorStop(1, 'rgba(13,17,23,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 7.5), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = -0.95;
    return m;
  })();
  scene.add(shadow);

  const R = 2.1, W = 2 * R, D = 2 * R; // cylindrical pillar device
  const makeLayer = (name, idx, h, y, material) => {
    const geo = new THREE.CylinderGeometry(name === 'sub' ? R * 1.12 : R, name === 'sub' ? R * 1.12 : R, h, 96, 1);
    const mesh = new THREE.Mesh(geo, material);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), new THREE.LineBasicMaterial({ color: EDGE.clone(), transparent: true, opacity: 0.22 }));
    const g = new THREE.Group();
    g.add(mesh, edges);
    g.position.y = y;
    g.userData = { name, idx, y, h, mesh, edges, base: material.color.clone(), baseOpacity: material.opacity };
    device.add(g);
    return g;
  };
  const metal = () => new THREE.MeshStandardMaterial({ color: 0xd3d8e0, metalness: 0.45, roughness: 0.3, transparent: true, opacity: 1 });
  const layers = {
    sub: makeLayer('sub', 0, 0.9, -0.45, new THREE.MeshStandardMaterial({ color: 0x3a4250, roughness: 0.55, metalness: 0.2, transparent: true, opacity: 1 })),
    be: makeLayer('be', 1, 0.16, 0.08, metal()),
    ox: makeLayer('ox', 2, 0.9, 0.61, new THREE.MeshStandardMaterial({ color: 0xbfd2ff, roughness: 0.15, transparent: true, opacity: 0.32, depthWrite: false })),
    te: makeLayer('te', 3, 0.16, 1.14, metal()),
  };
  const order = ['sub', 'be', 'ox', 'te'];

  // Oxygen vacancies: the first SLOTS instances can join the filament
  const COUNT = 84, SLOTS = 12;
  const OX_BOTTOM = 0.16, OX_TOP = 1.06;
  const FIL = new THREE.Vector3(0.45, 0, 0.55);
  const vac = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.085, 16, 12),
    new THREE.MeshStandardMaterial({ roughness: 0.35, transparent: true }),
    COUNT,
  );
  device.add(vac);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const home = [], cur = [];
  for (let i = 0; i < COUNT; i++) {
    let p;
    do {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * (R - 0.2);
      p = new THREE.Vector3(Math.cos(a) * r, OX_BOTTOM + 0.08 + rnd() * (OX_TOP - OX_BOTTOM - 0.16), Math.sin(a) * r);
    } while (Math.hypot(p.x - FIL.x, p.z - FIL.z) < 0.35);
    home.push(p);
    cur.push(p.clone());
  }
  const slotPos = (j) => new THREE.Vector3(FIL.x + (j % 2 ? 0.05 : -0.05), OX_BOTTOM + 0.04 + (j / (SLOTS - 1)) * (OX_TOP - OX_BOTTOM - 0.08), FIL.z);
  const GREY = new THREE.Color(0x5a6372);
  const m4 = new THREE.Matrix4();

  // Conductive filament: a cone that grows from the bottom electrode, with a soft halo
  // and charge carriers running through it while it conducts.
  const FH = OX_TOP - OX_BOTTOM;
  const coneGeo = new THREE.CylinderGeometry(0.055, 0.13, FH, 32, 1);
  coneGeo.translate(0, FH / 2, 0);
  const filament = new THREE.Mesh(coneGeo, new THREE.MeshStandardMaterial({
    color: ACCENT, emissive: ACCENT, emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.1, transparent: true, opacity: 0,
  }));
  filament.position.set(FIL.x, OX_BOTTOM, FIL.z);
  device.add(filament);
  const haloGeo = new THREE.CylinderGeometry(0.16, 0.26, FH, 32, 1, true);
  haloGeo.translate(0, FH / 2, 0);
  const glow = new THREE.Mesh(haloGeo, new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  glow.position.copy(filament.position);
  device.add(glow);
  const CARRIERS = 7;
  const carriers = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }), CARRIERS);
  device.add(carriers);

  // Oxide materials the visitor can switch between (same physics, different film)
  const OXIDES = {
    al: { name: 'Al₂O₃', color: 0xbfd2ff },
    hf: { name: 'HfO₂', color: 0xbfeedd },
    ta: { name: 'TaOₓ', color: 0xffdcb0 },
  };
  const oxTag = $('.tag3d[data-anchor="ox"]');
  const oxWord = oxTag ? oxTag.textContent : '';
  const setOxide = (key) => {
    const o = OXIDES[key];
    layers.ox.userData.base.set(o.color);
    if (oxTag) oxTag.textContent = `${oxWord} · ${o.name}`;
    $$('.matpick__b').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mat === key)));
  };
  $$('.matpick__b').forEach((b) => b.addEventListener('click', () => setOxide(b.dataset.mat)));
  setOxide('al');

  const tags = $$('.tag3d').map((el) => ({ el, layer: layers[el.dataset.anchor] }));
  const v3 = new THREE.Vector3();
  const corners = Array.from({ length: 24 }, (_, i) => [Math.cos((i / 24) * Math.PI * 2), Math.sin((i / 24) * Math.PI * 2)]);

  const state = { s: 0 };

  // Layers spread apart during steps 1–4 so each one can be seen, then close for SET/RESET
  const spreadAt = (s) => smooth(s / 0.7) * (1 - smooth((s - 3.6) / 0.6));
  const focusAt = (s, idx) => (s > 0.2 && s < 4.1 ? clamp(1 - Math.abs(s - (idx + 0.5)) * 1.8, 0, 1) : 0);

  // Rotation: slow turn + drag (mouse only, so touch keeps scrolling)
  let spin = -0.6, vel = 0, dragging = false, lastX = 0;
  const autoSpeed = reduced ? 0 : 0.12;
  stage.classList.add('can-drag');
  stage.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    if (e.target.closest('a, button, .hero__text, .step, .iv')) return;
    dragging = true; lastX = e.clientX; vel = 0;
    stage.classList.add('is-dragging');
    e.preventDefault();
  });
  addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    spin += dx * 0.008;
    vel = dx * 0.008;
  }, { passive: true });
  addEventListener('pointerup', () => { dragging = false; stage.classList.remove('is-dragging'); });

  const target = new THREE.Vector3();
  let camDist = 12, wide = true;
  const resize = () => {
    const w = view.clientWidth, h = view.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    wide = w >= 900;
    target.set(wide ? -2.4 : 0, wide ? 0.55 : -3.0, 0);
    camDist = wide ? 19.5 : clamp(15 / camera.aspect, 19, 34);
    camera.updateProjectionMatrix();
  };
  resize();
  addEventListener('resize', resize);

  let prev = 0;
  const frame = (time) => {
    const t = time / 1000;
    const dt = Math.min(0.05, prev ? t - prev : 0);
    prev = t;
    const s = state.s;
    const spread = spreadAt(s);

    // sw: 0 while the layers are explained, 1 during SET/RESET (filament in focus)
    const sw = smooth((s - 3.7) / 0.5);

    if (!dragging) {
      spin += vel + autoSpeed * (1 - 0.7 * sw) * dt;
      vel *= 0.94;
    }
    device.rotation.y = spin;

    for (const name of order) {
      const u = layers[name].userData;
      const f = focusAt(s, u.idx);
      layers[name].position.y = u.y + u.idx * 0.75 * spread;
      u.mesh.material.color.copy(u.base).lerp(ACCENT, f * 0.6);
      u.mesh.material.opacity = name === 'ox' ? u.baseOpacity + f * 0.2 - sw * 0.12 : name === 'te' ? 1 - sw * 0.55 : 1;
      u.mesh.material.depthWrite = !(name === 'ox' || (name === 'te' && sw > 0.05));
      u.edges.material.color.copy(EDGE).lerp(ACCENT, f);
      u.edges.material.opacity = 0.22 + f * 0.7;
    }
    const oxLift = layers.ox.position.y - layers.ox.userData.y;

    const k = s < 4 ? model[0].k : model[cycleIndex(s)].k;
    const conducting = k > 0.5;
    for (let i = 0; i < COUNT; i++) {
      const inFil = i < SLOTS && i < k * SLOTS;
      const goal = inFil ? slotPos(i) : home[i];
      cur[i].lerp(goal, 0.12);
      const wob = reduced ? 0 : Math.sin(t * 2 + i) * 0.012;
      m4.makeTranslation(cur[i].x, cur[i].y + wob + oxLift, cur[i].z);
      vac.setMatrixAt(i, m4);
      vac.setColorAt(i, inFil && conducting ? ACCENT : GREY);
    }
    vac.instanceMatrix.needsUpdate = true;
    if (vac.instanceColor) vac.instanceColor.needsUpdate = true;
    vac.material.opacity = 1 - 0.62 * sw;

    // Filament: height follows the model's state variable, full colour once it bridges the electrodes
    const grow = s < 4 ? 0 : clamp(k * 1.08, 0.001, 1);
    filament.scale.set(1, grow, 1);
    filament.position.y = OX_BOTTOM + oxLift;
    const fOn = sw * (grow > 0.02 ? 1 : 0);
    filament.material.opacity += (fOn * (conducting ? 1 : 0.75) - filament.material.opacity) * 0.15;
    filament.material.emissiveIntensity = conducting ? 0.75 : 0.3;
    glow.scale.set(1, grow, 1);
    glow.position.y = filament.position.y;
    glow.material.opacity += ((conducting ? 0.22 : 0.06) * fOn - glow.material.opacity) * 0.12;
    const cOn = conducting && !reduced ? fOn : 0;
    carriers.material.opacity += (cOn * 0.95 - carriers.material.opacity) * 0.15;
    for (let i = 0; i < CARRIERS; i++) {
      const u = (t * 0.55 + i / CARRIERS) % 1;
      const r = 0.2 - 0.12 * u;
      m4.makeTranslation(FIL.x + Math.sin(i * 2.4 + t * 3) * r * 0.35, OX_BOTTOM + oxLift + u * FH * grow, FIL.z + Math.cos(i * 2.4 + t * 3) * r * 0.35);
      carriers.setMatrixAt(i, m4);
    }
    carriers.instanceMatrix.needsUpdate = true;

    const dist = camDist * (1 - 0.16 * sw);
    camera.position.set(target.x + dist * 0.5, target.y + dist * 0.26 + (wide ? 0 : 2.1) + spread * 0.6 - sw * 0.6, dist * 0.81);
    camera.lookAt(target.x, target.y + spread * 1.1, target.z);
    renderer.render(scene, camera);

    // Labels sit at the right-most top corner of each layer, whatever the rotation
    const w = view.clientWidth, h = view.clientHeight;
    for (const { el, layer } of tags) {
      const u = layer.userData;
      let bx = -Infinity, by = 0;
      for (const [cx, cz] of corners) {
        const rr = u.name === 'sub' ? R * 1.12 : R;
        v3.set(cx * rr, layer.position.y + u.h / 2, cz * rr);
        device.localToWorld(v3);
        v3.project(camera);
        if (v3.x > bx) { bx = v3.x; by = v3.y; }
      }
      const x = (bx * 0.5 + 0.5) * w + 12, y = (-by * 0.5 + 0.5) * h;
      el.style.transform = `translate(${x.toFixed(1)}px, ${(y - 4).toFixed(1)}px)`;
      el.style.opacity = spread > 0.5 || s < 0.05 ? '1' : '0';
      el.classList.toggle('is-hot', focusAt(s, u.idx) > 0.5);
    }
  };

  let running = false;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !running) { renderer.setAnimationLoop(frame); running = true; prev = 0; }
    else if (!e.isIntersecting && running) { renderer.setAnimationLoop(null); running = false; }
  }).observe(stage);

  gsap.timeline({
    scrollTrigger: { trigger: '.steps', start: 'top 75%', end: 'bottom bottom', scrub: 0.6 },
    defaults: { ease: 'none' },
  }).fromTo(state, { s: 0 }, { s: 6, duration: 6, onUpdate: () => renderIV(state.s) });

  $$('.steps .step').forEach((step) => {
    ScrollTrigger.create({ trigger: step, start: 'top 62%', end: 'bottom 62%', toggleClass: 'is-active' });
  });

  renderIV(0);
}
