/* Halar para recargar (celular y tableta): arriba del todo, al deslizar hacia abajo sale una
   pizza que gira con el dedo; si se hala lo suficiente, al soltar se recarga la página. */
(() => {
  const META = 90; /* px que hay que halar */
  const guion = document.currentScript.src, en = document.documentElement.lang === 'en';
  let y0 = null, d = 0, el = null;
  const crear = () => {
    el = document.createElement('div'); el.className = 'recarga'; el.setAttribute('role', 'status');
    const i = new Image(); i.src = new URL('../IMG/Pizzas/hawaiana.webp?v=82', guion); i.alt = '';
    el.append(i, document.createElement('span')); document.body.append(el);
  };
  const poner = (px, suelta) => {
    el.classList.toggle('suelta', !!suelta);
    el.style.setProperty('--y', px + 'px'); el.style.setProperty('--g', px * 3.2 + 'deg');
    el.lastChild.textContent = d >= META ? (en ? 'Release to reload' : 'Suelta para recargar') : (en ? 'Pull to reload' : 'Hala para recargar');
    el.classList.toggle('lista', d >= META);
  };
  addEventListener('touchstart', e => {
    y0 = scrollY <= 0 && e.touches.length === 1 && !e.target.closest('dialog, .cajon, input') && !document.querySelector('dialog[open], .cajon.on') ? e.touches[0].clientY : null; d = 0;
  }, { passive: true });
  addEventListener('touchmove', e => {
    if (y0 === null) return;
    d = (e.touches[0].clientY - y0) * 0.55; /* resistencia */
    if (d <= 0 || scrollY > 0) { if (el) poner(0, true); y0 = null; return; }
    if (d < 6) return;
    if (e.cancelable) e.preventDefault();
    if (!el) crear();
    poner(Math.min(d, META + 30));
  }, { passive: false });
  const fin = ok => {
    if (y0 === null) return; y0 = null; if (!el) return;
    if (ok && d >= META) { poner(META, true); el.classList.add('girando'); el.lastChild.textContent = en ? 'Reloading' : 'Recargando'; setTimeout(() => location.reload(), 450); }
    else { d = 0; poner(0, true); }
  };
  addEventListener('touchend', () => fin(true)); addEventListener('touchcancel', () => fin(false));
})();
