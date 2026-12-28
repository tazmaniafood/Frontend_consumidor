/* Inicio:
   - Los combos se agregan directo al carrito (la cantidad se cambia en el carrito).
   - En celular, la barra para el pulgar aparece cuando el botón de la portada sale de vista. */
(() => {
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-combo]');
    if (!b || !window.Cart) return;
    Cart.add({ name: b.dataset.combo, lines: b.dataset.lineas.split('|'), unit: +b.dataset.precio, q: 1 });
    b.classList.remove('rebota'); void b.offsetWidth; b.classList.add('rebota');
  });

  const cta = document.getElementById('pedirPortada'), barra = document.getElementById('barraPulgar');
  if (cta && barra && 'IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => barra.classList.toggle('on', !en.isIntersecting && en.boundingClientRect.top < 0)).observe(cta);
  }

  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Recomendados: avanza sola cada CADA ms mientras se ve. Si la persona la toca, manda ella y ya
     no se mueve sola. Con flechas, tocando un plato de los lados o deslizando el dedo. */
  const CADA = 4200, recos = [...document.querySelectorAll('.reco')], fichas = [...document.querySelectorAll('.ficha')], zona = document.querySelector('.recos');
  if (zona) {
    let frente = 0, reloj = null, manda = quieto, visto = false; const n = recos.length;
    const alFrente = k => {
      frente = (k + n) % n;
      recos.forEach((p, i) => { const d = (i - frente + n) % n; p.dataset.pos = d === n - 1 ? -1 : d; p.tabIndex = p.dataset.pos === '2' ? -1 : 0; });
      fichas.forEach((f, i) => { f.classList.toggle('on', i === frente); f.inert = i !== frente; });
      if (!quieto) recos[frente].querySelector('img').animate([{ transform: 'none' }, { transform: 'translateY(-7%) rotate(-2.5deg)', offset: 0.4 }, { transform: 'translateY(1%) scale(1.015, 0.985)', offset: 0.78 }, { transform: 'none' }], { duration: 760, easing: 'ease-in-out' });
    };
    const parar = () => { clearInterval(reloj); reloj = null; };
    const seguir = () => { parar(); if (!manda && visto && !document.hidden) reloj = setInterval(() => alFrente(frente + 1), CADA); };
    const mover = k => { manda = true; parar(); alFrente(k); };
    zona.addEventListener('click', e => {
      const f = e.target.closest('[data-mover]'), p = e.target.closest('.reco');
      if (f) mover(frente + +f.dataset.mover);
      else if (p) { const i = +p.dataset.reco; if (i === frente) fichas[i].querySelector('a').click(); else mover(i); }
    });
    zona.addEventListener('mouseenter', parar); zona.addEventListener('mouseleave', seguir);
    let x0 = 0, y0 = 0; zona.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    zona.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) mover(frente + (dx < 0 ? 1 : -1)); }, { passive: true });
    document.addEventListener('visibilitychange', seguir);
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { visto = e.isIntersecting; seguir(); }, { threshold: 0.45 }).observe(zona);
  }

  /* Conócenos: diccionario costeño. Para sumar una palabra, agrega una línea. */
  const en = document.documentElement.lang === 'en';
  const PALABRAS = [
    ['Filo', 'Hambre, pero de la brava.', 'Hunger. The serious kind.'],
    ['¡Eche!', 'Sirve para la sorpresa, la alegría y el reclamo.', 'Our “wow”, “come on” and “no way”, all in one.'],
    ['Rebosao', 'Tan lleno que se sale del plato. Así servimos.', 'So full it spills over. That’s how we serve.'],
    ['Cule', 'Mucho, muchísimo. “Cule filo”: un hambre tremenda.', 'A whole lot. “Cule filo” means starving.'],
    ['El parche', 'Tu gente, la de siempre.', 'Your crew, the usual suspects.'],
    ['Mi llave', 'Amigo del alma. Así te vamos a decir.', 'Close friend. That’s you, from now on.'],
  ];
  const pal = document.getElementById('palabra'), sig = document.getElementById('significa');
  let w = 0;
  document.getElementById('otraPalabra')?.addEventListener('click', () => {
    w = (w + 1) % PALABRAS.length; pal.textContent = PALABRAS[w][0]; sig.textContent = PALABRAS[w][en ? 2 : 1];
    if (!quieto) [pal, sig].forEach((x, i) => x.animate([{ transform: 'translateY(18px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: i * 60, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1)', fill: 'backwards' }));
  });
})();
