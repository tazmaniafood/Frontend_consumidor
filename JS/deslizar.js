/* Toppings y salsas en fila que se arrastra (no infinita).
   - La pista "Desliza para ver más" avisa que se puede correr (sin animar la fila). */
(() => {
  /* las especialidades (.opts-base) también se arrastran en celular: se les pone su pista */
  document.querySelectorAll('.opts-base:not(.opts-cartel)').forEach(f => {
    if (f.nextElementSibling && f.nextElementSibling.classList.contains('pista-desliza')) return;
    const p = document.createElement('p'); p.className = 'pista-desliza'; p.setAttribute('aria-hidden', 'true');
    p.innerHTML = '<span class="es">Desliza para ver más</span><span class="en">Swipe for more</span>';
    f.after(p);
  });
  const filas = [...document.querySelectorAll('.opts-ex, .opts-base:not(.opts-cartel)')];
  /* marca de "se puede correr" y estado de los bordes */
  const estado = f => {
    const max = f.scrollWidth - f.clientWidth;
    f.classList.toggle('desliza', max > 4);
    f.classList.toggle('al-inicio', f.scrollLeft <= 4);
    f.classList.toggle('al-final', f.scrollLeft >= max - 4);
  };
  filas.forEach(f => { estado(f); f.addEventListener('scroll', () => estado(f), { passive: true }); });
  /* también cuando la fila se abre, porque escondida no tiene ancho */
  const ojo = new ResizeObserver(es => es.forEach(e => estado(e.target))); filas.forEach(f => ojo.observe(f));
})();
