/* Español / inglés.
   - El botón ES | EN de la carpa guarda la elección ('palfilo-idioma') y recarga la página.
     Sin elección, manda el idioma del navegador (ver el script del <head>).
   - Los textos fijos van en pareja en el HTML: <span class="es"> y <span class="en">.
   - Lo que arman los otros scripts (toppings, resumen, carrito) se traduce aquí, solo a la
     vista: los datos siguen en español, así el pedido llega a la cocina en español.
   REGLA DE MARCA: los nombres costeños (salchicosteña, mazorcada, La Rebosá, filo, bocadillo…)
   no se traducen nunca; si hace falta, llevan la explicación al lado. */
(() => {
  const en = document.documentElement.lang === 'en';
  document.querySelectorAll('[data-idioma]').forEach(b => {
    b.setAttribute('aria-pressed', b.dataset.idioma === (en ? 'en' : 'es'));
    b.addEventListener('click', () => {
      if (b.getAttribute('aria-pressed') === 'true') return;
      try { localStorage.setItem('palfilo-idioma', b.dataset.idioma); } catch (e) {}
      const u = new URL(location.href); u.searchParams.delete('lang');
      try { if (!localStorage.getItem('palfilo-idioma')) throw 0; } catch (e) { u.searchParams.set('lang', b.dataset.idioma); }
      if (u.href === location.href) location.reload(); else location.replace(u.href);
    });
  });
  /* los enlaces al asistente llegan en el mismo idioma */
  document.querySelectorAll('[data-asistente]').forEach(a => { a.href += '?lang=' + document.documentElement.lang; });
  /* celular: la sección actual siempre a la vista en el menú que corre */
  const menu = document.querySelector('.menu'), aqui = menu?.querySelector('[aria-current="page"]');
  if (menu) { const fin = () => menu.classList.toggle('al-final', menu.scrollLeft + menu.clientWidth > menu.scrollWidth - 6); if (aqui) menu.scrollLeft = aqui.offsetLeft - (menu.clientWidth - aqui.offsetWidth) / 2; menu.addEventListener('scroll', fin, { passive: true }); addEventListener('resize', fin); fin(); }
  if (!en) return;

  const D = {
    /* armadores */
    'Especialidad': 'Pick your special', 'Toppings extra': 'Extra toppings', 'A la mano': 'Pick your toppings', 'Proteínas': 'Proteins', 'Vegetales': 'Veggies & fruit', 'De la casa': 'House sauces', 'Tradicionales': 'Classic sauces', 'Pa’l Filo, rosada, verde y tocino': 'Pa’l Filo, pink, green and bacon', 'Tomate, BBQ y chile': 'Ketchup, BBQ and chile', 'Carnes, mariscos y queso': 'Meats, shrimp and cheese', 'Verduras y frutas': 'Vegetables and fruit',
    '‹ Volver': '‹ Back', 'Ingredientes': 'What’s in it', 'Ocultar': 'Hide', 'Muy pronto': 'Coming soon', 'Agregar al carrito': 'Add to order', 'Agregar': 'Add', 'Limpiar todo': 'Clear all', 'Sin extras': 'No extras', '¡Nueva!': 'New!', 'Entera': 'Whole', '1 sabor': '1 flavor', 'Mitad y mitad': 'Half and half', '2 sabores': '2 flavors', 'Familiar': 'Family', 'Borde': 'Crust', 'Normal': 'Classic', 'Bocadillo': 'Bocadillo (guava)', 'Queso': 'Cheese', 'Pizza a tu gusto': 'Build your own pizza',
    'Yo solo': 'Just me', 'Somos dos': 'Two of us', 'Todo el parche': 'The whole parche', 'Pizza personalizada': 'Your own pizza', 'A tu gusto': 'Your way', 'Tu pizza lleva:': 'On your pizza:', 'Solo masa y queso': 'Just dough and cheese', 'Solo masa y queso. Toca los ingredientes para ponérselos.': 'Just dough and cheese. Tap the toppings to add them.', '¿Cuál?': 'Which?', 'Se agregan a tu pedido': 'Added to your order', 'Todos los ingredientes, listos para tu pizza': 'Every topping, ready for your pizza', 'Ingredientes para esta parte': 'Toppings for this part', 'Solo para esta parte': 'For this part only',
    'Empieza con una pizza en blanco (masa y queso) y ponle todos los ingredientes que quieras.': 'Start with a blank pizza (dough and cheese) and pile on whatever you like.',
    /* ingredientes */
    'Papas': 'Fries', 'Salchicha': 'Sausage', 'Pollo': 'Chicken', 'Carne': 'Beef', 'Carne de res': 'Beef', 'Carne y pollo picado': 'Chopped beef and chicken', 'Maíz': 'Corn', 'Lechuga': 'Lettuce', 'Salsa aparte': 'Sauce on the side', 'Camarones': 'Shrimp', 'Tocineta': 'Bacon', 'Tocino': 'Bacon', 'Piña': 'Pineapple', 'Queso rayado': 'Shredded cheese', 'Queso extra': 'Extra cheese', 'Extra queso': 'Extra cheese', 'Jamón': 'Ham', 'Jamón (opcional cerezas)': 'Ham (cherries optional)', 'Cereza': 'Cherries', 'Durazno': 'Peach', 'Salsa de la casa': 'House sauce', 'Pollo desmechado': 'Shredded chicken', 'Carne desmechada': 'Shredded beef', 'Carne molida': 'Ground beef', 'Champiñones': 'Mushrooms', 'Cebolla': 'Onion', 'Pimentón': 'Bell pepper', 'Pimiento': 'Bell pepper', 'Pimentón rojo y verde': 'Red and green pepper', 'Tomate': 'Tomato', 'Papa ripio': 'Papa ripio (crispy potato sticks)',
    'Salsa rosada': 'Pink sauce', 'Salsa verde': 'Green sauce', 'Salsa de tocino': 'Bacon sauce', 'Salsa Pa\'l Filo': 'Pa’l Filo sauce', 'Salsa Pa’l Filo': 'Pa’l Filo sauce', 'Salsa de tomate': 'Ketchup', 'Salsa BBQ': 'BBQ sauce', 'Salsa de chile': 'Chile sauce',
    /* bebidas */
    'Refresco de lima-limón': 'Lemon-lime soda', 'Refresco de cola': 'Cola', 'Refresco de cola original': 'The original cola', 'Botella': 'Bottle', 'Bebida': 'Drink', 'Bien frías, para acompañar tu pizza, tu salchicosteña o tu mazorcada.': 'Ice-cold, to go with your pizza, your salchicosteña or your mazorcada.',
  };
  const min = {}; Object.keys(D).forEach(k => { min[k.toLowerCase()] = D[k]; });
  const lista = s => s.split(', ').map(x => { const m = x.match(/^(.*?)( x\d+| ✕)?$/); return (D[m[1]] || min[m[1].toLowerCase()] || porRegla(m[1])) + (m[2] || ''); }).join(', ');
  const parte = (a, n) => (/mitad/i.test(a) ? 'Half ' : 'Quarter ') + n;
  const REGLAS = [
    [/^Agregar · (.+)$/, m => 'Add · ' + m[1]], [/^(Extra|Salsas|Con|Ingredientes): (.+)$/, m => ({ Extra: 'Extra: ', Salsas: 'Sauces: ', Con: 'With: ', Ingredientes: 'Toppings: ' })[m[1]] + lista(m[2])], [/^Borde de (.+)$/i, m => lista(m[1]) + ' crust'], [/^Elige el sabor de la parte (\d)$/, m => 'Pick the flavor for part ' + m[1]],
    [/^(Mitad|Cuarto) (\d) lleva:$/, m => 'On ' + parte(m[1], m[2]).toLowerCase() + ':'], [/^(Mitad|Cuarto) (\d) a tu gusto$/, m => parte(m[1], m[2]) + ', your way'], [/^(mitad|cuarto) (\d)$/i, m => parte(m[1], m[2])], [/^Sabor de(?:l| la) (mitad|cuarto) (\d)$/, m => 'Flavor for ' + parte(m[1], m[2]).toLowerCase()], [/^Especialidad (\d)$/, m => 'No. ' + m[1]],
    [/^(\d+) ([^,]+) en lata$/, m => m[1] + ' cans of ' + m[2]], [/^([^,]+) en lata$/, m => 'Can of ' + m[1]], [/^(.+) Personal \(lata\)$/, m => m[1] + ' (can)'], [/^(Pizza [^,]+) Familiar$/, m => m[1] + ' (family)'], [/^(.+) va en tu pedido$/, m => m[1] + ' is in your order'], [/^(.+) ✕$/, m => lista(m[1]) + ' ✕'],
  ];
  const porRegla = t => { for (const [r, f] of REGLAS) { const m = t.match(r); if (m) return f(m); } return t; };
  function tr(t) {
    if (D[t]) return D[t];
    if (t.includes(' · ') && !t.startsWith('Agregar')) return t.split(' · ').map(tr).join(' · ');
    for (const [r, f] of REGLAS) { const m = t.match(r); if (m) return f(m); }
    return t.includes(', ') ? lista(t) : t;
  }
  /* lo que leen los lectores de pantalla y los títulos de la pestaña */
  const A = { 'Pa\'l Filo, ir al inicio': 'Pa\'l Filo, home', 'Menú': 'Menu', 'Pedir': 'Order', 'Tu plato': 'Your plate', '¿Cómo quieres tu pizza?': 'How do you want your pizza?', 'Una unidad menos': 'One less', 'Una unidad más': 'One more', 'Uno menos': 'One less', 'Uno más': 'One more', 'Pausar': 'Pause', 'Palabra anterior': 'Previous word', 'Palabra siguiente': 'Next word', 'Carrito / Cart': 'Your order', 'Idioma / Language': 'Language', 'Reiniciar / Restart': 'Restart', 'Asistente / Chat': 'Chat assistant', 'Asistente: pide o pregunta por chat / Chat assistant': 'Chat assistant: order or ask' };
  const AR = [[/^Tamaño de (.+)$/, '$1 size'], [/^Menos (.+)$/, 'Less $1'], [/^Más (.+)$/, 'More $1'], [/^(.+) Personal \(lata\)$/, '$1, can'], [/^(.+) Botella(.*)$/, '$1 bottle$2']];
  const rotulo = e => ['aria-label', 'title'].forEach(a => { const v = e.getAttribute(a); if (!v || e.lang === 'es') return; let x = A[v]; if (!x && /^Quitar /.test(v)) x = 'Remove ' + tr(v.slice(7)); if (!x) for (const [r, s] of AR) if (r.test(v)) { x = v.replace(r, s); break; } if (x && x !== v) e.setAttribute(a, x); });
  const rotulos = z => z.querySelectorAll('[aria-label], [title]').forEach(rotulo);
  rotulos(document); document.title = document.title.replace('Bebidas', 'Drinks').replace(' en San José', ' in San José');
  const fuera = 'script, style, .es, .en, [lang="es"], input, textarea, .chat__yo';
  function nodo(n) {
    if (n.nodeType === 3) { const v = n.nodeValue, t = v.trim(); if (!t || !n.parentElement || n.parentElement.closest(fuera)) return; const x = n.parentElement.id === 'pvSub' && t.includes(' · ') ? t.split(' · ').map((y, k) => k ? tr(y) : y).join(' · ') : tr(t); /* el primero es el nombre del plato */ if (x !== t) n.nodeValue = v.replace(t, () => x); return; }
    if (n.nodeType !== 1 || n.matches(fuera)) return; n.childNodes.forEach(nodo);
  }
  document.querySelectorAll('main.armador, main.bebidas').forEach(z => new MutationObserver(ms => ms.forEach(m => m.type === 'attributes' ? rotulo(m.target) : m.addedNodes.forEach(n => { if (n.nodeType === 1) { rotulo(n); rotulos(n); } }))).observe(z, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-label', 'title'] }));
  const zonas = document.querySelectorAll('main.armador, main.bebidas, #items, #toast, #charla');
  zonas.forEach(z => { nodo(z); new MutationObserver(ms => ms.forEach(m => m.type === 'characterData' ? nodo(m.target) : m.addedNodes.forEach(nodo))).observe(z, { childList: true, subtree: true, characterData: true }); });
})();
