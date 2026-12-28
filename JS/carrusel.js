/* Carrusel de recomendados, tablero de combos y reels del mosaico.
   Va antes de JS/escenas.js. Con "movimiento reducido" nada se mueve solo. */
(() => {
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. Carrusel sin fin ----------
     La fila se mueve con transform (medios píxeles incluidos), así que no tiembla ni a
     velocidad lenta. Dedo, mouse, flechas y rueda de lado mueven la misma posición. */
  document.querySelectorAll('[data-carril]').forEach(caja => {
    const VEL = 38;        /* píxeles por segundo que avanza solo */
    const ESPERA = 1800;   /* milisegundos quieto después de que alguien lo toca */
    const FRENO = 0.0035;  /* qué tan rápido se frena después de soltarlo */
    const vista = caja.querySelector('.carril__vista'), fila = caja.querySelector('.cuadra'), orig = [...fila.children], n = orig.length;
    for (let k = 0; k < 2; k++) fila.append(...orig.map(li => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.querySelectorAll('a').forEach(a => { a.tabIndex = -1; }); return c; }));
    let paso = 1, x = 0, v = 0, marcha = quieto ? 0 : 1, hasta = 0, encima = false, foco = false, tirando = null, viaje = null, corre = false, aLaVista = false, antes = 0;
    const medir = () => { const p = orig[1].getBoundingClientRect().left - orig[0].getBoundingClientRect().left; x = x / paso * p; paso = p; pintar(); };
    const pintar = () => { const w = paso * n; x = ((x % w) + w) % w; fila.style.transform = `translate3d(${-x}px,0,0)`; };
    const descansar = () => { hasta = performance.now() + ESPERA; };
    function cuadro(t) {
      const dt = Math.min(40, t - antes); antes = t;
      if (viaje) { const k = Math.min(1, (t - viaje.t0) / 700), e = 1 - (1 - k) ** 4; x += viaje.d * (e - viaje.e); viaje.e = e; if (k === 1) { viaje = null; descansar(); } }
      else if (!tirando) {
        if (Math.abs(v) > 0.01) { x += v * dt; v *= Math.exp(-FRENO * dt); if (Math.abs(v) <= 0.01) { v = 0; descansar(); } }
        /* arranca y para poco a poco, nunca de golpe */
        const quiere = quieto || encima || foco || v || t < hasta ? 0 : 1; marcha += (quiere - marcha) * (1 - Math.exp(-dt / 260)); x += VEL * marcha * dt / 1000;
      }
      pintar(); if (aLaVista) requestAnimationFrame(cuadro); else corre = false;
    }
    new IntersectionObserver(([e]) => { aLaVista = e.isIntersecting; if (aLaVista && !corre) { corre = true; antes = performance.now(); requestAnimationFrame(cuadro); } }).observe(caja);
    new ResizeObserver(medir).observe(caja); medir();

    vista.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') encima = true; }); vista.addEventListener('pointerleave', () => { encima = false; });
    /* con el teclado: se detiene y trae a la vista la casa enfocada */
    caja.addEventListener('focusin', e => { vista.scrollLeft = 0; if (!e.target.matches(':focus-visible')) return; foco = true; const i = orig.findIndex(li => li.contains(e.target)); if (i >= 0) { viaje = null; v = 0; x = i * paso; } });
    caja.addEventListener('focusout', () => { foco = false; });

    let movio = 0;
    vista.addEventListener('pointerdown', e => { if (e.button) return; movio = 0; viaje = null; v = 0; tirando = { id: e.pointerId, px: e.clientX, t: e.timeStamp, v: 0 }; });
    addEventListener('pointermove', e => {
      if (!tirando || e.pointerId !== tirando.id) return;
      const d = tirando.px - e.clientX, dt = Math.max(1, e.timeStamp - tirando.t); movio += Math.abs(d); x += d; tirando.v = tirando.v * 0.6 + d / dt * 0.4; tirando.px = e.clientX; tirando.t = e.timeStamp;
      if (movio > 6) vista.classList.add('arrastra');
    });
    ['pointerup', 'pointercancel'].forEach(ev => addEventListener(ev, e => { if (!tirando || e.pointerId !== tirando.id) return; v = e.timeStamp - tirando.t < 80 && !quieto ? Math.max(-3, Math.min(3, tirando.v)) : 0; tirando = null; descansar(); setTimeout(() => vista.classList.remove('arrastra')); }));
    vista.addEventListener('click', e => { if (movio > 6) { e.preventDefault(); e.stopPropagation(); } movio = 0; }, true);
    vista.addEventListener('dragstart', e => e.preventDefault());
    vista.addEventListener('wheel', e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); viaje = null; v = 0; x += e.deltaX; descansar(); }, { passive: false });

    caja.addEventListener('click', e => {
      const b = e.target.closest('[data-mover]'); if (!b) return;
      const d = +b.dataset.mover, falta = viaje ? viaje.d * (1 - viaje.e) : 0, y = (x + falta) / paso; v = 0;
      const a = (d > 0 ? Math.floor(y + 0.02) + 1 : Math.ceil(y - 0.02) - 1) * paso; /* siempre queda una casa completa a la izquierda */
      if (quieto) { x = a; pintar(); } else viaje = { d: a - x, e: 0, t0: performance.now() };
    });
  });

  /* ---------- 2. Tablero de combos ---------- */
  const combos = [...document.querySelectorAll('.combo')], fotos = [...document.querySelectorAll('.afiche')];
  const Combos = window.Combos = {
    marca(k) { combos.forEach((c, i) => { c.classList.toggle('on', i === k); c.querySelector('[data-servir]').setAttribute('aria-expanded', i === k); }); fotos.forEach((f, i) => f.classList.toggle('on', i === k)); },
    alTocar: null,
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-servir]'); if (b) (Combos.alTocar || Combos.marca)(+b.dataset.servir); });

  /* ---------- 3. Reels: se bajan al acercarse y solo corren mientras se ven ---------- */
  if (!quieto && !navigator.connection?.saveData) {
    const ojo = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting }) => {
      if (!isIntersecting) return v.pause();
      if (!v.src) v.src = v.dataset.src;
      v.play().catch(() => {});
    }), { rootMargin: '15% 0px' });
    document.querySelectorAll('.reel video').forEach(v => ojo.observe(v));
  }
})();
