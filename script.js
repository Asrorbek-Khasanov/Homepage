/* Asrorbek Hasanov — page script (ES module)
   1. Menu, current section, language memory, day/night theme, publication filter
   2. Measured I–V data shared by the 3D view and the inset
   3. Three.js device in the hero panel: plays the six steps on a loop, drag to rotate
   4. Entrance and scroll-reveal animations (GSAP) */

import { CYCLE, RESETS } from './assets/iv-data.js';

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hasGsap = !!(window.gsap && window.ScrollTrigger);
if (hasGsap) gsap.registerPlugin(ScrollTrigger);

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

/* Day / night (night is the default). The head script already set data-theme before paint; this keeps the switch,
   the browser chrome colour and the 3D scene in step, and animates the change. */
const themeBtn = $('.theme');
const themeListeners = [];
const isDark = () => root.dataset.theme === 'dark';
const applyTheme = (t) => {
  root.dataset.theme = t;
  themeBtn.setAttribute('aria-pressed', String(t === 'dark'));
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.content = t === 'dark' ? '#0a0d13' : '#ffffff';
  themeListeners.forEach((f) => f(t === 'dark'));
};
applyTheme(isDark() ? 'dark' : 'light');
themeBtn.addEventListener('click', (e) => {
  const next = isDark() ? 'light' : 'dark';
  try { localStorage.setItem('theme', next); } catch (err) { /* private mode */ }
  if (!document.startViewTransition || reduced) { applyTheme(next); return; }
  const r = themeBtn.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(() => applyTheme(next)).ready.then(() => {
    root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
      { duration: 750, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' },
    );
  }).catch(() => {});
});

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
    if (hasGsap) {
      const shown = groups.filter((g) => !g.hidden).flatMap((g) => [$('.pgroup__h', g), ...$$('.pub', g)]);
      if (!reduced) gsap.fromTo(shown.slice(0, 14), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power2.out', stagger: 0.03, overwrite: true });
      gsap.set(shown.slice(14), { autoAlpha: 1, y: 0 });
      ScrollTrigger.refresh();
    }
  });
}

/* ---------- 2. Measured switching curve ----------
   Real I–V data of a SiOx memristor (Barmpatsalos & Mehonic, UCL; Zenodo 5762184, CC BY 4.0):
   one full cycle drives the inset and the 3D filament; repeated gradual RESET sweeps that end
   in different high-resistance states are drawn behind it. Plotted as log |I|. */
