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
  const pipeline = document.querySelector('.pipeline');
  if (!hero || !canvas || !role) return;

  const roles = ['AI development', 'Machine learning', 'Data management', 'Software development'];
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let heroVisible = true;
  let pipelineVisible = false;
  let running = false;
  let raf = 0, lastDraw = 0, typeTimer = 0, roleIndex = 0, charIndex = 0, deleting = false;
  let introStart = performance.now(), introDone = false, typeDone = false;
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
    if (!running || !heroVisible || document.hidden || !context || introDone) return;
    if (!introStart) introStart = time;
    // Stop automatic motion within five seconds. Leave a static network behind.
    if (time - introStart >= 4400) { introDone = true; return; }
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
    if (!running || !heroVisible || document.hidden || typeDone) return;
    if (performance.now() - introStart >= 4400 && introStart) {
      typeDone = true; role.textContent = 'AI · Data · Software'; return;
    }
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
    typeTimer = setTimeout(type, Math.min(delay, Math.max(0, 4400 - (performance.now() - introStart))));
  }

  function stopHero() {
    if (raf) cancelAnimationFrame(raf);
    if (typeTimer) clearTimeout(typeTimer);
    raf = 0; typeTimer = 0; lastDraw = 0;
    role.textContent = roles[roleIndex];
    charIndex = roles[roleIndex].length; deleting = true;
    if (typeDone) role.textContent = 'AI · Data · Software';
  }

  function sync() {
    running = !motionPreference.matches && !document.hidden;
    document.documentElement.classList.toggle('motion-enabled', running);
    if (pipeline) pipeline.classList.toggle('is-in-view', running && pipelineVisible);
    if (!running || !heroVisible) {
      stopHero();
      if (!running && context) context.clearRect(0, 0, width, height);
      if (!running) {
        if (motionPreference.matches) { introDone = true; typeDone = true; }
        role.textContent = 'AI · Data · Software';
        document.querySelectorAll('.reveal-active').forEach(el => el.classList.remove('reveal-active'));
      }
      return;
    }
    fitCanvas();
    if (performance.now() - introStart >= 4400) introDone = true;
    if (!raf && context && !introDone) raf = requestAnimationFrame(frame);
    if (!typeTimer && !typeDone && !introDone) {
      role.textContent = roles[roleIndex];
      charIndex = roles[roleIndex].length; deleting = true;
      typeTimer = setTimeout(type, 680);
    } else if (typeDone || introDone) {
      role.textContent = 'AI · Data · Software';
    }
  }

  if ('IntersectionObserver' in window) {
    const visibility = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.target === hero) {
          if (!entry.isIntersecting && heroVisible) {
            introDone = true; typeDone = true;
          }
          heroVisible = entry.isIntersecting;
        }
        if (entry.target === pipeline) pipelineVisible = entry.isIntersecting;
      }
      sync();
    }, {threshold: .05});
    visibility.observe(hero);
    if (pipeline) visibility.observe(pipeline);
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) { entry.target.classList.remove('reveal-active'); continue; }
        if (running) entry.target.classList.add('reveal-active');
        // Each time a card enters the viewport, replay the subtle entrance.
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

  if (motionPreference.addEventListener) motionPreference.addEventListener('change', sync);
  else if (motionPreference.addListener) motionPreference.addListener(sync);
  document.addEventListener('visibilitychange', sync);
  if ('ResizeObserver' in window) new ResizeObserver(fitCanvas).observe(hero);
  else window.addEventListener('resize', fitCanvas, {passive:true});
  sync();
})();


// Scroll-linked typography: animate the inner text, never its layout anchor.
// The effect reverses naturally when the visitor scrolls back up.
(() => {
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const header = document.querySelector('.header');
  const anchors = [...document.querySelectorAll('.hero-name,.hero h1,.hero-desc,.section-heading h2,.education-layout h2,.contact-panel h2')];
  if (!header || !anchors.length) return;
  const tracks = anchors.map(anchor => {
    const ink = document.createElement('span');
    ink.className = 'scroll-ink';
    while (anchor.firstChild) ink.appendChild(anchor.firstChild);
    anchor.appendChild(ink);
    return {anchor, ink};
  });
  let frameId = 0;
  const clamp = n => Math.min(1, Math.max(0, n));
  function reset() {
    for (const {ink} of tracks) {
      ink.style.removeProperty('--ink-opacity');
      ink.style.removeProperty('--ink-y');
      ink.style.removeProperty('--ink-blur');
    }
    header.style.removeProperty('--scroll-progress');
  }
  function paint() {
    frameId = 0;
    if (preference.matches || document.hidden) { reset(); return; }
    const viewport = window.innerHeight;
    const topEdge = header.getBoundingClientRect().bottom;
    const available = Math.max(1, document.documentElement.scrollHeight - viewport);
    const scrollProgress = clamp(window.scrollY / available);
    // Read geometry first, then write transforms; heading layout stays intact.
    const measurements = tracks.map(({anchor, ink}) => ({ink, rect: anchor.getBoundingClientRect()}));
    for (const {ink, rect} of measurements) {
      const entrance = clamp((viewport - rect.top) / Math.min(150, viewport * .20));
      const exitDistance = Math.max(42, Math.min(rect.height * .8 + 24, 145));
      const leaving = clamp((topEdge + 28 - rect.top) / exitDistance);
      const opacity = Math.max(.12, (.32 + .68 * entrance) * (1 - .88 * leaving));
      const shift = 22 * (1 - entrance) - 23 * leaving;
      ink.style.setProperty('--ink-opacity', opacity.toFixed(3));
      ink.style.setProperty('--ink-y', shift.toFixed(2) + 'px');
      ink.style.setProperty('--ink-blur', (1.7 * leaving).toFixed(2) + 'px');
    }
    header.style.setProperty('--scroll-progress', scrollProgress.toFixed(4));
  }
  function schedule() {
    if (!frameId) frameId = requestAnimationFrame(paint);
  }
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule, {passive:true});
  document.addEventListener('visibilitychange', schedule);
  if (preference.addEventListener) preference.addEventListener('change', schedule);
  else if (preference.addListener) preference.addListener(schedule);
  schedule();
})();
