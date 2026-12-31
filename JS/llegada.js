/* Llegada del plato (pizza, salchicosteña y mazorcada): la foto sale solo cuando ya está lista y el
   telón va subiendo, y se asienta suave, sin rebote. Al cambiar de especialidad, la de antes se
   apaga y entra la nueva. La caja arranca escondida con la clase .por-llegar (constructor.css).
   Llegada(caja, img, src, alt) */
const Llegada = (() => {
  const PRIMERA = 850, CAMBIO = 460, SALE = 140; /* milisegundos */
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, html = document.documentElement;
  const abajo = () => html.classList.contains('telon') && !html.classList.contains('telon-sube');
  const telon = () => new Promise(r => {
    if (!abajo()) return r();
    const o = new MutationObserver(() => { if (abajo()) return; o.disconnect(); setTimeout(r, 380); }); o.observe(html, { attributes: true, attributeFilter: ['class'] });
  });
  const mueve = (caja, k, o) => { const a = caja.animate(k, o); a.id = 'llegada'; return a; };
  let turno = 0;
  const llega = async (caja, img, src, alt) => {
    const yo = ++turno, primera = caja.classList.contains('por-llegar'), lista = new Image();
    if (img.crossOrigin) lista.crossOrigin = img.crossOrigin; lista.src = src;
    await Promise.race([lista.decode().catch(() => {}), new Promise(r => setTimeout(r, 6000))]); if (yo !== turno) return;
    if (primera) await telon(); else if (!quieto) await mueve(caja, [{ opacity: 1, scale: 1 }, { opacity: 0, scale: 0.97 }], { duration: SALE, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
    if (yo !== turno) return;
    if (img.getAttribute('src') !== src) img.src = src; img.alt = alt;
    await img.decode().catch(() => {}); if (yo !== turno) return;
    const t = getComputedStyle(caja).translate, [x, y = '0px'] = t === 'none' ? ['0px'] : t.split(' ');
    if (!quieto) mueve(caja, [{ opacity: 0, scale: primera ? 0.9 : 0.95, translate: `${x} calc(${y} + ${primera ? 28 : 12}px)` }, { opacity: 1, offset: 0.55 }, { opacity: 1, scale: 1, translate: `${x} ${y}` }], { duration: primera ? PRIMERA : CAMBIO, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
    caja.classList.remove('por-llegar');
    caja.getAnimations().filter(a => a.id === 'llegada' && a.effect.getTiming().fill === 'forwards').forEach(a => a.cancel());
  };
  /* baja las demás fotos una por una, sin prisa, para que al tocarlas ya estén */
  llega.luego = (fotos, cors) => {
    if (navigator.connection?.saveData) return;
    const cola = [...new Set(fotos.filter(Boolean))], otra = () => { const f = cola.shift(); if (!f) return; const im = new Image(); if (cors) im.crossOrigin = cors; im.fetchPriority = 'low'; im.onload = im.onerror = () => setTimeout(otra, 150); im.src = f; };
    const ya = () => setTimeout(otra, 2500); document.readyState === 'complete' ? ya() : addEventListener('load', ya, { once: true });
  };
  return llega;
})();
