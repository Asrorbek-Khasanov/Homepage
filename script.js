(() => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
  };

  /* ---------- Theme ---------- */
  const darkMQ = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : darkMQ.matches;
  $('#themeToggle').addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    root.dataset.theme = next;
    store.set('theme', next);
  });

  /* ---------- Language: remember the choice ---------- */
  $$('.lang a').forEach((a) => a.addEventListener('click', () => store.set('lang', a.hreflang)));

  /* ---------- Mobile menu ---------- */
  const nav = $('.nav');
  const toggle = $('.nav__toggle');
  const setOpen = (open) => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };
  toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
  $$('.nav__links a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });

  /* ---------- Current section in the menu ---------- */
  const links = new Map($$('.nav__links a').map((a) => [a.getAttribute('href').slice(1), a]));
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a, id) => a.classList.toggle('is-current', id === e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });

  /* ---------- Figure 1: memristor pinched hysteresis ---------- */
  const fig = $('#fig1');
  if (!fig) return;

  // Ion-drift model with a x(1-x) window (Strukov et al., 2008), sinusoidal drive.
  const N = 480;
  const Ron = 1, Roff = 14, mu = 2.2;
  const pts = [];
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
  const xMin = Math.min(...xs), xMax = Math.max(...xs);
  pts.forEach((p) => {
    p.px = 200 + p.V * 165;
    p.py = 130 - (p.I / Imax) * 112;
    p.k = (p.x - xMin) / (xMax - xMin || 1); // normalised filament length
  });
  const toPath = (arr) => arr.map((p, i) => (i ? 'L' : 'M') + p.px.toFixed(1) + ' ' + p.py.toFixed(1)).join('');
  $('#ivGhost').setAttribute('d', toPath(pts) + 'Z');

  // Filaments grow from the bottom electrode (y = 192) to the top one (y = 72).
  const NS = 'http://www.w3.org/2000/svg';
  const g = $('#particles');
  const SLOTS = 11;
  const columns = [{ x: 255, cls: 'p-vac', r: 4.6 }, { x: 145, cls: 'p-ion', r: 5 }];
  const filaments = columns.map(({ x: cx, cls, r }) => {
    const arr = [];
    for (let i = 0; i < SLOTS; i++) {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', cx + (i % 2 ? 4 : -4));
      c.setAttribute('cy', 184 - i * 10.8);
      c.setAttribute('r', r);
      c.setAttribute('class', cls);
      g.appendChild(c);
      arr.push(c);
    }
    return arr;
  });
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 38; i++) {
    let cx, cy, tries = 0;
    do {
      cx = 52 + rnd() * 296;
      cy = 80 + rnd() * 104;
      tries++;
    } while (tries < 30 && (columns.some((col) => Math.abs(cx - col.x) < 20) || (cx < 110 && cy < 102)));
    const ion = i % 5 < 2;
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', cx.toFixed(1));
    c.setAttribute('cy', cy.toFixed(1));
    c.setAttribute('r', ion ? 3.2 : 2.8);
    c.setAttribute('class', ion ? 'p-ion' : 'p-vac');
    c.style.opacity = 0.35;
    g.appendChild(c);
  }

  const path = $('#ivPath'), dot = $('#ivDot'), vEl = $('#figV'), stateEl = $('#figState');
  const range = $('#figRange'), play = $('#figPlay'), playLabel = $('.fig__play-label', play);
  const TRAIL = Math.floor(N * 0.3);

  const render = (progress) => {
    const i = Math.round(clamp(progress, 0, 1) * (N - 1));
    const p = pts[i];
    const trail = [];
    for (let k = TRAIL; k >= 0; k--) trail.push(pts[(i - k + N) % N]);
    path.setAttribute('d', toPath(trail));
    dot.setAttribute('cx', p.px.toFixed(1));
    dot.setAttribute('cy', p.py.toFixed(1));
    vEl.textContent = (p.V >= 0 ? '+' : '−') + Math.abs(p.V).toFixed(2);
    const on = p.k > 0.5;
    stateEl.textContent = on ? 'LRS' : 'HRS';
    stateEl.classList.toggle('is-on', on);
    const n = p.k * SLOTS;
    filaments.forEach((arr) => arr.forEach((c, j) => { c.style.opacity = clamp(n - j, 0.12, 1); }));
  };

  const state = { p: range.value / 1000 };
  render(state.p);

  const setPlaying = (on) => {
    play.setAttribute('aria-pressed', String(on));
    playLabel.textContent = on ? fig.dataset.pause : fig.dataset.play;
  };

  if (!window.gsap) {
    // GSAP failed to load: the slider still drives the figure.
    play.hidden = true;
    range.addEventListener('input', () => render(range.value / 1000));
    return;
  }

  // One voltage period = 5.2 s, looping; the playhead is the figure's single source of truth.
  const cycle = gsap.timeline({ paused: true, repeat: -1, defaults: { ease: 'none' } });
  cycle.fromTo(state, { p: 0 }, {
    p: 1,
    duration: 5.2,
    onUpdate: () => {
      render(state.p);
      range.value = Math.round(state.p * 1000);
    },
  });
  cycle.progress(state.p);

  let userPaused = reduced;
  const start = () => { cycle.play(); setPlaying(true); };
  const stop = () => { cycle.pause(); setPlaying(false); };

  play.addEventListener('click', () => {
    if (cycle.paused()) { userPaused = false; start(); } else { userPaused = true; stop(); }
  });
  range.addEventListener('input', () => {
    userPaused = true;
    stop();
    const p = range.value / 1000;
    cycle.progress(p);
    render(p);
  });

  // Run only while the figure is on screen.
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !userPaused) start();
    else if (!e.isIntersecting && !cycle.paused()) { cycle.pause(); setPlaying(false); }
  }, { threshold: 0.35 }).observe(fig);
})();
