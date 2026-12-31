/* El teclado del celular. Android encoge la página y el iPhone la deja igual y la corre: aquí se mide lo que
   de verdad se ve (visualViewport) y se avisa con html.con-teclado, --vv-alto y --vv-top (los usan los formularios
   y las barras fijas en palfilo.css). El campo donde se escribe siempre queda a la vista, y la página solo se mueve
   si hace falta. El chat tiene su propio manejo (JS/asistente.js). */
(() => {
  const vv = window.visualViewport, html = document.documentElement; if (!vv || !matchMedia('(pointer: coarse)').matches) return;
  const campo = e => e && e.matches && e.matches('textarea, input:not([type="radio"]):not([type="checkbox"]):not([type="range"]):not([type="hidden"]):not([type="button"]):not([type="submit"])') && !e.closest('.chat__pie, .chat form') ? e : null;
  let ancho = innerWidth, lleno = vv.height, espera = 0;
  function mide() {
    if (vv.scale > 1.05) return; /* con zoom de los dedos no se toca nada */
    if (innerWidth !== ancho) { ancho = innerWidth; lleno = 0; }
    const e = campo(document.activeElement); lleno = Math.max(lleno, vv.height);
    html.style.setProperty('--vv-alto', vv.height + 'px'); html.style.setProperty('--vv-top', Math.max(0, vv.offsetTop) + 'px');
    html.classList.toggle('con-teclado', !!e && lleno - vv.height > 140);
  }
  /* la caja que se desliza: el formulario del pedido, una ventana o la página entera */
  const caja = e => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (p.scrollHeight > p.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(p).overflowY)) return p; return null; };
  function muestra() {
    const e = campo(document.activeElement); if (!e || !html.classList.contains('con-teclado')) return;
    const c = caja(e), r = (e.closest('.ck-in, label') || e).getBoundingClientRect(), k = c && c.getBoundingClientRect(), carpa = !c && document.querySelector('.carpa');
    const techo = Math.max(vv.offsetTop + (carpa ? Math.max(0, carpa.getBoundingClientRect().bottom - vv.offsetTop) : 0), k ? k.top : 0) + 10, piso = Math.min(vv.offsetTop + vv.height, k ? k.bottom : 1e9) - 14;
    const d = r.top < techo ? r.top - techo : r.bottom > piso ? Math.min(r.bottom - piso, r.top - techo) : 0;
    if (Math.abs(d) > 2) (c || window).scrollBy({ top: d, behavior: 'instant' });
  }
  const pide = () => { mide(); clearTimeout(espera); espera = setTimeout(() => { mide(); muestra(); }, 90); }; /* se acomoda una sola vez, cuando el teclado termina de subir */
  vv.addEventListener('resize', pide); vv.addEventListener('scroll', mide);
  document.addEventListener('focusin', e => { if (campo(e.target)) { pide(); setTimeout(muestra, 380); } });
  document.addEventListener('focusout', () => setTimeout(mide, 120));
  mide();
})();
