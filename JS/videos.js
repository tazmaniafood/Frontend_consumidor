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
    const seVe = new Map(), reparte = () => {
      const orden = [...seVe].filter(([, r]) => r > 0.3).sort((a, b) => b[1] - a[1]).map(([v]) => v), corren = orden.slice(0, TOPE);
      seVe.forEach((_, v) => { if (corren.includes(v)) { if (!v.src) { v.loop = true; v.src = v.dataset.src; } if (v.paused) v.play().catch(() => {}); } else if (v.src && !v.paused) v.pause(); });
    };
    const ojo = new IntersectionObserver(es => { es.forEach(e => seVe.set(e.target, e.intersectionRatio)); reparte(); }, { threshold: [0, 0.31, 0.6, 0.9] });
    document.querySelectorAll('video[data-src]').forEach(v => ojo.observe(v));
  }
})();
