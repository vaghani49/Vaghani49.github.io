'use strict';
const menuButton = document.querySelector('.menu-button');
const nav = document.querySelector('#navigation');
if (menuButton && nav) {
  const setMenu = (open) => {
    menuButton.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    const icon = menuButton.querySelector('span');
    if (icon) icon.textContent = open ? '−' : '+';
  };
  menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menuButton.focus();
    }
  });
  window.matchMedia('(min-width: 761px)').addEventListener('change', (event) => {
    if (event.matches) setMenu(false);
  });
}
const year = document.querySelector('#year');
if (year) year.textContent = new Date().getFullYear();

// Lightweight, accessible motion effects. Core content works without them.
(() => {
  const hero = document.querySelector('.hero');
  const canvas = document.querySelector('.neural-background');
  const role = document.querySelector('.focus-text');
  const toggle = document.querySelector('.motion-toggle');
  const pipeline = document.querySelector('.pipeline');
  if (!hero || !canvas || !role || !toggle) return;

  const roles = ['AI development', 'Machine learning', 'Data management', 'Software development'];
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = false;
  try { paused = localStorage.getItem('portfolio.motion.paused') === 'true'; } catch {}
  let heroVisible = true;
  let pipelineVisible = false;
  let running = false;
  let raf = 0, lastDraw = 0, typeTimer = 0, roleIndex = 0, charIndex = 0, deleting = false;
  let width = 0, height = 0, points = [];
  const context = canvas.getContext('2d');

  function fitCanvas() {
    if (!context || !running || !heroVisible) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(window.devicePixelRatio || 1, 1.5);
    if (width === w && height === h && canvas.width === Math.round(w * scale)) return;
    width = w; height = h;
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    const count = w < 680 ? 20 : 38;
    points = Array.from({length: count}, (_, i) => ({
      x: Math.random() * w, y: Math.random() * h,
      vx: (Math.random() - .5) * .6, vy: (Math.random() - .5) * .5,
      r: i % 5 === 0 ? 2.1 : 1.25, accent: i % 5 === 0
    }));
  }

  function frame(time) {
    raf = 0;
    if (!running || !heroVisible || document.hidden || !context) return;
    if (!lastDraw || time - lastDraw >= 40) {
      const dt = lastDraw ? Math.min((time - lastDraw) / 40, 2) : 1;
      lastDraw = time;
      context.clearRect(0, 0, width, height);
      for (const p of points) {
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.x < 0 || p.x > width) { p.vx *= -1; p.x = Math.max(0, Math.min(width, p.x)); }
        if (p.y < 0 || p.y > height) { p.vy *= -1; p.y = Math.max(0, Math.min(height, p.y)); }
      }
      const range = width < 680 ? 95 : 145;
      context.lineWidth = .75;
      for (let i = 0; i < points.length; i++) {
        const a = points[i];
        for (let j = i + 1; j < points.length; j++) {
          const b = points[j], d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d >= range) continue;
          context.beginPath(); context.moveTo(a.x, a.y); context.lineTo(b.x, b.y);
          context.strokeStyle = 'rgba(144,217,237,' + (.34 * (1 - d / range)) + ')';
          context.stroke();
        }
        context.beginPath(); context.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        context.fillStyle = a.accent ? 'rgba(199,245,109,.7)' : 'rgba(144,217,237,.48)';
        context.fill();
      }
    }
    raf = requestAnimationFrame(frame);
  }

  function type() {
    typeTimer = 0;
    if (!running || !heroVisible || document.hidden) return;
    const word = roles[roleIndex];
    let delay;
    if (deleting) {
      charIndex--;
      delay = 42;
      if (charIndex <= 0) {
        charIndex = 0; deleting = false; roleIndex = (roleIndex + 1) % roles.length;
        delay = 180;
      }
    } else {
      charIndex++;
      delay = 76;
      if (charIndex >= word.length) { charIndex = word.length; deleting = true; delay = 2200; }
    }
    role.textContent = roles[roleIndex].slice(0, charIndex);
    // Keep the layout stable while the text is being typed.
    typeTimer = setTimeout(type, delay);
  }

  function stopHero() {
    if (raf) cancelAnimationFrame(raf);
    if (typeTimer) clearTimeout(typeTimer);
    raf = 0; typeTimer = 0; lastDraw = 0;
    role.textContent = roles[roleIndex];
    charIndex = roles[roleIndex].length; deleting = true;
  }

  function sync() {
    running = !paused && !motionPreference.matches && !document.hidden;
    document.documentElement.classList.toggle('motion-enabled', running);
    toggle.hidden = motionPreference.matches;
    toggle.textContent = paused ? 'Resume animations' : 'Pause animations';
    if (pipeline) pipeline.classList.toggle('is-in-view', running && pipelineVisible);
    if (!running || !heroVisible) {
      stopHero();
      if (!running && context) context.clearRect(0, 0, width, height);
      if (!running) {
        role.textContent = 'AI · Data · Software';
        document.querySelectorAll('.reveal-active').forEach(el => el.classList.remove('reveal-active'));
      }
      return;
    }
    fitCanvas();
    if (!raf && context) raf = requestAnimationFrame(frame);
    if (!typeTimer) {
      role.textContent = roles[roleIndex];
      charIndex = roles[roleIndex].length; deleting = true;
      typeTimer = setTimeout(type, 2200);
    }
  }

  if ('IntersectionObserver' in window) {
    const visibility = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.target === hero) heroVisible = entry.isIntersecting;
        if (entry.target === pipeline) pipelineVisible = entry.isIntersecting;
      }
      sync();
    }, {threshold: .05});
    visibility.observe(hero);
    if (pipeline) visibility.observe(pipeline);
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        if (running) entry.target.classList.add('reveal-active');
        reveal.unobserve(entry.target);
      }
    }, {threshold: .12});
    document.querySelectorAll('.feature-card,.project-card,.experience-card,.skill-card,.education-list article,.contact-panel').forEach(el => {
      reveal.observe(el);
      el.addEventListener('animationend', event => {
        if (event.animationName === 'enter-up') el.classList.remove('reveal-active');
      });
    });
  } else {
    pipelineVisible = true;
  }

  toggle.addEventListener('click', () => {
    paused = !paused;
    try { localStorage.setItem('portfolio.motion.paused', String(paused)); } catch {}
    sync();
  });
  if (motionPreference.addEventListener) motionPreference.addEventListener('change', sync);
  else if (motionPreference.addListener) motionPreference.addListener(sync);
  document.addEventListener('visibilitychange', sync);
  if ('ResizeObserver' in window) new ResizeObserver(fitCanvas).observe(hero);
  else window.addEventListener('resize', fitCanvas, {passive:true});
  sync();
})();