const N = CYCLE.length;
const LOG_MIN = -8, LOG_MAX = -2;
const toXY = ([V, l]) => ({ V, l, px: 120 + V * 42, py: 162 - ((clamp(l, LOG_MIN, LOG_MAX) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * 150 });
// Filament state from the measured conductance: log G between the HRS and LRS levels → 0..1
const G_HRS = -4.4, G_LRS = -2.6;
const model = (() => {
  let k = 0;
  return CYCLE.map((pt) => {
    const p = toXY(pt);
    if (Math.abs(p.V) > 0.08) k = clamp((p.l - Math.log10(Math.abs(p.V)) - G_HRS) / (G_LRS - G_HRS), 0, 1);
    p.k = k;
    return p;
  });
})();
const pathOf = (arr) => arr.map((p, i) => (i ? 'L' : 'M') + p.px.toFixed(1) + ' ' + p.py.toFixed(1)).join('');
$('#ivGhost').setAttribute('d', RESETS.map((c) => pathOf(c.filter((pt) => pt[0] <= 2.6).map(toXY))).join(''));

const fmtI = (a) => (a >= 1e-3 ? (a * 1e3).toFixed(2) + ' mA' : a >= 1e-6 ? (a * 1e6).toFixed(1) + ' µA' : (a * 1e9).toFixed(0) + ' nA');
const iv = { i: $('#ivI'), box: $('#iv'), path: $('#ivPath'), dot: $('#ivDot'), v: $('#ivV'), state: $('#ivState'), last: -1 };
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
  iv.i.textContent = fmtI(10 ** p.l);
  const on = p.k > 0.5;
  iv.state.textContent = on ? 'LRS' : 'HRS';
  iv.state.classList.toggle('is-on', on);
};

/* ---------- 3. 3D device ---------- */
const hasWebGL = (() => {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
})();

const listMode = () => root.classList.add('no-webgl');

if (!hasWebGL || !hasGsap) {
  listMode();
} else {
  import('./assets/vendor/three.custom.min.js').then(start3D).catch(listMode);
}

function start3D(THREE) {
  const canvas = $('#device');
  const lab = $('#lab');
  const view = $('.lab__view');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);

  const hemi = new THREE.HemisphereLight(0xffffff, 0xd6dce6, 2.4);
  scene.add(hemi);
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
  const GREY = new THREE.Color(0x5a6372);
  let edgeBase = 0.22;

  // Contact shadow by day, a soft blue glow under the device by night
  const groundTex = (dark) => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(128, 128, 10, 128, 128, 128);
    const rgb = dark ? '90,130,255' : '13,17,23';
    grd.addColorStop(0, `rgba(${rgb},${dark ? 0.32 : 0.30})`);
    grd.addColorStop(0.55, `rgba(${rgb},${dark ? 0.09 : 0.09})`);
    grd.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 7.5), new THREE.MeshBasicMaterial({ map: groundTex(false), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.95;
  scene.add(shadow);

  const R = 2.1; // cylindrical pillar device
  const makeLayer = (name, idx, h, y, material) => {
    const r = name === 'sub' ? R * 1.12 : R;
    const geo = new THREE.CylinderGeometry(r, r, h, 96, 1);
    const mesh = new THREE.Mesh(geo, material);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), new THREE.LineBasicMaterial({ color: EDGE.clone(), transparent: true, opacity: edgeBase }));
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

  // Day / night palette for the scene
  const theme3D = (dark) => {
    ACCENT.set(dark ? 0x5b8cff : 0x2456e8);
    filament.material.color.copy(ACCENT);
    filament.material.emissive.copy(ACCENT);
    glow.material.color.copy(ACCENT);
    EDGE.set(dark ? 0xc8d3ea : 0x0d1117);
    edgeBase = dark ? 0.3 : 0.22;
    GREY.set(dark ? 0x8a95a8 : 0x5a6372);
    hemi.groundColor.set(dark ? 0x1b2232 : 0xd6dce6);
    hemi.intensity = dark ? 2.0 : 2.4;
    layers.sub.userData.base.set(dark ? 0x465063 : 0x3a4250);
    layers.ox.userData.baseOpacity = dark ? 0.42 : 0.32;
    shadow.material.map.dispose();
    shadow.material.map = groundTex(dark);
    shadow.material.needsUpdate = true;
  };
  themeListeners.push(theme3D);
  theme3D(isDark());

  // Oxide materials the visitor can switch between (same physics, different film)
  const OXIDES = {
    al: { name: 'Al₂O₃', color: 0xbfd2ff },
    hf: { name: 'HfO₂', color: 0xbfeedd },
    ta: { name: 'TaOₓ', color: 0xffdcb0 },
  };
  const oxTag = $('.tag3d[data-anchor="ox"]');
  const oxWord = oxTag ? oxTag.textContent : '';
  const setOxide = (k) => {
    const o = OXIDES[k];
    layers.ox.userData.base.set(o.color);
    if (oxTag) oxTag.textContent = `${oxWord} · ${o.name}`;
    $$('.matpick__b').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mat === k)));
  };
  $$('.matpick__b').forEach((b) => b.addEventListener('click', () => {
    setOxide(b.dataset.mat);
    if (!reduced) gsap.fromTo(layers.ox.scale, { x: 1.06, z: 1.06 }, { x: 1, z: 1, duration: 0.6, ease: 'elastic.out(1, 0.5)' });
  }));
  setOxide('al');

  const tags = $$('.tag3d').map((el) => ({ el, layer: layers[el.dataset.anchor] }));
  const v3 = new THREE.Vector3();
  const rim = Array.from({ length: 24 }, (_, i) => [Math.cos((i / 24) * Math.PI * 2), Math.sin((i / 24) * Math.PI * 2)]);

  // s: 0..6 along the six steps. Steps 1–4 explain the layers, SET is s 4..5, RESET is s 5..6.
  const state = { s: 0, intro: 0 };

  // Layers spread apart during steps 1–4 so each one can be seen, then close for SET/RESET
  const spreadAt = (s) => smooth(s / 0.7) * (1 - smooth((s - 3.6) / 0.6));
  const focusAt = (s, idx) => (s > 0.2 && s < 4.1 ? clamp(1 - Math.abs(s - (idx + 0.5)) * 1.8, 0, 1) : 0);

  // Rotation: slow turn + drag (touch drags sideways only, so the page still scrolls)
  let spin = -0.6, vel = 0, dragging = false, lastX = 0;
  const autoSpeed = reduced ? 0 : 0.14;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragging = true; lastX = e.clientX; vel = 0;
    lab.classList.add('is-dragging');
  });
  addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    spin += dx * 0.008;
    vel = dx * 0.008;
  }, { passive: true });
  const endDrag = () => { dragging = false; lab.classList.remove('is-dragging'); };
  addEventListener('pointerup', endDrag);
  addEventListener('pointercancel', endDrag);

  const target = new THREE.Vector3();
  let camDist = 16, labelsOn = true;
  const resize = () => {
    const w = view.clientWidth, h = view.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    labelsOn = w >= 420;
    // Leave room on the right for the layer labels when they show
    target.set(labelsOn ? 1.1 : 0, 0.45, 0);
    camDist = clamp((labelsOn ? 15 : 17) / Math.min(camera.aspect, 1.15) ** 0.85, 14, 28);
    camera.updateProjectionMatrix();
  };
  resize();
  new ResizeObserver(resize).observe(view);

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
    // Entrance: the stack assembles from below
    const intro = state.intro;
    device.position.y = (1 - intro) * -1.2;

    for (const name of order) {
      const u = layers[name].userData;
      const f = focusAt(s, u.idx);
      layers[name].position.y = u.y + u.idx * 0.75 * spread + (1 - intro) * u.idx * 1.4;
      u.mesh.material.color.copy(u.base).lerp(ACCENT, f * 0.45);
      const op = name === 'ox' ? u.baseOpacity + f * 0.2 - sw * 0.12 : name === 'te' ? 1 - sw * 0.55 : 1;
      u.mesh.material.opacity = op * intro;
      u.mesh.material.depthWrite = !(name === 'ox' || (name === 'te' && sw > 0.05)) && intro > 0.99;
      u.edges.material.color.copy(EDGE).lerp(ACCENT, f);
      u.edges.material.opacity = (edgeBase + f * 0.7) * intro;
    }
    shadow.material.opacity = intro;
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
    vac.material.opacity = (1 - 0.62 * sw) * intro;

    // Filament: height follows the measured state, full colour once it bridges the electrodes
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

    // During SET/RESET the labels hide and the I–V card opens top-right: move the device down-left of centre
    const dist = camDist * (1 - 0.05 * sw);
    const tx = target.x + (0.9 - target.x) * sw, ty = target.y + 0.9 * sw;
    camera.position.set(tx + dist * 0.5, ty + dist * 0.3 + spread * 0.6 - sw * 0.4, dist * 0.81);
    camera.lookAt(tx, ty + spread * 1.1, target.z);
    renderer.render(scene, camera);
    renderIV(s);

    // Labels sit at the right-most rim point of each layer, whatever the rotation
    if (labelsOn) {
      const w = view.clientWidth, h = view.clientHeight;
      for (const { el, layer } of tags) {
        const u = layer.userData;
        const rr = u.name === 'sub' ? R * 1.12 : R;
        let bx = -Infinity, by = 0;
        for (const [cx, cz] of rim) {
          v3.set(cx * rr, layer.position.y + u.h / 2, cz * rr);
          device.localToWorld(v3);
          v3.project(camera);
          if (v3.x > bx) { bx = v3.x; by = v3.y; }
        }
        const x = (bx * 0.5 + 0.5) * w + 10, y = (-by * 0.5 + 0.5) * h;
        el.style.transform = `translate(${x.toFixed(1)}px, ${(y - 4).toFixed(1)}px)`;
        el.style.opacity = intro > 0.95 && (spread > 0.5 || s < 0.05) ? '1' : '0';
        el.classList.toggle('is-hot', focusAt(s, u.idx) > 0.5);
      }
    }
  };

  /* Steps: a looping timeline over s with one label per step. Clicking a step goes straight
     to it (no fast-forward through the others) and stays there; Play resumes the loop. */
  const capEl = $('#playerCap');
  const numEl = $('#playerN');
  const stepsList = $('.steps');
  const cards = $$('.steps .step');
  const gos = $$('.step__go');
  const titles = gos.map((g) => g.lastElementChild.textContent);
  const pp = $('.player__pp');
  const bar = $('.player__bar i');
  const ppLabels = { pause: pp.getAttribute('aria-label'), play: pp.dataset.play || pp.getAttribute('aria-label') };
  stepsList.classList.add('is-live');
  // The list just collapsed to one open step: recompute where the reveal triggers sit
  requestAnimationFrame(() => ScrollTrigger.refresh());
  stepsList.addEventListener('transitionend', (e) => { if (e.propertyName === 'grid-template-rows') ScrollTrigger.refresh(); });

  const loop = gsap.timeline({ paused: true, repeat: -1, defaults: { ease: 'power2.inOut' } });
  const HOLD = 3.2;
  loop.addLabel('st1', 0).to(state, { s: 0.5, duration: 0.01 })
    .to({}, { duration: HOLD })
    .to(state, { s: 1.5, duration: 1.1 }).addLabel('st2').to({}, { duration: HOLD })
    .to(state, { s: 2.5, duration: 1.1 }).addLabel('st3').to({}, { duration: HOLD + 0.8 })
    .to(state, { s: 3.5, duration: 1.1 }).addLabel('st4').to({}, { duration: HOLD })
    .to(state, { s: 4, duration: 1.3 }).addLabel('st5')
    .to(state, { s: 5, duration: 4.5, ease: 'none' }).addLabel('e5').to({}, { duration: 2 })
    .addLabel('st6')
    .to(state, { s: 6, duration: 4.5, ease: 'none' }).addLabel('e6').to({}, { duration: 2.4 })
    .to(state, { s: 0.5, duration: 1.6 });
  const stepTimes = [1, 2, 3, 4, 5, 6].map((i) => loop.labels['st' + i]);
  const S_AT = [0.5, 1.5, 2.5, 3.5, 4, 5];

  let curStep = -1;
  const showStep = (i) => {
    if (i === curStep) return;
    curStep = i;
    cards.forEach((c, j) => c.classList.toggle('is-active', j === i));
    gos.forEach((g, j) => {
      g.setAttribute('aria-expanded', String(j === i));
      if (j === i) g.setAttribute('aria-current', 'step'); else g.removeAttribute('aria-current');
    });
    numEl.textContent = String(i + 1);
    capEl.textContent = titles[i] || '';
    if (!reduced) gsap.fromTo([capEl, numEl], { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out', overwrite: true });
  };
  const stepAtTime = (tm) => { let i = 0; while (i < 5 && tm >= stepTimes[i + 1] - 0.001) i++; return i; };
  let jump = null, seg = null;
  loop.eventCallback('onUpdate', () => {
    if (!jump) showStep(stepAtTime(loop.time()));
    bar.style.transform = `scaleX(${loop.progress().toFixed(4)})`;
  });
  showStep(0);

  let wantPlay = !reduced, inView = false, started = false;
  const setPP = () => {
    pp.setAttribute('aria-pressed', String(wantPlay));
    pp.setAttribute('aria-label', wantPlay ? ppLabels.pause : ppLabels.play);
  };
  const update = () => { if (wantPlay && inView && started && !jump) loop.play(); else loop.pause(); };
  pp.addEventListener('click', () => {
    wantPlay = !wantPlay;
    if (seg) { seg.kill(); seg = null; }
    setPP();
    update();
  });
  setPP();

  const goStep = (i) => {
    wantPlay = false;
    setPP();
    loop.pause();
    if (jump) jump.kill();
    if (seg) { seg.kill(); seg = null; }
    showStep(i);
    const d = reduced ? 0 : clamp(0.4 + Math.abs(state.s - S_AT[i]) * 0.25, 0.4, 1.1);
    jump = gsap.to(state, {
      s: S_AT[i], duration: d, ease: 'power2.inOut',
      onComplete: () => {
        jump = null;
        loop.time(stepTimes[i], true); // park the loop on this step without replaying it
        bar.style.transform = `scaleX(${loop.progress().toFixed(4)})`;
        // SET and RESET are sweeps: play that one sweep along the measured curve, then stop
        if (i >= 4) seg = loop.tweenFromTo(stepTimes[i], i === 4 ? 'e5' : 'e6', { ease: 'none', onComplete: () => { seg = null; } });
      },
    });
  };
  gos.forEach((g, i) => g.addEventListener('click', () => goStep(i)));

  // Entrance on first view: assemble the stack, then start the loop
  const intro = () => gsap.to(state, {
    intro: 1, duration: reduced ? 0 : 1.6, ease: 'power3.out',
    onComplete: () => { gsap.delayedCall(reduced ? 0 : 0.6, () => { started = true; update(); }); },
  });

  let running = false, introDone = false;
  new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    if (inView && !running) { renderer.setAnimationLoop(frame); running = true; prev = 0; }
    else if (!inView && running) { renderer.setAnimationLoop(null); running = false; }
    if (inView && !introDone) { introDone = true; intro(); }
    update();
  }, { threshold: 0.25 }).observe(lab);

  renderIV(0);
}

