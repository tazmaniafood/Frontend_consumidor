/* Mi Llave: el asistente de Pa'l Filo. Vive solo en asistente.html (asst.palfilo.com).
   Entiende lo que la persona escribe (español o inglés), recomienda, resuelve dudas, arma el pedido y lo termina.
   - Con IA (CON_IA): cada mensaje va a POST /api/chat; el servidor contesta qué decir, qué platos mostrar y qué
     cambiar en el pedido. Aquí solo se pinta. Recuerda la charla por el número guardado en 'palfilo-charla'.
   - Si la IA no está o falla, contestan las respuestas fijas de este archivo: nunca se queda callado.
   - El menú y los precios NO están aquí: los lee de Pages/*.html e index.html al abrir,
     así siempre dice lo mismo que la tienda.
   - Lo que no sabe con certeza (zonas, costo del domicilio, alergias) se lo pasa al equipo: la pregunta llega al panel.
   - El carrito y el formulario son los mismos de la tienda (JS/cart.js y JS/checkout.js).
   - La charla sigue viva al recargar (sessionStorage) y se borra al cerrar la pestaña.
   Para enseñarle algo nuevo: agrega una línea en SABE (pregunta → respuesta). */
window.Asistente = (() => {
  const raiz = new URL('..', document.currentScript.src).href, en = document.documentElement.lang === 'en', tx = (es, i) => en ? i : es;
  const TIENDA = location.hostname.startsWith('asst.') ? 'https://palfilo.com/' : raiz;
  const fmt = n => '$' + (n % 1 ? n.toFixed(2) : n), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const norm = s => ' ' + s.toLowerCase().replace(/[;+&\n]|,(?!\d)/g, ' y ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’´`]/g, '').replace(/[^a-z0-9.$]+/g, ' ').replace(/\.(?!\d)/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const CON_IA = !!Checkout.API; /* en GitHub Pages no hay servidor: contestan las respuestas fijas */

  /* ---------- 1. El menú, leído de las mismas páginas de la tienda ---------- */
  let menu = null, pidiendo = null;
  const pagina = p => fetch(raiz + p).then(r => { if (!r.ok) throw r.status; return r.text(); }).then(t => new DOMParser().parseFromString(t, 'text/html'));
  function cargar() {
    return pidiendo ||= Promise.all(['Pages/pizza.html', 'Pages/salchipapas.html', 'Pages/mazorcada.html', 'Pages/bebidas.html', 'index.html'].map(pagina)).then(([pz, sa, mz, be, ini]) => {
      const abs = s => new URL(s, raiz + 'Pages/').href, ing = o => [...o.querySelectorAll('.lleva i')].map(i => i.textContent);
      const tams = [...pz.querySelectorAll('[data-g="size"] b, [data-g="size"]')].filter(e => e.dataset.g).sort((a, b) => a.dataset.i - b.dataset.i).map(e => (e.querySelector('b') || e).textContent.trim());
      const pizzas = [...pz.querySelectorAll('[data-g="base"]')].map(o => { const n = o.querySelector('b').textContent, libre = !!o.dataset.custom; return { tipo: 'pizza', libre, n: libre ? n : 'Pizza ' + n, corto: n, ing: ing(o), foto: abs(o.dataset.img), op: o.dataset.pz.split(',').map((p, i) => ({ l: tams[i], p: +p, linea: libre ? [tams[i], 'Solo masa y queso'] : [tams[i], n] })) }; });
      const plato = (d, pag) => [...d.querySelectorAll('[data-g="base"]')].map(o => ({ tipo: 'plato', n: o.dataset.name, corto: o.querySelector('b').textContent, ing: ing(o), foto: o.dataset.img, op: [{ l: '', p: +o.dataset.p, linea: ['Sin extras'] }] }));
      const extras = [...pz.querySelectorAll('[data-g="ex"]')].map(o => [o.querySelector('b').textContent, +o.dataset.p]), salsas = [...sa.querySelectorAll('[data-g="sa"]')].map(o => [o.querySelector('b').textContent, +o.dataset.p]);
      const bebidas = [...be.querySelectorAll('.bb')].map(b => ({ tipo: 'bebida', n: b.dataset.n, corto: b.dataset.n, ing: [], lata: 'beb beb--' + b.dataset.n.split('-')[0].toLowerCase(), op: [...b.querySelectorAll('.tam')].map(t => ({ l: t.dataset.l, p: +t.dataset.p, linea: ['Bebida'], n: b.dataset.n + ' ' + t.dataset.l })) }));
      const combos = [...ini.querySelectorAll('.combo')].map((c, i) => { const b = c.querySelector('[data-combo]'), im = ini.querySelectorAll('.afiche img')[i]; return { tipo: 'combo', n: b.dataset.combo, corto: (c.querySelector('.combo__nombre .es') || c.querySelector('.combo__nombre')).textContent.trim(), ing: b.dataset.lineas.split('|'), foto: new URL(im.getAttribute('src'), raiz).href, ancha: 1, op: [{ l: '', p: +b.dataset.precio, linea: b.dataset.lineas.split('|') }] }; });
      return menu = { pizzas, salchis: plato(sa, 'salchipapas'), mazorcas: plato(mz, 'mazorcada'), bebidas, combos, extras, salsas };
    }).catch(e => { pidiendo = null; throw e; });
  }
  const comida = () => [...menu.salchis, ...menu.pizzas.filter(p => !p.libre), ...menu.mazorcas];

  /* ---------- 2. Lo que se pinta ---------- */
  const chip = (t, d) => `<button type="button" class="chat__chip" data-di="${esc(d || t)}">${esc(t)}</button>`, chips = L => `<div class="chat__chips">${L.map(x => Array.isArray(x) ? chip(...x) : chip(x)).join('')}</div>`;
  const p = t => `<p>${t}</p>`, ir = (t, u) => `<a class="chat__ir" href="${TIENDA + u}" target="_blank" rel="noopener">${esc(t)}</a>`;
  /* para lo que tiene que contestar una persona: deja la pregunta y el celular o correo, y llega al panel (Respuestas)
     con un resumen: lo último que escribió la persona y lo que lleva en el pedido */
  const deja = (msg = '') => `<form class="chat__deja"><label>${tx('Tu pregunta', 'Your question')}<textarea name="pregunta" rows="2" maxlength="480">${esc(msg)}</textarea></label><label>${tx('Tu celular o tu correo', 'Your phone or email')}<input name="cel" type="text" inputmode="email" autocomplete="on" autocapitalize="none" spellcheck="false" placeholder="(650) 555-0123"></label><p class="chat__mal" role="alert" hidden></p><button type="submit">${tx('Enviar al equipo', 'Send to the team')}</button></form>`;
  const boton = (d, o, solo) => `<button type="button" data-meter='${esc(JSON.stringify({ name: o.n || d.n, lines: o.linea, unit: o.p, ...(o.q > 1 ? { q: o.q } : {}) })).replace(/'/g, '&#39;')}'>${o.l && !solo ? `<span>${o.q > 1 ? o.q + ' ' : ''}${esc(o.l.replace('Personal (lata)', tx('Lata', 'Can')))}</span> ` : `<span>${tx('Agregar', 'Add')}</span> `}<b>${fmt(o.p * (o.q || 1))}</b></button>`;
  const ficha = d => `<article class="chat__ficha${d.ancha ? ' ancha' : ''}">${d.lata ? `<i class="${d.lata}"></i>` : `<img src="${esc(d.foto)}" alt="" loading="lazy" onerror="this.src='${raiz}IMG/Pizzas/base-queso.webp?v=82'">`}<div><h3 lang="es">${esc(d.tipo === 'combo' ? d.corto : d.n)}</h3>${d.ing.length ? `<p>${esc(d.ing.join(', '))}</p>` : ''}</div><div class="chat__op">${d.op.map(o => boton(d, o)).join('')}</div></article>`;
  const fichas = L => L.map(ficha).join('');

  /* ---------- 3. Entender ---------- */
  const hay = (t, r) => r.test(t);
  const NUM = { un: 1, una: 1, uno: 1, a: 1, an: 1, one: 1, dos: 2, two: 2, tres: 3, three: 3, cuatro: 4, four: 4, cinco: 5, five: 5, seis: 6, six: 6, siete: 7, seven: 7, ocho: 8, eight: 8, nueve: 9, nine: 9, diez: 10, ten: 10 };
  const num = w => w == null ? 0 : NUM[w] || +w || 0, NN = '(\\d+|' + Object.keys(NUM).join('|') + ')';
  const TAM = [[/ (personal|personales|pequenas?|pequenos?|chiquitas?|individual|individuales|small|chicas?) /, 0], [/ (medium|mediums|medianas?|medianos?|medias?) /, 1], [/ (familiar|familiares|grandes?|family|large|larges|big) /, 2]];
  const tamPizza = t => { const f = TAM.find(([r]) => r.test(t)); return f ? f[1] : -1; };
  const tamBebida = t => hay(t, / (lata|latas|can|cans|personal|personales) /) ? 0 : hay(t, / 1\.5/) ? 1 : hay(t, / (2 ?l|2 litros|dos litros|litros|2 liter|two liter|botella grande) /) ? 2 : -1;
  const cuantos = t => { const m = t.replace(/ (2 ?l|2 litros|1\.5 ?l?|dos litros|2 liter|two liter|4k|4 k) /g, '  ').match(new RegExp(' ' + NN + ' ')); return Math.min(20, Math.max(1, m ? num(m[1]) : 1)); };
  function platoEn(t) {
    const P = c => menu.pizzas.find(x => norm(x.corto).trim() === c), S = c => menu.salchis.find(x => norm(x.n).includes(c)), M = c => menu.mazorcas.find(x => norm(x.n).includes(c));
    if (hay(t, / hawai+an/)) return P('hawaiana'); if (hay(t, / ay dios/)) return P('ay dios mio'); if (hay(t, / tropical/)) return P('tropical'); if (hay(t, / californian/)) return P('californiana'); if (hay(t, / (4k|4 k|cuatro k) /)) return P('la 4k'); if (hay(t, / legendari/)) return P('legendaria');
    if (hay(t, / rebosa/)) return menu.salchis[1]; if (hay(t, / mariner[ao] /)) return M('marinera'); if (hay(t, / tocinua /)) return M('tocinua'); if (hay(t, / mazorca\w* desmecha /)) return M('desmecha');
    if (hay(t, / mazorca/)) return menu.mazorcas[0]; if (hay(t, / quesua /)) return S('quesua'); if (hay(t, / desmecha /)) return S('desmecha'); if (hay(t, / la pal filo | salchi\w* (pal filo|clasica|normal|sencilla) /)) return menu.salchis[0];
    if (hay(t, / pizzas? (de |con )?(pepperoni|peperoni) | (pepperoni|peperoni) pizzas? /)) return P('pepperoni'); if (hay(t, / pizzas? de (camaron|camarones) | shrimp pizza /)) return P('camarones');
    if (hay(t, / (coca|cocas|coke|cokes|cocacola|coca cola) /)) return menu.bebidas.find(b => /coca/i.test(b.n)); if (hay(t, / pepsis? /)) return menu.bebidas.find(b => /pepsi/i.test(b.n)); if (hay(t, / sprites? /)) return menu.bebidas.find(b => /sprite/i.test(b.n));
    if (hay(t, / (a (tu|mi) gusto|pizza personalizada|pizza en blanco|build (your|my) own|custom pizza) /)) return menu.pizzas.find(x => x.libre);
    return null;
  }
  /* extras y salsas: cómo los dice la gente, contra el nombre del menú */
  const EXTRA = [[/ (carne molida|molida|ground beef) /, 'Carne molida'], [/ (carne desmechada|desmechada|carne|res|beef) /, 'Carne desmechada'], [/ (pollo|pollo desmechado|chicken) /, 'Pollo desmechado'], [/ (queso|quesito|cheese) /, 'Queso extra'], [/ (jamon|ham) /, 'Jamón'], [/ (tocineta|tocino|bacon) /, 'Tocineta'], [/ (pepperoni|peperoni) /, 'Pepperoni'], [/ chorizos? /, 'Chorizo'], [/ (camaron|camarones|shrimp) /, 'Camarones'], [/ (champinon|champinones|hongos?|mushrooms?) /, 'Champiñones'], [/ (pina|pinas|pineapple) /, 'Piña'], [/ (maiz|maicito|corn) /, 'Maíz'], [/ (cebollas?|onions?) /, 'Cebolla'], [/ (pimenton|pimentones|pimiento|bell pepper|peppers) /, 'Pimentón'], [/ (tomates?|tomato|tomatoes) /, 'Tomate'], [/ jalapenos? /, 'Jalapeño'], [/ (duraznos?|melocoton|peach|peaches) /, 'Durazno'], [/ (cerezas?|cherry|cherries) /, 'Cereza']];
  const SALSA = [[/ (pal filo|la casa|house) /, /filo/i], [/ (rosada|pink) /, /rosada/i], [/ (verde|green) /, /verde/i], [/ (tocino|tocineta|bacon) /, /tocino/i], [/ (tomate|ketchup|catsup) /, /tomate/i], [/ (bbq|barbacoa|barbecue) /, /bbq/i], [/ (chile|picante|hot|spicy) /, /chile/i]];
  /* lo que hay en un pedazo de frase: [extras], [salsas] */
  function leeExtras(t) {
    if (hay(t, / (salsas?|sauce|sauces|ketchup|bbq) /)) { const S = SALSA.filter(([r]) => r.test(t)).map(([, m]) => menu.salsas.find(x => m.test(x[0]))).filter(Boolean); return [[], S]; }
    let u = t; const E = []; for (const [r, n] of EXTRA) if (r.test(u)) { const x = menu.extras.find(e => e[0] === n); if (x) E.push(x); u = u.replace(r, ' '); } return [E, []];
  }
  const QUIERE = / (quiero|quisiera|dame|deme|agrega\w*|ponme|pon|mandame|pido|anade\w*|metele|mete|add|want|give me|get me|ill have|ill take|id like|i would like|order) /;
  /* sinónimos: lo que dice la gente → cómo se llama en el menú */
  const INGR = [[/ (pollo|chicken) /, /pollo/i, tx('pollo', 'chicken')], [/ (carne|res|beef|meat) /, /carne/i, tx('carne', 'beef')], [/ (camaron|camarones|mariscos?|shrimp|seafood) /, /camar/i, tx('camarón', 'shrimp')], [/ (tocineta|tocino|bacon) /, /toci/i, tx('tocineta', 'bacon')], [/ (jamon|ham) /, /jam[oó]n/i, tx('jamón', 'ham')], [/ (pina|pineapple) /, /pi[ñn]a/i, tx('piña', 'pineapple')], [/ (champinon|champinones|hongos?|mushrooms?) /, /champi/i, tx('champiñones', 'mushrooms')], [/ (maiz|corn) /, /ma[ií]z/i, tx('maíz', 'corn')], [/ (chorizo) /, /chorizo/i, 'chorizo'], [/ (pepperoni|peperoni) /, /pepper/i, 'pepperoni'], [/ (queso|cheese) /, /queso/i, tx('queso', 'cheese')], [/ (salchicha|sausage) /, /salchicha/i, 'salchicha'], [/ (cerdo|puerco|marrano|pork) /, /jam[oó]n|toci|chorizo|salchicha|pepper/i, tx('cerdo', 'pork')], [/ (pimenton|pimiento|bell pepper) /, /pim/i, tx('pimentón', 'bell pepper')]];

  let espera = null; /* lo que falta para terminar de agregar algo: { d, q } */
  let cola = [];
  /* el precio y las líneas quedan igual que si lo hubieran armado en la tienda */
  function armado(d, o, { ex = [], sa = [], sin = [] }) {
    const L = d.libre ? [o.l, ex.length ? 'Ingredientes: ' + ex.map(e => e[0]).join(', ') : 'Solo masa y queso'] : d.tipo === 'plato' ? [] : [...o.linea];
    if (ex.length && !d.libre) L.push('Extra: ' + ex.map(e => e[0]).join(', ')); if (sa.length) L.push('Salsas: ' + sa.map(e => e[0]).join(', ')); if (sin.length) L.push('Sin ' + sin.join(', '));
    return { name: o.n || d.n, lines: L.length ? L : ['Sin extras'], unit: o.p + [...ex, ...sa].reduce((t, e) => t + e[1], 0) };
  }
  const detalle = ({ ex = [], sa = [], sin = [] }) => [ex.length || sa.length ? tx('con ', 'with ') + `<span>${esc([...ex, ...sa].map(e => e[0].toLowerCase()).join(', '))}</span>` : '', sin.length ? tx('sin ', 'no ') + `<span>${esc(sin.join(', '))}</span>` : ''].filter(Boolean).join(' ');
  const suma = (d, o, q, x = {}) => { const it = armado(d, o, x), de = detalle(x); Cart.add({ ...it, q }); return `${q > 1 ? q + 'x ' : ''}<b lang="es">${esc(it.name)}</b>${o.l && d.tipo === 'pizza' ? ' ' + esc(o.l) : ''}${de ? ' ' + de : ''}, ${fmt(it.unit * q)}`; };
  const SEGUIR = () => chips([[tx('Algo de tomar', 'Something to drink')], [tx('Ver mi pedido', 'View my order')], [tx('Terminar pedido', 'Finish my order')]]);
  function preguntaTam(d, q, x) { espera = { d, q, x }; return p(tx(`¿De qué tamaño la <b>${esc(d.n)}</b>?`, `What size for the <b>${esc(d.n)}</b>?`)) + chips(d.op.map(o => [o.l.replace('Personal (lata)', tx('Lata', 'Can')) + ' ' + fmt(o.p), o.l])); }
  /* sigue con lo que quedó en fila (primero lo que ya está completo) y al final cuenta qué entró */
  const cual = ({ d, t }) => d.op.length === 1 ? 0 : d.tipo === 'bebida' ? tamBebida(t) : tamPizza(t);
  function despacha(listo) {
    cola.sort((a, b) => (cual(a) < 0) - (cual(b) < 0));
    while (cola.length) {
      const { d, q, x } = cola[0], k = cual(cola.shift());
      if (k < 0) return (listo.length ? p(tx('Va en tu pedido: ', 'In your order: ') + listo.join('; ') + '.') : '') + preguntaTam(d, q, x);
      listo.push(suma(d, d.op[k], q, x));
    }
    return p(tx('Listo, va en tu pedido: ', 'Done, in your order: ') + listo.join('; ') + '.') + SEGUIR();
  }

  const abierto = () => document.documentElement.dataset.abierto === 'si', horario = () => document.querySelector('[data-horario]')?.textContent.trim().replace(/^(Cerrado|Closed) /, '$1: ') || '';

  /* ---------- 4. Lo que sabe: [cómo lo preguntan, qué responde] ----------
     Se revisa de arriba a abajo y gana la primera que encaje. */
  const SABE = [
    [/ (hamburguesas?|burgu?ers?|perros?|hot ?dogs?|empanadas?|arepas?|alitas|wings|tacos?) /, () => p(tx('Eso no lo vendemos. Lo nuestro es salchicosteña, pizza y mazorcada.', 'We don’t sell that. We do salchicosteñas, pizza and mazorcada.')) + chips([['Salchicosteñas'], ['Pizza'], ['Mazorcada']])],
    [/ (alergi\w*|allerg\w*|celiac\w*|gluten|lactosa|lactose|intoleran\w*|mani|nuts?) /, () => p(tx('Con alergias no me la juego: eso te lo confirma la cocina antes de pedir. Cuéntales qué no puedes comer.', 'I don’t guess with allergies: the kitchen should confirm before you order. Tell them what you can’t eat.')) + deja(tx('Tengo alergia a ', 'I’m allergic to '))],
    [/ (estado de mi pedido|donde (esta|viene|va) mi pedido|mi pedido no llega|se esta demorando|demorado|where is my order|wheres my order|my order is late|order status|cancelar|cancel|devolucion|refund|reembolso|queja|complaint) /, () => p(tx('Eso lo mira una persona del equipo. Déjales el número del pedido y te contestan al celular.', 'Someone on the team will check that. Leave your order number and they’ll get back to you.')) + deja(tx('Pregunto por mi pedido #', 'I’m asking about my order #'))],
    [/ (persona real|humano|una persona|alguien|asesor|whatsapp|telefono|numero de|llamar|llamo|human|real person|someone|agent|phone|call) /, () => p(tx('Claro. Deja tu pregunta y te contesta la gente de Pa’l Filo.', 'Sure. Leave your question and the Pa’l Filo crew will get back to you.') + (abierto() ? '' : ' ' + esc(horario()) + '.')) + deja()],
    [/ (catering|evento|eventos|cumpleanos|boda|matrimonio|oficina|event|events|birthday|wedding|office party) /, () => p(tx('Para eventos hacemos catering: bandejas llenas y la gente sirviéndose. Vamos a toda el Área de la Bahía y se cotiza según la fecha, el sitio y cuántos son.', 'We cater events: full trays and everybody helping themselves. We cover the whole Bay Area and quote by date, place and head count.')) + ir(tx('Ver catering', 'See catering'), 'Pages/catering.html')],
    [/ (horario|horarios|a que hora|que hora|abren|abiertos?|abierta|cierran|cerrados?|atienden|que dias|hours|open|close|closed|closing|what time) /, () => p(tx('Atendemos todos los días, de 6 a 11 pm, hora de San José. ', 'We’re open every day, 6 to 11 pm, San José time. ') + '<b>' + esc(horario()) + '</b>.') + (abierto() ? '' : p(tx('Igual puedes pedir ahora y lo preparamos al abrir.', 'You can still order now and we’ll make it when we open.')))],
    [/ (pagar|pago|pagos|tarjeta|efectivo|apple pay|google pay|zelle|venmo|cash|card|pay|payment) /, t => hay(t, / (quiero pagar|ir a pagar|ya quiero pagar) /) ? termina() : p(tx('En efectivo al recibir, o con tarjeta, Apple Pay o Google Pay con un link seguro que te mandamos al celular.', 'Cash when you get it, or card, Apple Pay or Google Pay through a secure link we text you.')) + (hay(t, / (zelle|venmo) /) ? p(tx('Zelle y Venmo no aparecen entre los pagos de la página. Si quieres, pregúntale al equipo.', 'Zelle and Venmo aren’t listed on our site. You can ask the team.')) + deja(dicho) : '')],
    [/ (recoger|recojo|recogerlo|direccion|ubicacion|ubicados|donde (quedan|estan|es)|local|pickup|pick up|address|location|where are you|where) /, () => p(tx('No tenemos local: cocinamos en San José, California, y te lo llevamos a la puerta.', 'We don’t have a storefront: we cook in San José, California, and bring it to your door.')) + chips([[tx('¿Y a domicilio?', 'What about delivery?')]])],
    [/ (domicilios?|entregan?|llevan|envios?|envian|delivery|deliver|entrega|zona|zonas|cuanto (se )?demoran?|how long) /, () => p(tx('Sí llevamos a domicilio. El costo, la zona y la demora te los confirma el equipo según tu dirección.', 'Yes, we deliver. The team confirms cost, area and time based on your address.')) + deja(dicho)],
    [/ (vegetarian\w*|vegan\w*|sin carne|no meat|meatless) /, t => { const d = menu.pizzas.find(x => x.libre), v = menu.extras.filter(([n]) => /champi|piña|maíz|cebolla|pimentón|tomate|jalapeño/i.test(n)); return p(tx('Las de la casa todas llevan carne. La tuya es la pizza a tu gusto: masa y queso, y le pones ', 'All the house dishes have meat. Go for the build-your-own pizza: dough and cheese, then add ') + `<span>${esc(v.map(x => x[0]).join(', '))}</span>.` + (hay(t, / vegan/) ? ' ' + tx('Eso sí: lleva queso, vegana no es.', 'It does have cheese, so it isn’t vegan.') : '')) + p(tx('Se hace en la misma cocina donde se prepara carne.', 'It’s made in the same kitchen where we cook meat.')) + p(tx(`Empieza en ${fmt(d.op[0].p)}. Escríbeme, por ejemplo: “pizza a mi gusto medium con champiñones y tomate”.`, `It starts at ${fmt(d.op[0].p)}. Write, for example: “build my own medium pizza with mushrooms and tomato”.`)); }],
    [/ (salsas?|sauces?) /, () => p(tx('La salsa va aparte. Las que hay: ', 'Sauce comes on the side. We have: ') + `<span lang="es">${esc(menu.salsas.map(s => s[0].replace(/^Salsa (de )?/, '')).join(', '))}</span>. ` + tx(`Extra vale ${fmt(menu.salsas[0][1])} cada una.`, `Extra is ${fmt(menu.salsas[0][1])} each.`))],
    [/ (toppings?|extras?|ingredientes|ponerle|agregarle) /, () => p(tx('Estos son los extras y lo que vale cada uno:', 'Here are the extras and their prices:')) + `<ul class="chat__lista">${menu.extras.map(([n, v]) => `<li><span>${esc(n)}</span><b>${fmt(v)}</b></li>`).join('')}</ul>` + p(tx('Pídelo todo en una frase. Por ejemplo: “hawaiana medium con queso extra, sin jamón”.', 'Order it in one line. For example: “medium hawaiana with extra cheese, no ham”.'))],
    [/ (tamanos?|que tan grande|sizes?|how big|pulgadas|inches|porciones|slices) /, () => p(tx('Las pizzas vienen en Personal, Medium y Familiar. Las pulgadas exactas te las dice el equipo.', 'Pizzas come in Personal, Medium and Familiar (family). The team can tell you the exact inches.')) + deja(dicho)],
    [/ (terminar|terminar pedido|finalizar|ya quiero pagar|ir a pagar|eso es todo|nada mas|seria todo|finish my order|finish|checkout|thats all|thats it) /, () => termina()],
    [/ (ver mi pedido|mi pedido|carrito|view my order|my order|my cart|cart) /, () => miPedido()],
    [/ (que es|que son|que significa|que quiere decir|whats? (is|are)?|what does|meaning) (el |la |los |las |un |una |a |an |the )?(filo) /, () => p(tx('<b>Filo</b> es hambre, pero de la brava. “Tengo un filo” es que te comes lo que sea.', '<b>Filo</b> is hunger, the serious kind. “Tengo filo” means you could eat anything.'))],
    [/ (que es|que son|que trae|que lleva|whats? (is|are|in|on)?) .*(salchi\w*) /, () => p(tx('Papas con salchicha, pollo, carne, chorizo, maíz, lechuga y queso, todo en un plato. Es lo nuestro.', 'Fries piled with sausage, chicken, beef, chorizo, corn, lettuce and cheese. It’s our signature.')) + fichas(menu.salchis)],
    [/ (gracias|thank you|thanks|chevere|listo|perfecto|great|cool) /, () => p(tx('¡Con gusto, mi llave!', 'Anytime, mi llave!')) + (contar() ? chips([[tx('Ver mi pedido', 'View my order')]]) : '')],
  ];
  const contar = () => +(document.getElementById('cnt')?.textContent || 0);
  const luego = f => setTimeout(f, quieto ? 0 : 350), abrePedido = () => luego(() => Cart.abrir(true));
  function termina() { if (!contar()) return miPedido(); luego(() => document.getElementById('send').click()); return p(tx('Dale. Dime a dónde te lo llevamos y cómo pagas.', 'Great. Tell us where to bring it and how you’ll pay.')) + chips([[tx('Ver mi pedido', 'View my order')], [tx('Terminar pedido', 'Finish my order')]]); }
  function miPedido() { if (!contar()) return p(tx('Todavía no llevas nada. ¿Te recomiendo algo?', 'Nothing in there yet. Want a suggestion?')) + INICIO(); abrePedido(); return p(tx('Aquí está tu pedido.', 'Here’s your order.')); }
  const INICIO = () => chips([[tx('¿Qué me recomiendas?', 'What’s good here?')], [tx('Salchicosteñas', 'Salchicosteñas')], ['Pizza'], ['Combos'], [tx('¿Están abiertos?', 'Are you open?')], [tx('¿Llevan a domicilio?', 'Do you deliver?')]]);
  const CUANTOS = () => p(tx('Depende del filo que tengas. ¿Cuántos son?', 'Depends how hungry you are. How many of you?')) + chips([[tx('Yo solo', 'Just me')], [tx('Somos dos', 'Two of us')], [tx('Somos cuatro', 'Four of us')], [tx('Lo más lleno', 'The most loaded')]]);
  function gente(n) {
    if (n >= 10) return p(tx(`Para ${n} ya es un evento: ahí te conviene el catering.`, `For ${n}, go with catering.`)) + ir(tx('Ver catering', 'See catering'), 'Pages/catering.html');
    const c = menu.combos[n <= 1 ? 0 : n === 2 ? 1 : 2];
    return p(n <= 1 ? tx('Para ti solo, este combo. O si el filo es serio, La Rebosá.', 'Just for you, this combo. Or if you’re really hungry, La Rebosá.') : n === 2 ? tx('Para dos, este combo. Todo por un solo precio.', 'For two, this combo. One price for all of it.') : n <= 4 ? tx('Para el parche, este combo.', 'For the crew, this combo.') : tx(`Para ${n}, arranca con este combo y súmale una salchicosteña para picar entre todos.`, `For ${n}, start with this combo and add a salchicosteña to share.`)) + fichas(n === 2 || (n > 2 && n < 5) ? [c] : n <= 1 ? [c, menu.salchis[1]] : [c, menu.salchis[0]]);
  }

  let dicho = ''; /* lo último que escribió, con sus palabras */
  function responde(texto) {
    const t = norm(dicho = texto);
    /* contestó el tamaño que faltaba */
    if (espera) { const { d, q, x } = espera, k = d.tipo === 'bebida' ? tamBebida(t) : tamPizza(t); espera = null; if (k >= 0) return despacha([suma(d, d.op[k], q, x)]); if (cola.length) cola = []; }
    if (/^ (hola|buenas|buenos dias|buenas noches|buenas tardes|hey|hi|hello|ey|epa|que mas|quiubo|good evening)( \w+)? $/.test(t)) return p(tx('¡Epa, mi llave! ¿De qué tienes filo?', '¡Epa! What are you hungry for?')) + INICIO();

    /* antes que nada, lo que se confundiría con pedir: quitar algo y las pizzas por partes */
    if (hay(t, / (no quiero|ya no|quita\w*|elimina|borra\w*|remove|delete|i dont want|dont want) /)) { if (!contar()) return p(tx('Listo, no la pongo. ¿Qué te provoca entonces?', 'Got it, I won’t add it. What are you in the mood for?')) + INICIO(); abrePedido(); return p(tx('Cámbialo directo aquí, en tu pedido.', 'Change it right here, in your order.')); }
    if (hay(t, / (mitad|mitades|media y media|half|halves|cuartos|quarters) /)) return p(tx('Sí: mitad y mitad, o en cuartos con cuatro sabores. Esa se arma viéndola, en la página.', 'Yes: half and half, or four flavors in quarters. You build that one on our website.')) + ir(tx('Armarla en la página', 'Build it on the website'), 'Pages/pizza.html');
    const sin = t.match(/ (sin|without|no) (\w+) /); const dx = platoEn(t);
    /* pide platos: "dame dos hawaianas familiares y una coca". Con sin/extra se arma en su página */
    if (dx && !hay(t, / (que (trae|lleva|tiene|es)|ingredientes|cuanto|precio|vale|cuesta|how much|price|whats|what is) /)) {
      /* se lee de izquierda a derecha: cada plato abre un renglón y lo que sigue ("con queso y
         piña", "sin jamón") se le pone a ese plato. Lo que no se entiende se dice: nada se pierde callado. */
      const L = [], perdido = []; let modo = 'con';
      t.trim().split(/ (?=(?:y|and|con|with|sin|without|no|mas|plus|extra|doble|double) )/).forEach(z => {
        const m = z.match(/^(y|and|con|with|sin|without|no|mas|plus|extra|doble|double) (.*)$/), u = ' ' + (m ? m[2] : z).replace(/ (extra|doble)$/, '').trim() + ' '; if (m && !/^(y|and|mas|plus)$/.test(m[1])) modo = /^(sin|without|no)$/.test(m[1]) ? 'sin' : 'con';
        const d = modo === 'sin' && L.length ? null : platoEn(u), ya = L[L.length - 1];
        if (d && !(ya && d.tipo !== 'bebida' && /^(con|with|extra|doble|double)$/.test(m?.[1] || ''))) { modo = 'con'; L.push({ t: u, d, q: cuantos(u), x: { ex: [], sa: [], sin: [] } }); return; }
        const limpio = u.replace(QUIERE, ' ').replace(/ (por favor|porfa|please|me|te|le|una|un|unas|unos|a|the|la|el|los|las|de|tambien|also|para llevar|gracias|thanks|hola|buenas|hi|hello|que sea|sea|extra|doble|double|con|with)(?= )/g, ' ').trim(); if (limpio.length < 3) return;
        const dy = platoEn(u); if (dy && modo === 'sin') { modo = 'con'; L.push({ t: u, d: dy, q: cuantos(u), x: { ex: [], sa: [], sin: [] } }); return; }
        const [E, S] = leeExtras(u); const k = tamPizza(u); if (ya && !E.length && !S.length && k >= 0) { ya.t += u; return; }
        if (!ya || ya.d.tipo === 'bebida' || (!E.length && !S.length)) return void perdido.push(limpio);
        if (modo === 'sin') ya.x.sin.push(...[...E, ...S].map(e => e[0].replace(/ (extra|desmechad[oa])$/i, '').toLowerCase())); else { ya.x.ex.push(...E); ya.x.sa.push(...S); }
      });
      const conAlgo = L.some(i => i.x.ex.length || i.x.sa.length || i.x.sin.length);
      if (L.length && (hay(t, QUIERE) || new RegExp('^ ' + NN + ' ').test(t) || L.length > 1 || conAlgo)) {
        cola = L; const res = despacha([]);
        return perdido.length ? p(tx(`No te entendí esto: “${esc(perdido.join(', '))}”. Escríbemelo de otra forma.`, `I didn’t get this part: “${esc(perdido.join(', '))}”. Try saying it another way.`)) + res : res;
      }
      const varios = [...new Set(t.split(/ (?:y|and|o|or) /).map(z => platoEn(' ' + z + ' ')).filter(Boolean))]; if (varios.length > 1) return fichas(varios);
      return fichas([...new Set(L.length ? L.map(x => x.d) : [dx])]);
    }
    if (dx) return p(dx.ing.length ? tx('Mira lo que trae:', 'Here’s what’s in it:') : tx('Estos son los precios:', 'Here are the prices:')) + ficha(dx);

    /* plata: "tengo 20 dólares", "algo por menos de 15" */
    const plata = t.match(/ (?:menos de|under|less than|hasta|maximo|tengo|i have|por) \$?(\d+(?:\.\d+)?) /) || t.match(/\$(\d+(?:\.\d+)?)/) || t.match(/ (\d+(?:\.\d+)?) ?(?:dolares|dolar|usd|bucks|dollars|barras) /);
    if (plata) {
      const cu = t.match(new RegExp(' (?:somos|para|for|were|there are) ' + NN + ' ')), cb = cu && menu.combos[num(cu[1]) <= 1 ? 0 : num(cu[1]) === 2 ? 1 : 2];
      if (cb && num(cu[1]) < 7 && cb.op[0].p <= +plata[1]) return p(tx('Te alcanza para este combo:', 'You can get this combo:')) + fichas([cb]);
      const x = +plata[1], L = [...menu.combos, ...comida()].map(d => ({ d, o: [...d.op].reverse().find(o => o.p <= x) })).filter(y => y.o).sort((a, b) => b.o.p - a.o.p).slice(0, 4);
      return L.length ? p(tx(`Con ${fmt(x)} te alcanza para:`, `With ${fmt(x)} you can get:`)) + fichas(L.map(y => ({ ...y.d, op: [y.o] }))) : p(tx(`Con ${fmt(x)} hay bebidas. La comida empieza en ${fmt(Math.min(...comida().map(d => d.op[0].p)))}.`, `${fmt(x)} covers drinks. Food starts at ${fmt(Math.min(...comida().map(d => d.op[0].p)))}.`)) + (x >= menu.bebidas[0].op[0].p ? fichas(menu.bebidas) : '');
    }
    /* cuántos son */
    const g = t.match(new RegExp(' (?:somos|para|for|there are|were|party of) ' + NN + ' ')) || t.match(new RegExp(' ' + NN + ' (?:personas?|people|of us|amigos|friends) '));
    if (g && (!hay(t, QUIERE) || hay(t, / combos? /))) return gente(num(g[1])); if (hay(t, / (yo solo|sola|solo yo|para mi|just me|only me|myself) /)) return gente(1); if (hay(t, / (parche|familia|crew|family) /) && !hay(t, / pizza /)) return gente(4);

    for (const [r, f] of SABE) if (r.test(t)) return f(t);

    /* por ingrediente, con o sin */
    const I = INGR.filter(([r]) => r.test(t));
    if (I.length && !hay(t, / (pizza|salchi\w*) $/)) {
      const no = !!sin && I.some(([r]) => r.test(' ' + sin[2] + ' ')) || hay(t, / (no como|dont eat|do not eat) /), L = comida().filter(d => { const x = d.ing.join(' '); return no ? !I.some(([, m]) => m.test(x)) : I.every(([, m]) => m.test(x)); }), nn = I.map(i => i[2]).join(tx(' y ', ' and '));
      if (L.length) return p(no ? tx(`Sin ${nn} tienes:`, `Without ${nn}:`) : tx(`Con ${nn} tienes:`, `With ${nn}:`)) + fichas(L) ;
      return p(no ? tx(`Los platos de la casa llevan ${nn}. Arma una pizza a tu gusto y le pones solo lo que quieras.`, `The house dishes have ${nn}. Build your own pizza with just what you like.`) : tx('Eso junto no viene en un plato de la casa, pero se lo puedes poner a una pizza.', 'No house dish has that combination, but you can add it to a pizza.')) + p(tx('Por ejemplo: “pizza a mi gusto medium con pollo y piña”.', 'For example: “build my own medium pizza with chicken and pineapple”.'));
    }
    if (hay(t, / (combos?|promo|promocion|oferta|deal|deals|specials?) /)) return p(tx('Tres combos, cada uno con todo por un solo precio:', 'Three combos, one price for everything in each:')) + fichas(menu.combos);
    if (hay(t, / (salchi\w*|papas|fries|loaded fries) /)) return p(tx('Lo más nuestro. Todas llevan lo mismo de base y algo más encima.', 'Our signature. They all share the same base, plus something extra on top.')) + fichas(menu.salchis);
    if (hay(t, / pizzas? /)) return p(tx('Estas son las de la casa. También la armas a tu gusto.', 'These are the house pizzas. You can also build your own.')) + fichas(menu.pizzas.filter(d => !d.libre));
    if (hay(t, / (bebidas?|tomar|gaseosas?|refrescos?|sodas?|drinks?|sed|thirsty) /)) return p(tx('Bien frías:', 'Ice cold:')) + fichas(menu.bebidas);
    if (hay(t, / (menu|carta|que venden|que tienen|que hay|what do you (have|sell)|algo mas|something else|everything) /)) return p(tx('Salchicosteñas, pizza, mazorcada y bebidas. ¿Por dónde empezamos?', 'Salchicosteñas, pizza, mazorcada and drinks. Where do we start?')) + chips([['Salchicosteñas'], ['Pizza'], ['Mazorcada'], ['Combos'], [tx('Bebidas', 'Drinks')]]);
    if (hay(t, / (mas llen\w*|mas grande|harto|cule filo|mucho filo|mucha hambre|loaded|starving|hungry) /)) return p(tx('Entonces La Rebosá o La 4K: las dos más llenas de la casa.', 'Then La Rebosá or La 4K: the two most loaded in the house.')) + fichas([menu.salchis[1], menu.pizzas.find(x => /4k/i.test(x.n))]);
    if (hay(t, / (recomiend\w*|recomendacion|sugier\w*|que pido|no se que|que es lo mejor|mas vendid\w*|recommend\w*|suggest\w*|whats good|best|popular|hambre|filo|ayuda|help) /)) return CUANTOS();
    if (hay(t, / (precios?|cuanto|vale|cuesta|how much|prices?) /)) return p(tx(`Salchicosteñas desde ${fmt(menu.salchis[0].op[0].p)}, pizza desde ${fmt(Math.min(...menu.pizzas.filter(d => !d.libre).map(d => d.op[0].p)))}, mazorcada ${fmt(menu.mazorcas[0].op[0].p)} y bebidas desde ${fmt(menu.bebidas[0].op[0].p)}.`, `Salchicosteñas from ${fmt(menu.salchis[0].op[0].p)}, pizza from ${fmt(Math.min(...menu.pizzas.filter(d => !d.libre).map(d => d.op[0].p)))}, mazorcada ${fmt(menu.mazorcas[0].op[0].p)} and drinks from ${fmt(menu.bebidas[0].op[0].p)}.`)) + chips([['Combos'], ['Salchicosteñas'], ['Pizza']]);
    return p(tx('Esa no me la sé. Déjasela al equipo, o te ayudo con lo de abajo.', 'I don’t know that one. Leave it with the team, or I can help with the options below.')) + deja(texto) + INICIO();
  }

  /* ---------- 5. La charla ---------- */
  const KEY = 'palfilo-chat-' + (en ? 'en' : 'es'), $ = q => document.querySelector(q);
  /* En el celular la caja de escribir no es un campo de formulario sino un texto editable: así el navegador no
     le pone encima del teclado la barra de contraseñas, tarjetas y direcciones. Se usa igual: .value y .placeholder */
  function cajaLimpia(t) {
    if (!matchMedia('(pointer: coarse)').matches) return t;
    const d = document.createElement('div'), nombre = t.labels?.[0]; if (nombre) { nombre.id = 'mensajeT'; d.setAttribute('aria-labelledby', 'mensajeT'); }
    d.id = t.id; d.contentEditable = 'true'; try { d.contentEditable = 'plaintext-only'; } catch (e) {}
    for (const [k, v] of Object.entries({ role: 'textbox', 'aria-multiline': 'true', enterkeyhint: 'send', autocapitalize: 'sentences', spellcheck: 'true' })) d.setAttribute(k, v);
    Object.defineProperties(d, { value: { get: () => d.innerText.replace(/\u00a0/g, ' ').replace(/\n$/, '').slice(0, 600), set: v => { d.textContent = v; } }, placeholder: { set: v => { d.dataset.pista = v; d.setAttribute('aria-placeholder', v); } } });
    d.addEventListener('input', () => { if (!d.innerText.trim() && !/[^\n]/.test(d.innerText)) d.textContent = ''; }); /* al borrar todo queda un salto: se quita para que vuelva la pista */
    d.addEventListener('paste', e => { const x = e.clipboardData?.getData('text/plain'); if (x == null) return; e.preventDefault(); document.execCommand('insertText', false, x.slice(0, 600)); }); /* se pega solo texto */
    t.replaceWith(d); return d;
  }
  const log = $('#charla'), f = $('#escribe'), inp = cajaLimpia($('#mensaje')), sitio = $('.chat__sitio');
  const guarda = () => { try { sessionStorage.setItem(KEY, log.innerHTML.slice(-90000)); } catch (e) {} };
  const baja = el => sitio.scrollTo({ top: el ? el.offsetTop - 18 : sitio.scrollHeight, behavior: quieto ? 'auto' : 'smooth' });
  /* Como en cualquier chat: los textos seguidos van en un globo, cada plato en el suyo, la hora adentro
     y las respuestas rápidas por fuera. */
  const hora = () => new Date().toLocaleTimeString(en ? 'en-US' : 'es-CO', { hour: 'numeric', minute: '2-digit' });
  const sello = () => `<time class="chat__hora">${hora()}</time>`;
  function globo(quien, html) {
    const d = document.createElement('div'); d.className = 'chat__' + quien;
    if (quien === 'yo') { d.textContent = html; d.insertAdjacentHTML('beforeend', `<span class="chat__hora">${hora()}</span>`); }
    else {
      d.innerHTML = html; let g = null;
      [...d.children].forEach(x => { if (x.matches('.chat__ficha, .chat__chips')) { g = null; return; } if (!g) { g = document.createElement('div'); g.className = 'chat__globo'; x.before(g); } g.append(x); });
      const gs = d.querySelectorAll('.chat__globo'); if (gs.length && !d.querySelector('.chat__piensa')) gs[gs.length - 1].insertAdjacentHTML('beforeend', sello());
    }
    log.append(d); return d;
  }
  const estado = $('#estado'), ESTADO = estado.innerHTML, escribiendo = si => { estado.classList.toggle('va', si); if (si) estado.textContent = tx('escribiendo…', 'typing…'); else estado.innerHTML = ESTADO; };
  /* ---------- 6. La IA ---------- */
  const CHARLA = 'palfilo-charla'; let charla = '', fallas = 0;
  const nuevaCharla = () => { charla = Checkout.nuevaClave(); try { localStorage.setItem(CHARLA, charla); } catch (e) {} };
  if (CON_IA) { try { charla = localStorage.getItem(CHARLA) || ''; } catch (e) {} if (!charla) nuevaCharla(); }
  const ID = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); /* igual que en el servidor (src/menu.js) */
  const porId = i => [...menu.combos, ...menu.salchis, ...menu.mazorcas, ...menu.pizzas, ...menu.bebidas].find(d => ID(d.n) === i);
  async function piensa(texto) {
    const antes = Cart.lleva(), corte = new AbortController(), t = setTimeout(() => corte.abort(), 26000); let r;
    try {
      const x = await fetch(Checkout.API + '/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: corte.signal, body: JSON.stringify({ conversacion: charla, texto: texto.slice(0, 600), idioma: en ? 'en' : 'es', previo: previo || undefined, carro: antes.map(i => ({ q: i.q, n: i.name, d: i.lines.filter(l => !/^(Bebida|Sin extras)$/.test(l)).join(' · '), p: i.unit })) }) });
      if (!x.ok) throw x.status; r = await x.json();
    } finally { clearTimeout(t); }
    if (r.carro) {
      const quieto = JSON.stringify(antes) === JSON.stringify(Cart.lleva()); /* si tocó el pedido mientras tanto, lo suyo manda */
      if (quieto) Cart.poner(r.carro.map(i => i.name ? { name: i.name, lines: i.lines, unit: i.unit, q: i.q } : { ...antes[i.o], q: i.q })); else r.carro.filter(i => i.name).forEach(i => Cart.add(i));
    }
    if (r.abre === 'pedido') abrePedido(); if (r.abre === 'pagar') luego(() => document.getElementById('send').click());
    const B = (r.bloques || []).map(b => b.t === 'platos' ? fichas(b.ids.map(porId).filter(Boolean)) : b.t === 'tamano' ? (d => d ? ficha({ ...d, op: b.op.map(o => ({ l: o.l, p: o.unit, n: o.name, linea: o.lines, q: o.q })) }) : '')(porId(b.id)) : b.t === 'equipo' ? deja(b.pregunta) : b.t === 'catering' ? ir(tx('Ver catering', 'See catering'), 'Pages/catering.html') : b.t === 'armar' ? ir(tx('Armarla en la página', 'Build it on the website'), 'Pages/pizza.html') : '');
    return r.texto.split('\n').filter(l => l.trim()).map(l => p(esc(l))).join('') + B.join('') + (r.carro && !r.abre && contar() ? SEGUIR() : '');
  }
  /* Los botones rápidos contestan con las respuestas fijas: salen al instante y no gastan IA. Lo que se dijo así
     va en 'previo' con el siguiente mensaje, para que la IA sepa de qué se venía hablando. */
  let previo = '';
  const DIRECTO = / (ver mi pedido|view my order|terminar pedido|finish my order) /;
  async function contesta(texto, boton) {
    if (CON_IA && !boton) espera = null;
    if (CON_IA && fallas < 3 && !boton && !DIRECTO.test(norm(texto))) { try { const r = await piensa(texto); fallas = 0; previo = ''; return r; } catch (e) { fallas++; } }
    const r = responde(texto), d = document.createElement('div'); d.innerHTML = r.replace(/<\/(p|h3|article|button)>/g, '$& '); d.querySelectorAll('form, .chat__chips').forEach(x => x.remove());
    previo = ('"' + texto + '" → ' + d.textContent.replace(/\s+/g, ' ').trim()).slice(0, 250); return r;
  }
  function saluda() {
    log.innerHTML = `<p class="chat__dia">${tx('Hoy', 'Today')}</p>`;
    globo('el', p(tx('¡Epa, mi llave! <b>¿De qué tienes filo?</b>', '¡Epa, mi llave! <b>¿De qué tienes filo?</b> That’s “what are you hungry for?”')) + p((CON_IA ? tx('Soy la IA de la casa. ', 'I’m the house AI. ') : '') + tx('Escríbeme como le escribirías a un amigo. Te ayudo a escoger y a pedir.', 'Text me like you’d text a friend: I’ll help you choose and order.')) + INICIO());
  }
  const resumen = () => {
    const dijo = [...log.querySelectorAll('.chat__yo')].slice(-6).map(d => [...d.childNodes].find(n => n.nodeType === 3)?.nodeValue.trim()).filter(Boolean), lleva = (() => { try { return JSON.parse(localStorage.getItem('palfilo-cart') || '[]'); } catch (e) { return []; } })();
    return [...dijo, lleva.length && 'Lleva en el pedido: ' + lleva.map(i => i.q + 'x ' + i.name).join(', ')].filter(Boolean).join('\n').slice(0, 1400);
  };
  log.addEventListener('submit', async e => {
    const g = e.target.closest('.chat__deja'); if (!g) return; e.preventDefault(); if (g.dataset.va) return;
    const cel = g.cel.value.trim(), q = g.pregunta.value.trim(), m = g.querySelector('.chat__mal'), mail = cel.includes('@'), n = Checkout.digitos(cel).length, mal = t => { m.textContent = t; m.hidden = !t; };
    if (q.length < 4) { mal(tx('Escribe tu pregunta', 'Write your question')); return g.pregunta.focus(); }
    if (mail && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(cel)) { mal(tx('Revisa el correo', 'Check the email')); return g.cel.focus(); }
    if (!mail && !(/^\+(?!1)/.test(cel) ? n >= 8 : n === 10)) { mal(tx('Escribe tu celular con los 10 números, o tu correo', 'Enter your 10-digit phone or your email')); return g.cel.focus(); }
    g.dataset.va = 1; mal('');
    try { await Checkout.mandar('/mensajes', { clave: g.dataset.clave ||= Checkout.nuevaClave(), tipo: 'pregunta', ...(mail ? { correo: cel } : { celular: cel }), datos: { pregunta: q, resumen: resumen() } }); const ok = document.createElement('p'); ok.className = 'chat__dejado'; ok.textContent = tx(mail ? 'Enviado. Te contestan a ' : 'Enviado. Te contestan al ', 'Sent. They’ll get back to you at ') + cel + '.'; g.replaceWith(ok); guarda(); } catch (x) { delete g.dataset.va; mal(mail ? tx('No se pudo mandar con el correo. Intenta con tu celular.', 'Couldn’t send it with the email. Try your phone number.') : x.message); }
  });
  log.addEventListener('input', e => { if (e.target.name === 'cel' && /^[\d\s()+.-]+$/.test(e.target.value) && e.target.selectionStart === e.target.value.length && e.inputType !== 'deleteContentBackward') e.target.value = Checkout.bonito(e.target.value); });
  let turno = Promise.resolve();
  /* voz (opcional): { boton, oye() } la pone JS/voz.js. El globo sale de una con el audio y debajo lo que se entendió */
  function dice(texto, voz, boton) {
    texto = texto.trim(); if (!texto && !voz) return turno;
    log.querySelectorAll('.chat__chips').forEach(c => c.remove());
    const yo = globo('yo', texto); if (voz) yo.prepend(voz.boton); baja();
    return turno = turno.then(async () => {
      const w = globo('el', '<span class="chat__piensa"><i></i><i></i><i></i></span>'); w.setAttribute('aria-hidden', 'true'); escribiendo(true); baja();
      let r; try {
        if (voz) { try { texto = (await voz.oye()).trim(); } catch (e) { console.warn('[voz]', e); r = p(tx('No pude oír el audio. Intenta otra vez o escríbemelo.', 'I couldn’t hear that one. Try again or type it.')); } if (!r && !texto) r = p(tx('No te oí bien. Háblame más cerquita o escríbemelo.', 'I couldn’t make that out. Get a bit closer or type it.')); if (texto) voz.boton.after(texto); }
        if (!r) { await Promise.all([cargar(), new Promise(ok => setTimeout(ok, quieto ? 0 : 420))]); r = await contesta(texto, boton); } } catch (e) { r = p(tx('No pude leer el menú: revisa tu conexión y vuelve a escribirme.', 'I couldn’t load the menu: check your connection and try again.')); }
      w.remove(); escribiendo(false); yo.classList.add('leido'); globo('el', r); baja(yo); guarda();
    });
  }
  try { const v = sessionStorage.getItem(KEY); if (v) { log.innerHTML = v; log.querySelectorAll('.chat__voz').forEach(x => x.remove()); /* el audio no se guarda: queda lo que dijo */ } } catch (e) {}
  if (!log.children.length) saluda();
  sitio.scrollTop = sitio.scrollHeight;
  inp.placeholder = matchMedia('(max-width: 560px)').matches ? tx('Ej. una hawaiana medium', 'E.g. a medium hawaiana') : tx('Ej. una hawaiana medium y dos cocas en lata', 'E.g. a medium hawaiana and two Coke cans');
  cargar().catch(() => {});
  if (matchMedia('(hover: hover)').matches) inp.focus({ preventScroll: true });
  /* ---- El teclado ----
     El chat ocupa justo lo que se ve de la pantalla (visualViewport), en todos los teléfonos:
     Android encoge la página, iPhone la empuja hacia arriba (offsetTop) y otros solo la tapan.
     La charla no pierde el final cuando el teclado sube o baja. */
  const vv = window.visualViewport, raizEl = document.documentElement;
  let alFinal = true, alto = 0, cuadro = 0, lleno = 0, ancho = 0;
  sitio.addEventListener('scroll', () => { if (sitio.clientHeight === alto) alFinal = sitio.scrollHeight - sitio.scrollTop - alto < 90; }, { passive: true });
  function ajusta() {
    cuadro = 0;
    if (vv.scale > 1.05 || document.activeElement?.closest('#cart, dialog')) return; // zoom con los dedos o llenando los datos del pedido: no se toca
    raizEl.style.setProperty('--alto', vv.height + 'px'); raizEl.style.setProperty('--sube', Math.max(0, vv.offsetTop) + 'px');
    if (innerWidth !== ancho) { ancho = innerWidth; lleno = 0; } lleno = Math.max(lleno, vv.height); // el alto sin teclado, en esta orientación
    document.body.classList.toggle('teclado', lleno - vv.height > 140);
    const antes = alto; alto = sitio.clientHeight;
    if (alFinal) sitio.scrollTop = sitio.scrollHeight; else if (antes) sitio.scrollTop += antes - alto;
  }
  const pide = () => { if (!cuadro) cuadro = requestAnimationFrame(ajusta); };
  if (vv) { vv.addEventListener('resize', pide); vv.addEventListener('scroll', pide); }
  addEventListener('resize', () => vv && pide()); inp.addEventListener('focus', () => { [60, 250, 500].forEach(t => setTimeout(() => vv && pide(), t)); }); inp.addEventListener('blur', () => setTimeout(() => vv && pide(), 60));
  if (vv) ajusta();

  /* la caja crece con el texto; Enter manda y Shift+Enter baja de línea */
  const crece = () => { inp.style.height = 'auto'; inp.style.height = Math.min(inp.scrollHeight, 132) + 'px'; f.classList.toggle('con', !!inp.value.trim()); if (alFinal) sitio.scrollTop = sitio.scrollHeight; };
  inp.addEventListener('input', crece);
  inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); f.requestSubmit(); } });
  f.querySelector('[type=submit]').addEventListener('pointerdown', e => e.preventDefault()); // mandar no cierra el teclado
  f.querySelector('[type=submit]').addEventListener('mousedown', e => e.preventDefault());

  f.addEventListener('submit', e => { e.preventDefault(); const t = inp.value; inp.value = ''; crece(); alFinal = true; dice(t); });
  document.addEventListener('click', e => {
    if (e.target.closest('[data-nueva]')) { if (CON_IA) { fetch(Checkout.API + '/chat/borrar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ conversacion: charla }) }).catch(() => {}); nuevaCharla(); fallas = 0; } saluda(); espera = null; cola = []; sitio.scrollTop = 0; try { sessionStorage.removeItem(KEY); } catch (x) {} return inp.focus(); }
    const c = e.target.closest('[data-di]'); if (c) return void dice(c.dataset.di, null, true);
    const m = e.target.closest('[data-meter]'); if (m) { Cart.add({ q: 1, ...JSON.parse(m.dataset.meter) }); m.classList.add('va'); setTimeout(() => m.classList.remove('va'), 1400); log.querySelectorAll('.chat__chips').forEach(x => x.remove()); globo('el', p(tx('Listo, va en tu pedido.', 'Done, it’s in your order.')) + SEGUIR()); baja(); guarda(); }
  });
  return { dice, conIA: CON_IA, avisa(t, pasos = []) { globo('el', p(esc(t)) + (pasos.length ? `<ol class="chat__pasos">${pasos.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : '')); baja(); } };
})();
