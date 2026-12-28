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

  /* Combos: cuando la mesa aparece, llega la pizza girando y caen las bebidas, puesto por puesto.
     El filómetro llama a uno con PaloFilo.sirve(n) para señalarlo. */
  const puestos = [...document.querySelectorAll('.puesto')], suave = 'cubic-bezier(0.2, 0.9, 0.25, 1)';
  const servir = (p, espera = 0) => {
    if (quieto) return;
    p.querySelector('.puesto__pizza').animate([{ transform: 'translateY(-60vh)', opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: 'none' }], { duration: 620, delay: espera, easing: suave, fill: 'backwards' });
    p.querySelector('.puesto__pizza img').animate([{ transform: 'rotate(-160deg)' }, { transform: 'none' }], { duration: 950, delay: espera, easing: suave, fill: 'backwards' });
    p.querySelectorAll('.beb').forEach((b, q) => b.animate([{ transform: 'translateY(-90vh)' }, { transform: 'translateY(0)', offset: 0.6 }, { transform: 'translateY(-7%)', offset: 0.78 }, { transform: 'none' }], { duration: 720, delay: espera + 300 + q * 110, easing: 'ease-in', fill: 'backwards' }));
  };
  if (puestos.length && 'IntersectionObserver' in window) {
    const vio = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; vio.unobserve(e.target); servir(e.target, innerWidth > 899 ? puestos.indexOf(e.target) * 170 : 0); }), { threshold: 0.35 });
    puestos.forEach(p => vio.observe(p));
  }
  window.PaloFilo = { sirve: n => { const p = puestos[n]; if (!p) return; if (innerWidth < 900) p.scrollIntoView({ block: 'center' }); servir(p, 250); } };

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
