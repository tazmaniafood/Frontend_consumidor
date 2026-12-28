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

  /* ---------- 1. Portada: caen las letras, sale la pizza y saltan los ingredientes ---------- */
  const po = $('.portada'), sol = $('.portada__sol'), solImg = $('img', sol), vuelan = $$('.vuela', po), letras = $$('[data-l]', po).filter(l => l.offsetParent);
  const centro = el => { const a = po.getBoundingClientRect(), b = el.getBoundingClientRect(); return { x: a.width / 2 - (b.left - a.left + b.width / 2), y: a.height * 0.6 - (b.top - a.top + b.height / 2) }; };
  const lejos = vuelan.map(centro);
  const entrada = gsap.timeline({ delay: html.classList.contains('telon') ? 1.15 : 0.1, onComplete: flotar })
    .from(sol, { yPercent: 70, duration: 1.1, ease: 'power4.out' }, 0)
    .from(solImg, { rotation: -160, duration: 1.6, ease: 'power3.out' }, 0)
    .from(letras, { yPercent: -160, rotation: i => (i % 2 ? 24 : -24), opacity: 0, duration: 0.7, ease: 'back.out(1.9)', /* rebote */ stagger: 0.035 }, 0.25)
    .from(vuelan, { x: i => lejos[i].x, y: i => lejos[i].y, scale: 0, rotation: i => (i % 2 ? 260 : -260), duration: 1, ease: 'back.out(1.4)', stagger: 0.05 }, 0.7)
    .from('.portada__pie > *', { y: 28, opacity: 0, duration: 0.6, ease: 'power3.out', stagger: 0.07 }, 0.75);
  function flotar() {
    vuelan.forEach((v, i) => gsap.to(v, { y: '+=' + (i % 2 ? 18 : -18), rotation: '+=' + (i % 2 ? 14 : -14), duration: 2.4 + i * 0.25, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
  }
  /* al bajar, la pizza rueda y los ingredientes se separan según su profundidad */
  gsap.timeline({ scrollTrigger: { trigger: po, start: 'top top', end: 'bottom top', scrub: 0.5 } })
    .to('.portada__sol', { rotation: 70, scale: 1.18, ease: 'none' }, 0)
    .to('.portada__titulo', { yPercent: -45, ease: 'none' }, 0)
    .to(vuelan, { yPercent: i => -150 * vuelan[i].dataset.prof, ease: 'none' }, 0);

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

  /* ---------- 3. Vitrina: cada pizza entra rodando y tapa a la anterior ---------- */
  const vit = $('.vitrina'), af = $$('.afiche', vit), puntos = $$('[data-ir]', vit), N = af.length;
  af.forEach((a, i) => { a.style.zIndex = i + 1; });
  const tl = gsap.timeline({ defaults: { ease: 'none' } });
  af.forEach((a, i) => {
    const pl = $('.afiche__plato', a), im = $('img', pl), nom = $('.afiche__nombre', a), pr = $('.afiche__precio', a), v = $$('.vuela', a), pie = $('.afiche__pie', a);
    if (i) {
      const t = i - 0.8; /* cada cambio dura 0.8 de un paso */
      tl.fromTo(a, { clipPath: 'circle(0% at 100% 60%)' }, { clipPath: 'circle(150% at 100% 60%)', duration: 0.6, ease: 'power1.in' }, t)
        .from(pl, { x: () => innerWidth * 0.95, duration: 0.7, ease: 'power2.out' }, t + 0.08)
        .from(im, { rotation: 300, duration: 0.75, ease: 'power2.out' }, t + 0.05)
        .from(nom, { yPercent: -170, duration: 0.45, ease: 'back.out(1.5)' }, t + 0.3)
        .from(pr, { scale: 0, rotation: -180, duration: 0.3, ease: 'back.out(2)' }, t + 0.5)
        .from(v, { x: k => (k % 2 ? 1 : -1) * innerWidth * 0.4, y: 120, rotation: k => (k % 2 ? 200 : -200), scale: 0.3, duration: 0.4, ease: 'power2.out', stagger: 0.03 }, t + 0.36)
        .from(pie, { y: 60, opacity: 0, duration: 0.3, ease: 'power2.out' }, t + 0.5);
    }
    if (i < N - 1) tl.to(pl, { x: () => -innerWidth * 0.5, rotation: -90, duration: 0.55, ease: 'power1.in' }, i + 0.2);
  });
  tl.to({}, { duration: 0.2 }, N - 1); /* respiro en el último */
  const total = tl.duration();
  let actual = -1;
  const st = ScrollTrigger.create({
    animation: tl, trigger: vit, start: () => 'top ' + $('.carpa').offsetHeight, end: () => '+=' + (vit.offsetHeight - $('.vitrina__marco').offsetHeight), scrub: 0.4, invalidateOnRefresh: true,
    snap: { inertia: false, snapTo: p => { const k = Math.round(p * total); return Math.min(1, k / total); }, duration: { min: 0.2, max: 0.5 }, delay: 0.08, ease: 'power2.out' },
    onUpdate: s => marcar(Math.min(N - 1, Math.round(s.progress * total))),
  });
  function marcar(k) {
    if (k === actual) return; actual = k;
    puntos.forEach((b, i) => b.setAttribute('aria-current', i === k));
    af.forEach((a, i) => { a.inert = i !== k; a.style.visibility = Math.abs(i - k) > 1 ? 'hidden' : ''; /* solo se pintan la actual y sus vecinas */ });
  }
  marcar(0);
  /* mientras se ven los afiches, cada uno trae su botón: la barra del pulgar se esconde */
  ScrollTrigger.create({ trigger: vit, start: 'top 60%', end: 'bottom 70%', toggleClass: { targets: html, className: 'en-vitrina' } });
  ScrollTrigger.create({ trigger: '.filometro', start: 'top 55%', end: 'bottom 60%', toggleClass: { targets: html, className: 'en-filo' } });
  puntos.forEach((b, i) => b.addEventListener('click', () => scrollTo({ top: st.start + (st.end - st.start) * i / total, behavior: 'smooth' })));
  /* las que están quietas siguen vivas: ingredientes flotando */
  af.forEach(a => $$('.vuela', a).forEach((v, i) => { v.animate([{ translate: '0 0' }, { translate: '0 ' + (i % 2 ? 16 : -16) + 'px' }], { duration: 1900 + i * 260, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' }); }));

  /* ---------- 4. Menú y combos ---------- */
  gsap.from('.cat-menu img', { scale: 0, rotation: -40, duration: 0.7, ease: 'back.out(1.8)', stagger: 0.07, scrollTrigger: { trigger: '.menu-grid', start: 'top 78%' } });
  gsap.from('.cbo__pizza', { x: -180, rotation: -220, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, scrollTrigger: { trigger: '.combos', start: 'top 72%' } });
  gsap.from('.cbo__bebida', { y: -120, rotation: 25, opacity: 0, duration: 0.7, ease: 'bounce.out', stagger: 0.08, delay: 0.45, scrollTrigger: { trigger: '.combos', start: 'top 72%' } });

  addEventListener('load', () => ScrollTrigger.refresh());
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
})();
