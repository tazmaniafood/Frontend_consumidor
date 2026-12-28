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

  /* ---------- 2. Videos: se bajan al acercarse y solo corren mientras se ven ----------
     data-de / data-a (segundos): varios cuadros comparten un mismo archivo y cada uno repite
     solo su pedazo. */
  if (!quieto && !navigator.connection?.saveData) {
    const ojo = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting }) => {
      if (!isIntersecting) return v.src && v.pause();
      if (!v.src) {
        const de = +v.dataset.de || 0, a = +v.dataset.a || 0; v.src = v.dataset.src; if (!a) v.loop = true;
        else {
          v.addEventListener('loadedmetadata', () => { v.currentTime = de; });
          const vuelve = () => { if (v.currentTime >= a || v.currentTime < de - 0.1) { v.currentTime = de; v.play().catch(() => {}); } };
          if ('requestVideoFrameCallback' in v) { const paso = () => { vuelve(); v.requestVideoFrameCallback(paso); }; v.requestVideoFrameCallback(paso); } else v.addEventListener('timeupdate', vuelve);
          v.addEventListener('ended', vuelve);
        }
      }
      v.play().catch(() => {});
    }), { rootMargin: '15% 0px' });
    document.querySelectorAll('video[data-src]').forEach(v => ojo.observe(v));
  }
})();
