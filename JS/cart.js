/* Carrito compartido (todas las páginas). Guarda en localStorage 'palfilo-cart' (lee el viejo
   'taz-cart' si existe), así el pedido se mantiene al cambiar de página.
   Uso: Cart.add({name, lines:[...], unit, q}).  Cart.vaciar()  Cart.abrir(true|false)
   Cart.lleva() da una copia de lo que hay y Cart.poner([...]) lo cambia todo (lo usa el asistente).
   Lo de adentro del cajón (#cart) se arma aquí. "Ir a pagar" abre JS/checkout.js. */
window.Cart = (() => {
  const $ = s => document.querySelector(s), fmt = n => '$' + n.toFixed(2), en = document.documentElement.lang === 'en', tx = (es, i) => en ? i : es;
  const IMG = new URL('../IMG/', document.currentScript.src).href, NUBE = 'https://d2ol7oe51mr4n9.cloudfront.net/user_3O5JYrC8dETzxDj2P7PF1ITkvZV/', PAG = new URL('../Pages/', document.currentScript.src).href;
  /* foto de cada línea: gana la primera que aparezca en el nombre o en lo que trae.
     Las latas usan la hoja de fotos de .beb (Styles/palfilo.css) */
  const FOTOS = [[/hawaiana/i, IMG + 'Pizzas/hawaiana.webp'], [/ay dios/i, IMG + 'Pizzas/ay-dios-mio.webp'], [/tropical/i, IMG + 'Pizzas/tropical.webp'], [/pizza.*californiana/i, IMG + 'Pizzas/californiana.webp'], [/pizza.*4k/i, IMG + 'Pizzas/la-4k.webp'], [/pizza.*camarones/i, IMG + 'Pizzas/camarones.webp'], [/pizza|masa/i, IMG + 'Pizzas/base-queso.webp'],
    [/coca/i, 'beb beb--coca', 1], [/pepsi/i, 'beb beb--pepsi', 1], [/sprite/i, 'beb beb--sprite', 1], [/mazorca/i, NUBE + '7a76f392-773a-4640-916f-1bf6a98619b3.webp'], [/rebos/i, NUBE + '2f5d45ce-a23c-4ddd-b6ab-af39c92277f9.webp'], [/./, NUBE + '07e83051-a8df-4ef5-9a30-4d679d1c4bf6.webp']];
  const foto = it => { const t = it.name + ' ' + it.lines.join(' '); return FOTOS.find(f => f[0].test(t)); };
  /* para ofrecer cuando el pedido no lleva bebida: los mismos precios de Pages/bebidas.html */
  const LATAS = [['Coca-Cola', 2.5], ['Pepsi', 2.5], ['Sprite', 2.5]];

  let cart = [];
  try { cart = JSON.parse(localStorage.getItem('palfilo-cart') || localStorage.getItem('taz-cart') || '[]'); } catch (e) {}
  if (!Array.isArray(cart)) cart = [];
  const save = () => { try { localStorage.setItem('palfilo-cart', JSON.stringify(cart)); } catch (e) {} };

  const caja = $('#cart'), velo = $('#ov'), btn = $('#openCart'), aviso = $('#toast');
  caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true'); caja.setAttribute('aria-label', tx('Tu pedido', 'Your order'));
  caja.innerHTML = `
    <div class="cajon__cab"><h2 class="plana">${tx('Tu pedido', 'Your order')}</h2><button class="cajon__x" id="closeCart" type="button" aria-label="${tx('Cerrar', 'Close')}"></button></div>
    <div class="cajon__items"><ul id="items" role="list"></ul>
      <div class="cajon__latas" id="latas"><h3>${tx('¿Y de tomar?', 'Something to drink?')}</h3><div>${LATAS.map(([n, p], i) => `<button type="button" data-lata="${i}"><i class="${foto({ name: n, lines: [] })[1]}"></i><b>${n}</b><span>+${fmt(p)}</span></button>`).join('')}</div></div>
      <div class="cajon__vacio" id="empty"><p class="plana">${tx('Aquí no hay nada… todavía', 'Nothing here… yet')}</p><p>${tx('Escoge por dónde empezar.', 'Pick where to start.')}</p><a class="btn btn--primario" href="${PAG}salchipapas.html">${tx('Salchicosteñas', 'Loaded fries')}</a><a class="btn btn--secundario" href="${PAG}pizza.html">Pizza</a><a class="btn btn--secundario" href="${PAG}mazorcada.html">Mazorcada</a></div>
    </div>
    <div class="cajon__pie"><div class="cajon__total"><span>Total</span><b id="ctot">$0.00</b></div><button class="btn btn--primario btn--grande" id="send" type="button">${tx('Ir a pagar', 'Checkout')}</button><button class="btn-texto" type="button" data-seguir>${tx('Seguir pidiendo', 'Keep ordering')}</button></div>`;
  const items = $('#items');
  const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };

  /* papelillo de Carnaval: sale de la mochila cada vez que entra algo al pedido */
  function papelillo(de) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = de.getBoundingClientRect(), x = r.left + r.width * 0.3, y = r.top + r.height * 0.6, C = ['#FF2440', '#00B9FF', '#7CFF6B', '#FFB700', '#FFF1DC'];
    for (let i = 0; i < 26; i++) {
      const p = el('i', 'papelillo'), dx = (Math.random() - 0.6) * 260, sube = 20 + Math.random() * 50, cae = 120 + Math.random() * 190, g = Math.random() * 900 - 450;
      p.style.background = C[i % C.length]; document.body.append(p);
      p.animate([{ transform: `translate(${x}px,${y}px) scale(0.4)`, opacity: 1 }, { transform: `translate(${x + dx * 0.6}px,${y - sube}px) rotate(${g * 0.4}deg)`, opacity: 1, offset: 0.25, easing: 'ease-in' }, { transform: `translate(${x + dx}px,${y + cae}px) rotate(${g}deg) scaleX(0.4)`, opacity: 0 }], { duration: 1100 + Math.random() * 700, easing: 'ease-out' }).onfinish = () => p.remove();
    }
  }
  let primera = true;
  function draw() {
    const n = cart.reduce((t, i) => t + i.q, 0), tot = cart.reduce((t, i) => t + i.q * i.unit, 0), antes = +($('#cnt').textContent || 0);
    $('#cnt').textContent = n; btn.classList.toggle('lleno', n > 0);
    if (n > antes && !primera) { btn.classList.remove('brinca'); void btn.offsetWidth; btn.classList.add('brinca'); papelillo(btn); } primera = false;
    $('#ctot').textContent = fmt(tot); const ct = $('#cntTot'); if (ct) ct.textContent = fmt(tot);
    items.replaceChildren(...cart.map((it, i) => {
      const li = el('li', 'pedido'), f = foto(it), im = f[2] ? el('i', f[1]) : new Image(); if (!f[2]) { im.src = f[1]; im.alt = ''; } im.classList.add('pedido__foto', f[2] ? 'alta' : 'plato');
      const d = el('div', 'pedido__tx'); d.append(el('b', '', it.name)); const lineas = it.lines.filter(l => !/^(Bebida|Sin extras)$/.test(l)); if (lineas.length) d.append(el('p', '', lineas.join(' · ')));
      const m = el('div', 'contador');
      const b = (dd, s, l) => { const x = el('button', s === '' ? 'basura' : '', s); x.type = 'button'; x.dataset.c = dd; x.dataset.i = i; x.setAttribute('aria-label', l + ' ' + it.name); return x; };
      m.append(it.q > 1 ? b(-1, '−', tx('Uno menos:', 'One less:')) : b('del', '', tx('Quitar', 'Remove')), el('span', '', it.q), b(1, '+', tx('Uno más:', 'One more:')));
      const pie = el('div', 'pedido__pie'); pie.append(m, el('strong', 'plana', fmt(it.unit * it.q)));
      d.append(pie); li.append(im, d); return li;
    }));
    $('#empty').hidden = n > 0; caja.querySelector('.cajon__pie').hidden = !n;
    $('#latas').hidden = !n || cart.some(it => /coca|pepsi|sprite/i.test(it.name + it.lines.join(' ')));
  }
  function abrir(o) {
    caja.classList.toggle('on', o); velo.classList.toggle('on', o); document.documentElement.classList.toggle('cajon-abierto', o);
    if (o) { aviso.classList.remove('on'); $('#closeCart').focus({ preventScroll: true }); } else if (caja.contains(document.activeElement)) btn.focus({ preventScroll: true });
  }
  btn.onclick = () => abrir(true); velo.onclick = () => abrir(false);
  addEventListener('keydown', e => {
    if (!caja.classList.contains('on') || document.querySelector('dialog[open]')) return;
    if (e.key === 'Escape') return abrir(false);
    if (e.key !== 'Tab') return;
    const f = [...caja.querySelectorAll('button, a[href]')].filter(x => x.offsetParent), a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  });

  let reloj = 0;
  /* aviso de abajo, con un botón que hace algo (ver el pedido o deshacer) */
  function avisar(texto, boton, hacer) {
    const b = el('button', '', boton); b.type = 'button'; b.onclick = () => { aviso.classList.remove('on'); hacer(); };
    aviso.replaceChildren(el('span', '', texto), b); aviso.classList.add('on'); clearTimeout(reloj); reloj = setTimeout(() => aviso.classList.remove('on'), 4200);
  }
  const mismo = (a, b) => a.name === b.name && a.unit === b.unit && a.lines.join('|') === b.lines.join('|');
  function meter(it) { const ya = cart.find(x => mismo(x, it)); if (ya) ya.q += it.q; else cart.push(it); save(); draw(); }

  caja.addEventListener('click', e => {
    if (e.target.closest('#closeCart, [data-seguir]')) return abrir(false);
    if (e.target.closest('#send')) return void window.Checkout?.open(cart);
    const l = e.target.closest('[data-lata]'); if (l) { const [n, p] = LATAS[+l.dataset.lata]; return meter({ name: n + ' Personal (lata)', lines: ['Bebida'], unit: p, q: 1 }); }
    const c = e.target.closest('[data-c]'); if (!c) return;
    const i = +c.dataset.i, d = c.dataset.c;
    if (d === 'del') { const [fuera] = cart.splice(i, 1); avisar(tx('Quitaste ', 'Removed ') + fuera.name, tx('Deshacer', 'Undo'), () => { cart.splice(i, 0, fuera); save(); draw(); }); }
    else cart[i].q = Math.max(1, cart[i].q + +d);
    save(); draw();
    /* el foco se queda en el mismo botón después de repintar */
    (items.children[i]?.querySelector(`[data-c="${d}"]`) || items.children[i]?.querySelector('[data-c]') || $('#closeCart')).focus({ preventScroll: true });
  });
  draw();
  return { abrir, lleva: () => cart.map(i => ({ ...i })), poner(L) { cart.splice(0, cart.length, ...L); save(); draw(); }, vaciar() { cart.length = 0; save(); draw(); }, add(it) { meter(it); avisar(it.name + tx(' va en tu pedido', ' is in your order'), tx('Ver pedido', 'View order'), () => abrir(true)); } };
})();
