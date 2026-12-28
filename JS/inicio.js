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

  /* Menú de neón: se enciende el que señalas; mientras nadie toca, va pasando solo */
  const neon = [...document.querySelectorAll('.neon')], dib = [...document.querySelectorAll('.neones__aviso img')];
  let k = 0, reloj;
  const prender = i => { k = i; neon.forEach((n, j) => n.classList.toggle('on', j === i)); dib.forEach((d, j) => d.classList.toggle('on', j === i)); };
  const parar = () => clearInterval(reloj);
  neon.forEach((n, i) => ['pointerenter', 'focus'].forEach(ev => n.addEventListener(ev, () => { parar(); if (i !== k) prender(i); })));
  const lista = document.querySelector('.neones');
  if (lista && !quieto) {
    const andar = () => { parar(); reloj = setInterval(() => prender((k + 1) % neon.length), 2800); }; /* 2800 = pausa entre nombres */
    lista.addEventListener('pointerleave', andar);
    new IntersectionObserver(([e]) => (e.isIntersecting ? andar() : parar()), { threshold: 0.3 }).observe(lista);
  }

  /* Combos: la respuesta cambia la mesa */
  const gente = [...document.querySelectorAll('[data-mesa]')], serv = [...document.querySelectorAll('.servido')];
  const servir = i => {
    gente.forEach((b, j) => b.setAttribute('aria-pressed', j === i));
    serv.forEach((s, j) => { s.classList.toggle('on', j === i); s.inert = j !== i; });
    if (quieto) return;
    const s = serv[i], suave = 'cubic-bezier(0.2, 0.9, 0.25, 1)';
    s.querySelector('.servido__pizza').animate([{ transform: 'scale(1.5) rotate(-150deg)', opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: 'none' }], { duration: 800, easing: suave });
    s.querySelectorAll('.servido__bebida').forEach((b, q) => b.animate([{ transform: 'translateY(-90vh)' }, { transform: 'translateY(0)', offset: 0.6 }, { transform: 'translateY(-7%)', offset: 0.78 }, { transform: 'none' }], { duration: 800, delay: 320 + q * 110, easing: 'ease-in', fill: 'backwards' }));
    s.querySelector('.servido__precio').animate([{ transform: 'scale(0.6)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: 0.7 }, { transform: 'none' }], { duration: 420, delay: 420, fill: 'backwards' });
  };
  gente.forEach((b, i) => b.addEventListener('click', () => { if (b.getAttribute('aria-pressed') !== 'true') servir(i); }));
})();
