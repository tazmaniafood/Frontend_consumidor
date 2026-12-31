/* Tablero de combos y videos del mosaico y del catering.
   Va antes de JS/escenas.js. Con "movimiento reducido" nada se mueve solo. */
(() => {
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. Tablero de combos ---------- */
  const combos = [...document.querySelectorAll('.combo')], fotos = [...document.querySelectorAll('.afiche')];
  const Combos = window.Combos = {
    marca(k) { combos.forEach((c, i) => { c.classList.toggle('on', i === k); c.querySelector('[data-servir]').setAttribute('aria-expanded', i === k); }); fotos.forEach((f, i) => f.classList.toggle('on', i === k)); },
    alTocar: null,
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-servir]'); if (b) (Combos.alTocar || Combos.marca)(+b.dataset.servir); });

  /* ---------- 2. Videos: se bajan al acercarse y solo corren los que más se ven ----------
     Cada cuadro tiene su propio archivo corto: así repite solo, sin saltar dentro de uno largo. */
  if (!quieto && !navigator.connection?.saveData) {
    const TOPE = matchMedia('(max-width: 899px)').matches ? 2 : 4; /* cuántos a la vez */
    const trae = v => { if (!v.src) { v.loop = true; v.preload = 'auto'; v.src = v.dataset.src; } };
    /* arrancan de a uno, con un respiro entre ellos, para que no se junten y la página no se frene */
    let ultimo = 0; const arranca = v => { const t = Math.max(0, ultimo + 220 - performance.now()); ultimo = performance.now() + t; setTimeout(() => { if (corren.includes(v)) v.play().catch(() => {}); }, t); };
    let corren = [];
    const seVe = new Map(), reparte = () => {
      const orden = [...seVe].filter(([, r]) => r > 0.3).sort((a, b) => b[1] - a[1]).map(([v]) => v); corren = orden.slice(0, TOPE);
      seVe.forEach((_, v) => { if (corren.includes(v)) { trae(v); if (v.paused) arranca(v); } else if (v.src && !v.paused) v.pause(); });
    };
    /* preparar un video cuesta: se hace cuando el scroll descansa, nunca mientras la página se mueve. Mientras tanto
       se ve su foto. Los que salen de la pantalla sí se pausan de una vez. */
    let quieta = 0; const despues = () => { clearTimeout(quieta); quieta = setTimeout(reparte, 170); };
    addEventListener('scroll', despues, { passive: true });
    const ojo = new IntersectionObserver(es => { es.forEach(e => { seVe.set(e.target, e.intersectionRatio); if (!e.isIntersecting && e.target.src) e.target.pause(); }); despues(); }, { threshold: [0, 0.31, 0.6, 0.9] });
    document.querySelectorAll('video[data-src]').forEach(v => { ojo.observe(v); });
  }
})();
