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
/* el recorte deja aire alrededor para que no se coma los signos ni las tildes */
  $$('.titulo').forEach(t => gsap.fromTo(t, { clipPath: 'inset(-25% -5% 105% -5%)', y: 70 }, { clipPath: 'inset(-25% -5% -25% -5%)', y: 0, duration: 1.05, ease: 'expo.out', clearProps: 'clipPath,transform', scrollTrigger: { trigger: t, start: 'top 88%', once: true } }));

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
    /* se camina a la mesa siguiente: la foto nueva entra tapando a la otra, y las dos se
       corren a distinta velocidad para que la calle tenga fondo */
    tl.fromTo(a, { xPercent: 100 }, { xPercent: 0, duration: 0.8, ease: 'power3.inOut' }, t + 0.04)
      .fromTo($('.afiche__foto', a), { xPercent: -55 }, { xPercent: 0, duration: 0.8, ease: 'power3.inOut' }, t + 0.04)
      .to($('.afiche__foto', antes), { xPercent: -30, duration: 0.8, ease: 'power3.inOut' }, t + 0.04);
  });
  /* la primera mesa se acerca mientras aparece la sección */
  gsap.from($('.afiche__foto img', af[0]), { scale: 1.22, transformOrigin: '75% 70%', ease: 'none', scrollTrigger: { trigger: vit, start: 'top bottom', end: () => 'top ' + $('.carpa').offsetHeight, scrub: true } });
  let actual = 0, meta = 0, corriendo = null;
  /* solo se pintan los afiches que están a la vista en este instante */
  function pintar() { const t = tl.time(), a = Math.floor(t + 0.001), b = Math.ceil(t - 0.001); af.forEach((x, i) => { x.style.visibility = i === a || i === b ? 'visible' : 'hidden'; }); }
  function avanzar() {
    if (corriendo || actual === meta) return;
    Combos.marca(meta);
    const sig = actual + Math.sign(meta - actual), lejos = Math.abs(meta - actual) > 1;
    corriendo = tl.tweenTo(sig, { duration: lejos ? PASO * 0.45 : PASO, ease: 'none', onComplete() { corriendo = null; actual = sig; avanzar(); } });
  }
  const saltarA = k => { corriendo?.kill(); corriendo = null; actual = meta = k; tl.time(k); pintar(); Combos.marca(k); };
  if (matchMedia('(max-width: 720px)').matches) {
    /* En celular la vitrina se queda fija mientras se baja y el scroll del propio teléfono decide el combo:
       nada lo frena ni lo secuestra. Las tres paradas (.parada, scroll-snap en movil.css) hacen que cada
       deslizón pare en un combo. También se pasan de lado con el dedo o tocando el nombre. */
    for (let k = 0; k < N; k++) { const p = document.createElement('i'); p.className = 'parada'; p.style.setProperty('--k', k); p.setAttribute('aria-hidden', 'true'); vit.append(p); }
    const tope = () => $('.carpa').offsetHeight, ini = () => vit.getBoundingClientRect().top + scrollY - tope(), largo = () => vit.offsetHeight - marco.offsetHeight, sitio = k => ini() + largo() * k / (N - 1);
    const cual = () => gsap.utils.clamp(0, N - 1, Math.round((scrollY - ini()) / largo() * (N - 1)));
    const mira = () => { const k = cual(); if (k === meta) return; meta = k; avanzar(); };
    addEventListener('scroll', mira, { passive: true });
    const ir = (k, suave = 'smooth') => scrollTo({ top: sitio(gsap.utils.clamp(0, N - 1, k)), behavior: suave });
    let x0 = 0, yy = 0;
    marco.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; yy = e.touches[0].clientY; }, { passive: true });
    marco.addEventListener('touchend', e => { const t = e.changedTouches[0], dx = x0 - t.clientX; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(yy - t.clientY) * 1.4) ir(meta + Math.sign(dx)); }, { passive: true });
    pintar(); mira(); Combos.alTocar = k => ir(k); window.PaloFilo = { sirve: k => { ir(k, 'instant'); saltarA(k); } };
  } else {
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
  pintar();
  /* tocar un nombre del tablero camina hasta esa mesa */
  Combos.alTocar = k => { enlace = performance.now(); meta = k; scrollTo({ top: sitio(k), behavior: 'instant' }); yAntes = scrollY; avanzar(); };
  /* para abrir un combo directo desde un enlace o una prueba: PaloFilo.sirve(0, 1 o 2) */
  window.PaloFilo = { sirve: k => { enlace = performance.now(); saltarA(k); scrollTo({ top: sitio(k), behavior: 'instant' }); yAntes = scrollY; } };
  }
  /* las fotos se descargan y decodifican antes de que toquen */
  new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); $$('.afiche__foto img', vit).forEach(im => { im.loading = 'eager'; im.decode?.().catch(() => {}); }); }, { rootMargin: '150% 0px' }).observe(vit);
  /* mientras se ven los afiches, cada uno trae su botón: la barra del pulgar se esconde */
  ScrollTrigger.create({ trigger: vit, start: 'top 60%', end: 'bottom 70%', toggleClass: { targets: html, className: 'en-vitrina' } });

  /* ---------- 3. Mostrador y Top 5 ---------- */
  [['.mostrador', 'en-menu'], ['.top5', 'en-mesa']].forEach(([q, c]) => ScrollTrigger.create({ trigger: q, start: 'top 60%', end: 'bottom 60%', toggleClass: { targets: html, className: c } }));

  /* los platos se sirven uno tras otro: suben, se asientan y detrás llega su nombre. Espera a
     que las fotos estén decodificadas, para que ninguna aparezca a mitad de camino. */
  const lista = $('.mostrador__lista'), fotosP = $$('.plato__foto', lista), txP = $$('.plato__tx', lista);
  gsap.set(fotosP, { y: 90, scale: 0.84, opacity: 0, transformOrigin: '50% 80%' }); gsap.set(txP, { y: 26, opacity: 0 });
  const listaF = new Set(); fotosP.forEach(f => { const im = $('img', f); if (im) { im.loading = 'eager'; listaF.add(im.src); } f.querySelectorAll('i').forEach(i => { const u = getComputedStyle(i).backgroundImage.match(/url\("?([^")]+)/); if (u) listaF.add(u[1]); }); });
  const decodificadas = Promise.race([Promise.all([...listaF].map(u => { const im = new Image(); im.src = u; return im.decode().catch(() => {}); })), new Promise(r => setTimeout(r, 2500))]);
  ScrollTrigger.create({ trigger: lista, start: 'top 78%', once: true, onEnter: () => decodificadas.then(() => {
    gsap.to(fotosP, { y: 0, scale: 1, duration: 1.25, ease: 'expo.out', stagger: 0.12, clearProps: 'transform' });
    gsap.to(fotosP, { opacity: 1, duration: 0.45, ease: 'power1.out', stagger: 0.12, clearProps: 'opacity' });
    gsap.to(txP, { y: 0, opacity: 1, duration: 0.9, ease: 'expo.out', stagger: 0.12, delay: 0.28, clearProps: 'transform,opacity' });
  }) });

  /* Top 5: la tarima se levanta del cinco al uno, y cada plato cae encima de la suya */
  const tarima = $$('.puesto').reverse(), acostada = matchMedia('(max-width: 899px)').matches;
  gsap.timeline({ scrollTrigger: { trigger: '.top5__lista', start: 'top 72%', once: true } })
    .from(tarima, acostada ? { x: -90, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: { each: 0.09, from: 'end' }, clearProps: 'transform,opacity' } : { yPercent: 60, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.14, clearProps: 'transform,opacity' }, 0)
    .from(tarima.map(p => $('.puesto__foto', p)), { y: acostada ? 0 : -170, scale: acostada ? 0.6 : 1, opacity: 0, duration: 0.85, ease: acostada ? 'back.out(1.5)' : 'bounce.out', stagger: acostada ? { each: 0.09, from: 'end' } : 0.14, clearProps: 'transform,opacity' }, 0.5);

  addEventListener('load', () => ScrollTrigger.refresh());
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
})();