/* ---------- 4. Entrance and scroll reveals ---------- */
if (hasGsap && !reduced) {
  // Hero: the name rises word by word, the rest follows
  const name = $('.hero__name');
  name.innerHTML = name.textContent.trim().split(/\s+/).map((w) => `<span class="w"><span>${w}</span></span>`).join(' ');
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  tl.from('.hero__eyebrow', { autoAlpha: 0, y: 16, duration: 0.6 })
    .from('.hero__name .w > span', { yPercent: 105, duration: 0.9, stagger: 0.09 }, '-=0.3')
    .from(['.hero__org', '.hero__intro', '.hero__actions', '.ids'], { autoAlpha: 0, y: 22, duration: 0.7, stagger: 0.08 }, '-=0.55')
    .from('.stats > div', { autoAlpha: 0, y: 18, duration: 0.6, stagger: 0.08 }, '-=0.4')
    .from('.hero__photo', { autoAlpha: 0, y: 30, scale: 0.97, duration: 1.1 }, 0.25)
    .from('.hero__scroll', { autoAlpha: 0, duration: 0.6 }, '-=0.2');
  // Numbers count up
  $$('.stats dd').forEach((dd, i) => {
    const n = parseInt(dd.textContent, 10);
    if (!n) return;
    const o = { v: 0 };
    tl.to(o, { v: n, duration: 1.4, ease: 'power2.out', onUpdate: () => { dd.textContent = String(Math.round(o.v)); } }, 0.9 + i * 0.1);
  });

  // Sections: content rises in as it enters
  const reveal = (sel, vars = {}) => {
    const els = $$(sel);
    if (!els.length) return;
    gsap.set(els, { autoAlpha: 0, y: vars.y ?? 28 });
    ScrollTrigger.batch(els, {
      start: 'top 90%',
      once: true,
      onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: vars.duration ?? 0.8, ease: 'power3.out', stagger: vars.stagger ?? 0.08, overwrite: true }),
    });
  };
  reveal('.section .h2, .pubs__range, .tools__h');
  reveal('.research__intro > p');
  reveal('.steps .step', { y: 18, stagger: 0.07, duration: 0.6 });
  reveal('.lab', { y: 40, duration: 1 });
  reveal('.step__note');
  reveal('.about__body > p, .about__body > .h3');
  reveal('.interests li', { y: 14, stagger: 0.05, duration: 0.5 });
  reveal('.pfilter, .pgroup__h, .pub, .pubs__note', { y: 18, stagger: 0.04, duration: 0.6 });
  reveal('.tool', { stagger: 0.1 });
  reveal('.layer', { stagger: 0.12 });
  reveal('.cv li', { y: 20, stagger: 0.1 });
  reveal('.band__inner > *', { y: 24, stagger: 0.08 });

  // The CV line draws itself downwards as you read
  const cv = $('.cv');
  if (cv) {
    cv.classList.add('is-drawn');
    gsap.fromTo(cv, { '--cv-draw': 0 }, { '--cv-draw': 1, ease: 'none', scrollTrigger: { trigger: cv, start: 'top 75%', end: 'bottom 60%', scrub: 0.5 } });
  }
}
