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

  /* ---------- 1. Portada: el letrero se pinta mientras la esquina se prende (JS/noche.js) ---------- */
  const po = $('.portada'), letras = $$('[data-l]', po).filter(l => l.offsetParent);
  gsap.timeline({ delay: html.classList.contains('telon') ? 1.3 : 0.2 })
    .from(letras, { yPercent: 60, opacity: 0, duration: 0.7, ease: 'power4.out', stagger: 0.03 }, 0.35)
    .from('.portada__mesa', { yPercent: 38, duration: 1.25, ease: 'power4.out' }, 0)
    .from('.portada__pie > *', { y: 24, opacity: 0, duration: 0.7, ease: 'power3.out', stagger: 0.12 }, 0.9);
  /* al bajar, el letrero se hunde detrás de la comida y la comida se acerca */
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: po, start: 'top top', end: 'bottom top', scrub: true } })
    .to('.portada__titulo', { y: () => innerHeight * 0.42 }, 0)
    .to('.portada__foto', { yPercent: 22 }, 0)
    .to('.portada__mesa img', { scale: 1.12, transformOrigin: '50% 100%' }, 0);
  /* cada título de sección sube desde su propia línea, una sola vez */
  $$('.titulo').forEach(t => gsap.from(t, { clipPath: 'inset(0 0 100% 0)', y: 60, duration: 0.85, ease: 'power4.out', clearProps: 'clipPath,transform', scrollTrigger: { trigger: t, start: 'top 88%', once: true } }));

  /* ---------- 2. Vitrina: cada empujón sirve otro combo ----------
     El scroll solo decide CUÁL combo toca; el cambio corre a su propio ritmo, completo y
     siempre de a uno. Solo se mueven transform y opacity, que es lo que un celular hace fluido. */
  const PASO = 0.95; /* segundos que dura cada cambio */
  const vit = $('.vitrina'), marco = $('.vitrina__marco'), af = $$('.afiche', vit), N = af.length;
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' }, onUpdate: pintar });
  af.forEach((a, i) => {
    a.style.zIndex = i + 2;
    if (!i) return;
    const antes = af[i - 1], t = i - 1;
    /* lo servido se va empujado por la mesa */
    tl.to($('.afiche__tx', antes).children, { opacity: 0, y: -22, duration: 0.2, ease: 'power2.in', stagger: 0.02 }, t)
      .to($('.servido', antes), { x: () => innerWidth * 0.75, duration: 0.42, ease: 'power2.in' }, t)
      /* llega la pizza girando, y las bebidas caen al lado una por una */
      .from($('.servido__pizza', a), { y: () => -innerHeight, duration: 0.42, ease: 'power2.in' }, t + 0.22)
      .from($('.giro img', a), { rotation: -230, duration: 0.7, ease: 'power3.out' }, t + 0.24)
      .to($('.servido__pizza', a), { y: 7, duration: 0.05, ease: 'power2.out' }, t + 0.64).to($('.servido__pizza', a), { y: 0, duration: 0.16, ease: 'back.out(3)' }, t + 0.69)
      .from($$('.beb', a), { y: () => -innerHeight, duration: 0.3, ease: 'power2.in', stagger: 0.09 }, t + 0.46)
      .from($('.afiche__tx', a).children, { opacity: 0, y: 40, duration: 0.32, ease: 'power3.out', stagger: 0.05 }, t + 0.5);
  });
  /* el primero llega a la mesa mientras aparece la sección */
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: vit, start: 'top 85%', end: () => 'top ' + $('.carpa').offsetHeight, scrub: true } })
    .from($('.servido', af[0]), { yPercent: 40, scale: 0.86 }, 0).from($('.giro img', af[0]), { rotation: -140 }, 0);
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

  /* UN GESTO = UN COMBO. Mientras la vitrina está fija, la rueda, el dedo y el teclado no
     mueven la página: piden el combo siguiente o el anterior. En el primero y en el último,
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
    const nuevo = ahora - antesT > 220 || (fza >= 60 && fza >= antesD) || fza > antesD * 1.8 + 8;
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

  /* Si la página llega con impulso (un deslizón largo), frena en el primer combo, o en el
     último si viene de abajo. Los enlaces a otra sección pasan de largo, y si la mueven
     con la barra de scroll, los combos siguen a la barra. */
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
  /* el filómetro manda directo a un combo */
  window.PaloFilo = { sirve: k => { enlace = performance.now(); saltarA(k); scrollTo({ top: sitio(k), behavior: 'instant' }); yAntes = scrollY; } };
  /* las fotos se descargan y decodifican antes de que toquen */
  new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); $$('.giro img', vit).forEach(im => { im.loading = 'eager'; im.decode?.().catch(() => {}); }); }, { rootMargin: '150% 0px' }).observe(vit);
  /* mientras se ven los afiches, cada uno trae su botón: la barra del pulgar se esconde */
  ScrollTrigger.create({ trigger: vit, start: 'top 60%', end: 'bottom 70%', toggleClass: { targets: html, className: 'en-vitrina' } });
  ScrollTrigger.create({ trigger: '.filometro', start: 'top 55%', end: 'bottom 60%', toggleClass: { targets: html, className: 'en-filo' } });
  /* ---------- 3. Menú y combos se mueven en inicio.js (responden al toque, no al scroll) ---------- */
  [['.mostrador', 'en-menu'], ['.recos', 'en-mesa']].forEach(([q, c]) => ScrollTrigger.create({ trigger: q, start: 'top 60%', end: 'bottom 60%', toggleClass: { targets: html, className: c } }));

  /* los platos llegan girando al mostrador, uno tras otro */
  gsap.from('.plato__foto', { y: 90, rotation: -50, opacity: 0, duration: 0.9, ease: 'power4.out', stagger: 0.09, scrollTrigger: { trigger: '.mostrador__lista', start: 'top 82%', once: true } });

  addEventListener('load', () => ScrollTrigger.refresh());
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
})();
