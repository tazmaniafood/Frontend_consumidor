/* Escenas de la portada (GSAP + ScrollTrigger, en JS/lib).
   Perillas: los números con comentario son los que cambian la sensación.
   Con "movimiento reducido" nada de esto corre y la página se lee normal. */
(() => {
  if (!window.gsap || !window.ScrollTrigger || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  gsap.registerPlugin(ScrollTrigger);
  const html = document.documentElement, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  html.classList.add('con-escenas');

  /* El título se parte en letras; el lector de pantalla sigue leyendo la frase completa */
  $$('[data-letras]').forEach(el => {
    const t = el.textContent; el.textContent = '';
    const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = t; el.append(sr);
    [...t].forEach(c => { const s = document.createElement('span'); s.setAttribute('aria-hidden', 'true'); s.dataset.l = ''; s.textContent = c; el.append(s); });
  });

  /* ---------- 1. Portada: caen las letras, y sale la pizza ---------- */
  const po = $('.portada'), sol = $('.portada__sol'), solImg = $('img', sol), letras = $$('[data-l]', po).filter(l => l.offsetParent);
  gsap.timeline({ delay: html.classList.contains('telon') ? 1.15 : 0.1 })
    .from(sol, { yPercent: 70, duration: 1.1, ease: 'power4.out' }, 0)
    .from(solImg, { rotation: -160, duration: 1.6, ease: 'power3.out' }, 0)
    .from(letras, { yPercent: -160, rotation: i => (i % 2 ? 24 : -24), opacity: 0, duration: 0.7, ease: 'back.out(1.9)', /* rebote */ stagger: 0.035 }, 0.25)
    .from('.portada__pie > *', { y: 28, opacity: 0, duration: 0.6, ease: 'power3.out', stagger: 0.07 }, 0.75);
  /* al bajar, la pizza rueda y crece */
  gsap.timeline({ scrollTrigger: { trigger: po, start: 'top top', end: 'bottom top', scrub: 0.5 } })
    .to('.portada__sol', { rotation: 70, scale: 1.18, ease: 'none' }, 0)
    .to('.portada__titulo', { yPercent: -45, ease: 'none' }, 0);

  /* ---------- 2. Cinta: corre sola y se acelera con el scroll ---------- */
  const pista = $('.cinta__pista');
  if (pista) {
    let x = 0, vel = 0, vista = false;
    ScrollTrigger.create({ trigger: '.cinta', start: 'top bottom+=80', end: 'bottom top-=80', onToggle: s => { vista = s.isActive; } });
    const vuelta = () => (pista.scrollWidth + 25.6) / 4;
    let w = vuelta(); addEventListener('resize', () => { w = vuelta(); });
    gsap.ticker.add((t, dt) => {
      if (!vista) return;
      vel += (Math.abs(ScrollTrigger.getAll()[0].getVelocity()) / 900 - vel) * 0.08;
      x = (x + dt * (0.06 + Math.min(vel, 5) * 0.09)) % w; /* 0.06 = velocidad en reposo */
      pista.style.setProperty('--cx', -x + 'px');
    });
  }

  /* ---------- 3. Vitrina: una pizza por empujón ----------
     El scroll solo decide CUÁL pizza toca; el cambio corre a su propio ritmo, completo y
     siempre de a uno. Solo se mueven transform y opacity, que es lo que un celular hace fluido. */
  const PASO = 0.85; /* segundos que dura cada cambio */
  const vit = $('.vitrina'), marco = $('.vitrina__marco'), af = $$('.afiche', vit), N = af.length;
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' }, onUpdate: pintar });
  af.forEach((a, i) => {
    a.style.zIndex = i + 1;
    if (!i) return;
    const pl = $('.afiche__plato', a), t = i - 1, antes = af[i - 1];
    tl.fromTo(a, { xPercent: 100 }, { xPercent: 0, duration: 0.75, ease: 'power3.inOut' }, t)
      .to(antes, { xPercent: -28, duration: 0.75, ease: 'power3.inOut' }, t)
      .from(pl, { x: () => innerWidth * 0.45, duration: 0.95, ease: 'power3.out' }, t + 0.05)
      .from($('img', pl), { rotation: 230, duration: 0.95, ease: 'power3.out' }, t + 0.05)
      .from($('.afiche__nombre', a), { yPercent: -150, duration: 0.45, ease: 'back.out(1.4)' }, t + 0.5)
      .from($('.afiche__precio', a), { scale: 0, rotation: -140, duration: 0.35, ease: 'back.out(2)' }, t + 0.62)
      .from($('.afiche__pie', a), { y: 40, opacity: 0, duration: 0.35, ease: 'power2.out' }, t + 0.62);
  });
  let actual = 0, meta = 0, corriendo = null;
  /* solo se pintan los afiches que están a la vista en este instante */
  function pintar() { const t = tl.time(), a = Math.floor(t + 0.001), b = Math.ceil(t - 0.001); af.forEach((x, i) => { x.style.visibility = i === a || i === b ? 'visible' : 'hidden'; }); }
  function avanzar() {
    if (corriendo || actual === meta) return;
    const sig = actual + Math.sign(meta - actual), lejos = Math.abs(meta - actual) > 1;
    corriendo = tl.tweenTo(sig, { duration: lejos ? PASO * 0.45 : PASO, ease: 'none', onComplete() { corriendo = null; actual = sig; af.forEach((x, i) => { x.inert = i !== actual; }); avanzar(); } });
  }
  const saltarA = k => { corriendo?.kill(); corriendo = null; actual = meta = k; tl.time(k); pintar(); af.forEach((x, i) => { x.inert = i !== k; }); };
  const st = ScrollTrigger.create({
    trigger: vit, start: () => 'top ' + $('.carpa').offsetHeight, end: () => '+=' + (vit.offsetHeight - marco.offsetHeight),
  });

  /* UN GESTO = UNA PIZZA. Mientras la vitrina está fija, la rueda, el dedo y el teclado no
     mueven la página: piden la pizza siguiente o la anterior. En la primera y en la última,
     el gesto hacia afuera sigue de largo con el scroll normal. */
  let ultGesto = 0;
  function gesto() { return performance.now() - ultGesto < 1500; }
  const sitio = k => st.start + (st.end - st.start) * k / (N - 1);
  const dentro = () => scrollY >= st.start - 1 && scrollY <= st.end + 1;
  const sale = d => (d > 0 ? meta === N - 1 : meta === 0);
  function pedir(d) { meta += d; scrollTo({ top: sitio(meta), behavior: 'instant' }); avanzar(); }

  let antesD = 0, antesT = 0;
  addEventListener('wheel', e => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const ahora = performance.now(), fza = Math.abs(e.deltaY), d = Math.sign(e.deltaY);
    /* la inercia del trackpad llega seguida y cada vez más débil: no cuenta como gesto nuevo */
    const nuevo = ahora - antesT > 140 || (fza >= 60 && fza >= antesD) || fza > antesD * 1.8 + 8;
    antesD = fza; antesT = ultGesto = ahora;
    if (!d || !dentro()) return;
    if (corriendo) return e.preventDefault();
    if (sale(d)) { if (!nuevo) e.preventDefault(); return; }
    e.preventDefault();
    if (nuevo) pedir(d);
  }, { passive: false });

  let y0 = 0, usado = false;
  addEventListener('touchstart', e => { y0 = e.touches[0].clientY; usado = false; ultGesto = performance.now(); }, { passive: true });
  addEventListener('touchmove', e => {
    ultGesto = performance.now();
    if (e.touches.length > 1 || !dentro()) return;
    const dy = y0 - e.touches[0].clientY, d = Math.sign(dy);
    if (!d || (!usado && !corriendo && sale(d))) return;
    if (e.cancelable) e.preventDefault();
    if (!usado && !corriendo && Math.abs(dy) > 24) { usado = true; pedir(d); } /* 24 px = cuánto hay que deslizar */
  }, { passive: false });

  addEventListener('keydown', e => {
    if (!dentro() || e.target.closest?.('input, button, dialog')) return;
    const d = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, ' ': e.shiftKey ? -1 : 1 }[e.key];
    if (!d || (!corriendo && sale(d))) return;
    e.preventDefault(); if (!corriendo && !e.repeat) pedir(d);
  });

  /* Si la página llega con impulso (un deslizón largo), frena en la primera pizza, o en la
     última si viene de abajo. Los enlaces a otra sección pasan de largo, y si la mueven
     con la barra de scroll, las pizzas siguen a la barra. */
  let yAntes = scrollY, enlace = 0;
  addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) enlace = performance.now(); }, true);
  const quedarse = k => { if (meta !== k) saltarA(k); scrollTo({ top: sitio(k), behavior: 'instant' }); yAntes = scrollY; };
  addEventListener('scroll', () => {
    const y = scrollY, porGesto = gesto() && performance.now() - enlace > 1500, antes = yAntes; yAntes = y;
    if (porGesto && antes < st.start - 1 && y > st.start + 1) return quedarse(0);
    if (porGesto && antes > st.end + 1 && y < st.end - 1) return quedarse(N - 1);
    if (y < st.start - 1) { if (meta !== 0) saltarA(0); }
    else if (y > st.end + 1) { if (meta !== N - 1) saltarA(N - 1); }
    else if (porGesto) { if (Math.abs(y - sitio(meta)) > 1.5) scrollTo({ top: sitio(meta), behavior: 'instant' }); }
    else { const k = Math.round((y - st.start) / (st.end - st.start) * (N - 1)); if (k !== meta) { meta = k; avanzar(); } }
  }, { passive: true });
  af.forEach((x, i) => { x.inert = i !== 0; }); pintar();
  /* las fotos se descargan y decodifican antes de que toquen */
  new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); $$('.afiche__plato img', vit).forEach(im => { im.loading = 'eager'; im.decode?.().catch(() => {}); }); }, { rootMargin: '150% 0px' }).observe(vit);
  /* mientras se ven los afiches, cada uno trae su botón: la barra del pulgar se esconde */
  ScrollTrigger.create({ trigger: vit, start: 'top 60%', end: 'bottom 70%', toggleClass: { targets: html, className: 'en-vitrina' } });
  ScrollTrigger.create({ trigger: '.filometro', start: 'top 55%', end: 'bottom 60%', toggleClass: { targets: html, className: 'en-filo' } });
  /* ---------- 4. Menú y combos se mueven en inicio.js (responden al toque, no al scroll) ---------- */
  [['.neones', 'en-menu'], ['.mesa', 'en-mesa']].forEach(([q, c]) => ScrollTrigger.create({ trigger: q, start: 'top 60%', end: 'bottom 60%', toggleClass: { targets: html, className: c } }));

  addEventListener('load', () => ScrollTrigger.refresh());
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
})();
