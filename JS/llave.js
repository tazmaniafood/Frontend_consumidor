/* Mi Llave: el asistente de la tienda (todas las páginas).
   Contesta solo, sin internet de por medio: entiende lo que la persona escribe (español o
   inglés), recomienda, resuelve dudas y mete platos al pedido.
   - El menú y los precios NO están aquí: los lee de Pages/*.html e index.html la primera vez
     que se abre, así siempre dice lo mismo que la tienda.
   - Lo que no sabe con certeza (zonas, costo del domicilio, alergias) lo manda a WhatsApp.
   - La charla sigue viva al cambiar de página (sessionStorage) y se borra al cerrar la pestaña.
   Para enseñarle algo nuevo: agrega una línea en SABE (pregunta → respuesta). */
window.Llave = (() => {
  const raiz = new URL('..', document.currentScript.src).href, en = document.documentElement.lang === 'en', tx = (es, i) => en ? i : es;
  const fmt = n => '$' + (n % 1 ? n.toFixed(2) : n), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const norm = s => ' ' + s.toLowerCase().replace(/[;+&\n]|,(?!\d)/g, ' y ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’´`]/g, '').replace(/[^a-z0-9.$]+/g, ' ').replace(/\.(?!\d)/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, chico = matchMedia('(max-width: 719px)');

  /* ---------- 1. El menú, leído de las mismas páginas de la tienda ---------- */
  let menu = null, pidiendo = null;
  const pagina = p => fetch(raiz + p).then(r => { if (!r.ok) throw r.status; return r.text(); }).then(t => new DOMParser().parseFromString(t, 'text/html'));
  function cargar() {
    return pidiendo ||= Promise.all(['Pages/pizza.html', 'Pages/salchipapas.html', 'Pages/mazorcada.html', 'Pages/bebidas.html', 'index.html'].map(pagina)).then(([pz, sa, mz, be, ini]) => {
      const abs = s => new URL(s, raiz + 'Pages/').href, ing = o => [...o.querySelectorAll('.lleva i')].map(i => i.textContent);
      const tams = [...pz.querySelectorAll('[data-g="size"] b, [data-g="size"]')].filter(e => e.dataset.g).map(e => (e.querySelector('b') || e).textContent.trim());
      const pizzas = [...pz.querySelectorAll('[data-g="base"]')].map(o => { const n = o.querySelector('b').textContent, libre = !!o.dataset.custom; return { tipo: 'pizza', libre, n: libre ? n : 'Pizza ' + n, corto: n, ing: ing(o), foto: abs(o.dataset.img), ir: 'Pages/pizza.html?esp=' + encodeURIComponent(n), op: o.dataset.pz.split(',').map((p, i) => ({ l: tams[i], p: +p, linea: libre ? [tams[i], 'Solo masa y queso'] : [tams[i], n] })) }; });
      const plato = (d, pag) => [...d.querySelectorAll('[data-g="base"]')].map(o => ({ tipo: 'plato', n: o.dataset.name, corto: o.querySelector('b').textContent, ing: ing(o), foto: o.dataset.img, ir: `Pages/${pag}.html?esp=` + encodeURIComponent(o.querySelector('b').textContent), op: [{ l: '', p: +o.dataset.p, linea: ['Sin extras'] }] }));
      const extras = [...pz.querySelectorAll('[data-g="ex"]')].map(o => [o.querySelector('b').textContent, +o.dataset.p]), salsas = [...sa.querySelectorAll('[data-g="sa"]')].map(o => [o.querySelector('b').textContent, +o.dataset.p]);
      const bebidas = [...be.querySelectorAll('.bb')].map(b => ({ tipo: 'bebida', n: b.dataset.n, corto: b.dataset.n, ing: [], lata: 'beb beb--' + b.dataset.n.split('-')[0].toLowerCase(), op: [...b.querySelectorAll('.tam')].map(t => ({ l: t.dataset.l, p: +t.dataset.p, linea: ['Bebida'], n: b.dataset.n + ' ' + t.dataset.l })) }));
      const combos = [...ini.querySelectorAll('.combo')].map((c, i) => { const b = c.querySelector('[data-combo]'), im = ini.querySelectorAll('.afiche img')[i]; return { tipo: 'combo', n: b.dataset.combo, corto: c.querySelector('[lang="es"]').textContent, ing: b.dataset.lineas.split('|'), foto: new URL(im.getAttribute('src'), raiz).href, ancha: 1, op: [{ l: '', p: +b.dataset.precio, linea: b.dataset.lineas.split('|') }] }; });
      return menu = { pizzas, salchis: plato(sa, 'salchipapas'), mazorcas: plato(mz, 'mazorcada'), bebidas, combos, extras, salsas };
    }).catch(e => { pidiendo = null; throw e; });
  }
  const comida = () => [...menu.salchis, ...menu.pizzas.filter(p => !p.libre), ...menu.mazorcas];

  /* ---------- 2. Lo que se pinta ---------- */
  const chip = (t, d) => `<button type="button" class="llave__chip" data-di="${esc(d || t)}">${esc(t)}</button>`, chips = L => `<div class="llave__chips">${L.map(x => Array.isArray(x) ? chip(...x) : chip(x)).join('')}</div>`;
  const p = t => `<p>${t}</p>`, ir = (t, u) => `<a class="llave__ir" href="${raiz + u}">${esc(t)}</a>`;
  const wa = (t, msg) => `<a class="llave__ir llave__wa" target="_blank" rel="noopener" href="https://wa.me/${Checkout.WA}?text=${encodeURIComponent(msg)}">${esc(t)}</a>`;
  const boton = (d, o, solo) => `<button type="button" data-meter='${esc(JSON.stringify({ name: o.n || d.n, lines: o.linea, unit: o.p })).replace(/'/g, '&#39;')}'>${o.l && !solo ? `<span>${esc(o.l.replace('Personal (lata)', tx('Lata', 'Can')))}</span> ` : `<span>${tx('Agregar', 'Add')}</span> `}<b>${fmt(o.p)}</b></button>`;
  const ficha = d => `<article class="llave__ficha${d.ancha ? ' ancha' : ''}">${d.lata ? `<i class="${d.lata}"></i>` : `<img src="${esc(d.foto)}" alt="" loading="lazy" onerror="this.src='${raiz}IMG/Pizzas/base-queso.webp?v=82'">`}<div><h3 lang="es">${esc(d.tipo === 'combo' ? d.corto : d.n)}</h3>${d.ing.length ? `<p>${esc(d.ing.join(', '))}</p>` : ''}${d.ir ? ir(tx('Ponerle extras', 'Add extras'), d.ir) : ''}</div><div class="llave__op">${d.op.map(o => boton(d, o)).join('')}</div></article>`;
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
    const P = c => menu.pizzas.find(x => norm(x.corto).trim() === c);
    if (hay(t, / hawai+an/)) return P('hawaiana'); if (hay(t, / ay dios/)) return P('ay dios mio'); if (hay(t, / tropical/)) return P('tropical'); if (hay(t, / californian/)) return P('californiana'); if (hay(t, / (4k|4 k|cuatro k) /)) return P('la 4k'); if (hay(t, / legendari/)) return P('legendaria');
    if (hay(t, / rebosa/)) return menu.salchis[1]; if (hay(t, / mazorca/)) return menu.mazorcas[0]; if (hay(t, / la pal filo | salchi\w* (pal filo|clasica|normal|sencilla) /)) return menu.salchis[0];
    if (hay(t, / pizzas? (de |con )?(pepperoni|peperoni) | (pepperoni|peperoni) pizzas? /)) return P('pepperoni'); if (hay(t, / pizzas? de (camaron|camarones) | shrimp pizza /)) return P('camarones');
    if (hay(t, / (coca|cocas|coke|cokes|cocacola|coca cola) /)) return menu.bebidas.find(b => /coca/i.test(b.n)); if (hay(t, / pepsis? /)) return menu.bebidas.find(b => /pepsi/i.test(b.n)); if (hay(t, / sprites? /)) return menu.bebidas.find(b => /sprite/i.test(b.n));
    return null;
  }
  const QUIERE = / (quiero|quisiera|dame|deme|agrega\w*|ponme|pon|mandame|pido|anade\w*|metele|mete|add|want|give me|get me|ill have|ill take|id like|i would like|order) /;
  /* sinónimos: lo que dice la gente → cómo se llama en el menú */
  const INGR = [[/ (pollo|chicken) /, /pollo/i, tx('pollo', 'chicken')], [/ (carne|res|beef|meat) /, /carne/i, tx('carne', 'beef')], [/ (camaron|camarones|mariscos?|shrimp|seafood) /, /camar/i, tx('camarón', 'shrimp')], [/ (tocineta|tocino|bacon) /, /toci/i, tx('tocineta', 'bacon')], [/ (jamon|ham) /, /jam[oó]n/i, tx('jamón', 'ham')], [/ (pina|pineapple) /, /pi[ñn]a/i, tx('piña', 'pineapple')], [/ (champinon|champinones|hongos?|mushrooms?) /, /champi/i, tx('champiñones', 'mushrooms')], [/ (maiz|corn) /, /ma[ií]z/i, tx('maíz', 'corn')], [/ (chorizo) /, /chorizo/i, 'chorizo'], [/ (pepperoni|peperoni) /, /pepper/i, 'pepperoni'], [/ (queso|cheese) /, /queso/i, tx('queso', 'cheese')], [/ (salchicha|sausage) /, /salchicha/i, 'salchicha'], [/ (cerdo|puerco|marrano|pork) /, /jam[oó]n|toci|chorizo|salchicha|pepper/i, tx('cerdo', 'pork')], [/ (pimenton|pimiento|bell pepper) /, /pim/i, tx('pimentón', 'bell pepper')]];

  let espera = null; /* lo que falta para terminar de agregar algo: { d, q } */
  let cola = [];
  const suma = (d, o, q) => { Cart.add({ name: o.n || d.n, lines: o.linea, unit: o.p, q }); return `${q > 1 ? q + 'x ' : ''}<b lang="es">${esc(o.n || d.n)}</b>${o.l && d.tipo === 'pizza' ? ' ' + esc(o.l) : ''}, ${fmt(o.p * q)}`; };
  const SEGUIR = () => chips([[tx('Algo de tomar', 'Something to drink')], [tx('Ver mi pedido', 'View my order')], [tx('Quiero algo más', 'Something else')]]);
  function preguntaTam(d, q) { espera = { d, q }; return p(tx(`¿De qué tamaño la <b>${esc(d.n)}</b>?`, `What size for the <b>${esc(d.n)}</b>?`)) + chips(d.op.map(o => [o.l.replace('Personal (lata)', tx('Lata', 'Can')) + ' ' + fmt(o.p), o.l])); }
  /* sigue con lo que quedó en fila (primero lo que ya está completo) y al final cuenta qué entró */
  const cual = ({ d, t }) => d.op.length === 1 ? 0 : d.tipo === 'bebida' ? tamBebida(t) : tamPizza(t);
  function despacha(listo) {
    cola.sort((a, b) => (cual(a) < 0) - (cual(b) < 0));
    while (cola.length) {
      const { d, q } = cola[0], k = cual(cola.shift());
      if (k < 0) return (listo.length ? p(tx('Va en tu pedido: ', 'In your order: ') + listo.join('; ') + '.') : '') + preguntaTam(d, q);
      listo.push(suma(d, d.op[k], q));
    }
    return p(tx('Listo, va en tu pedido: ', 'Done, in your order: ') + listo.join('; ') + '.') + SEGUIR();
  }

  const abierto = () => document.documentElement.dataset.abierto === 'si', horario = () => document.querySelector('[data-horario]')?.textContent.trim().replace(/^(Cerrado|Closed) /, '$1: ') || '';
  const PORWA = tx('Preguntar por WhatsApp', 'Ask on WhatsApp');

  /* ---------- 4. Lo que sabe: [cómo lo preguntan, qué responde] ----------
     Se revisa de arriba a abajo y gana la primera que encaje. */
  const SABE = [
    [/ (hamburguesas?|burgu?ers?|perros?|hot ?dogs?|empanadas?|arepas?|alitas|wings|tacos?) /, () => p(tx('Eso no lo vendemos. Lo nuestro es salchicosteña, pizza y mazorcada.', 'We don’t sell that. We do salchicosteñas, pizza and mazorcada.')) + chips([['Salchicosteñas'], ['Pizza'], ['Mazorcada']])],
    [/ (alergi\w*|allerg\w*|celiac\w*|gluten|lactosa|lactose|intoleran\w*|mani|nuts?) /, () => p(tx('Con alergias no me la juego: eso te lo confirma la cocina antes de pedir. Escríbenos qué no puedes comer.', 'I don’t guess with allergies: the kitchen should confirm before you order. Tell us what you can’t eat.')) + wa(PORWA, tx('Hola Pa’l Filo, tengo una alergia y quiero saber qué puedo pedir: ', 'Hi Pa’l Filo, I have an allergy and want to know what I can order: '))],
    [/ (estado de mi pedido|donde (esta|viene|va) mi pedido|mi pedido no llega|se demora|demorado|where is my order|wheres my order|my order is late|order status|cancelar|cancel|devolucion|refund|reembolso|queja|complaint) /, () => p(tx('Eso lo mira una persona del equipo. Escríbenos con el nombre del pedido y te respondemos.', 'Someone on the team will check that. Message us with the name on the order.')) + wa(tx('Escribir por WhatsApp', 'Message us on WhatsApp'), tx('Hola Pa’l Filo, pregunto por mi pedido a nombre de ', 'Hi Pa’l Filo, I’m asking about my order under the name '))],
    [/ (persona real|humano|una persona|alguien|asesor|whatsapp|whats|telefono|numero de|llamar|llamo|human|real person|someone|agent|phone|call) /, () => p(tx('Claro. Por WhatsApp te atiende la gente de Pa’l Filo.', 'Sure. The Pa’l Filo crew answers on WhatsApp.') + (abierto() ? '' : ' ' + esc(horario()) + '.')) + wa(tx('Abrir WhatsApp', 'Open WhatsApp'), tx('Hola Pa’l Filo, tengo una pregunta: ', 'Hi Pa’l Filo, I have a question: '))],
    [/ (catering|evento|eventos|cumpleanos|boda|matrimonio|oficina|event|events|birthday|wedding|office party) /, () => p(tx('Para eventos hacemos catering: bandejas llenas y la gente sirviéndose. Se cotiza según tu fecha y cuántos son.', 'We cater events: full trays and everybody helping themselves. We quote it by date and head count.')) + ir(tx('Ver catering', 'See catering'), 'Pages/catering.html')],
    [/ (horario|horarios|a que hora|que hora|abren|abiertos?|abierta|cierran|cerrados?|atienden|que dias|hours|open|close|closed|closing|what time) /, () => p(tx('Atendemos de miércoles a domingo, de 6 a 11 pm, hora de San José. ', 'We’re open Wednesday to Sunday, 6 to 11 pm, San José time. ') + '<b>' + esc(horario()) + '</b>.') + (abierto() ? '' : p(tx('Igual puedes dejar tu pedido armado y te respondemos al abrir.', 'You can still leave your order and we’ll reply when we open.')))],
    [/ (pagar|pago|pagos|tarjeta|efectivo|apple pay|google pay|zelle|venmo|cash|card|pay|payment) /, t => hay(t, / (quiero pagar|ir a pagar|ya quiero pagar|checkout) /) ? miPedido() : p(tx('En efectivo al recibir, o con tarjeta, Apple Pay o Google Pay con un link seguro que te mandamos por WhatsApp.', 'Cash when you get it, or card, Apple Pay or Google Pay through a secure link we send on WhatsApp.')) + (hay(t, / (zelle|venmo) /) ? p(tx('Zelle y Venmo no aparecen entre los pagos de la página; pregúntanos por WhatsApp.', 'Zelle and Venmo aren’t listed on our site; ask us on WhatsApp.')) + wa(PORWA, tx('Hola Pa’l Filo, ¿reciben Zelle o Venmo?', 'Hi Pa’l Filo, do you take Zelle or Venmo?')) : '')],
    [/ (recoger|recojo|recogerlo|direccion|ubicacion|ubicados|donde (quedan|estan|es)|local|pickup|pick up|address|location|where are you|where) /, () => p(tx('Estamos en San José, California. Si lo recoges tú, escoge “Yo lo recojo” al terminar y te damos la dirección por WhatsApp.', 'We’re in San José, California. For pickup, choose “Pickup” at checkout and we’ll send you the address on WhatsApp.')) + chips([[tx('¿Y a domicilio?', 'What about delivery?')]])],
    [/ (domicilios?|entregan?|llevan|envios?|envian|delivery|deliver|entrega|zona|zonas|cuanto (se )?demoran?|how long) /, () => p(tx('Sí llevamos a domicilio. El costo, la zona y la demora te los confirma el equipo por WhatsApp según tu dirección.', 'Yes, we deliver. The team confirms cost, area and time on WhatsApp, based on your address.')) + wa(tx('Preguntar por mi zona', 'Ask about my area'), tx('Hola Pa’l Filo, ¿llevan a esta dirección? ', 'Hi Pa’l Filo, do you deliver to this address? '))],
    [/ (vegetarian\w*|vegan\w*|sin carne|no meat|meatless) /, t => { const d = menu.pizzas.find(x => x.libre), v = menu.extras.filter(([n]) => /champi|piña|maíz|cebolla|pimentón|tomate|jalapeño/i.test(n)); return p(tx('Las de la casa todas llevan carne. La tuya es la pizza a tu gusto: masa y queso, y le pones ', 'All the house dishes have meat. Go for the build-your-own pizza: dough and cheese, then add ') + `<span>${esc(v.map(x => x[0]).join(', '))}</span>.` + (hay(t, / vegan/) ? ' ' + tx('Eso sí: lleva queso, vegana no es.', 'It does have cheese, so it isn’t vegan.') : '')) + p(tx('Se hace en la misma cocina donde se prepara carne.', 'It’s made in the same kitchen where we cook meat.')) + ir(tx('Armar mi pizza', 'Build my pizza') + ' ' + tx('desde ', 'from ') + fmt(d.op[0].p), 'Pages/pizza.html'); }],
    [/ (salsas?|sauces?) /, () => p(tx('La salsa va aparte. Las que hay: ', 'Sauce comes on the side. We have: ') + `<span lang="es">${esc(menu.salsas.map(s => s[0].replace(/^Salsa (de )?/, '')).join(', '))}</span>. ` + tx(`Extra vale ${fmt(menu.salsas[0][1])} cada una.`, `Extra is ${fmt(menu.salsas[0][1])} each.`))],
    [/ (toppings?|extras?|ingredientes|ponerle|agregarle) /, () => p(tx('Estos son los extras: ', 'These are the extras: ') + `<span>${menu.extras.map(([n]) => esc(n)).join(', ')}</span>. ` + tx(`Van de ${fmt(Math.min(...menu.extras.map(e => e[1])))} a ${fmt(Math.max(...menu.extras.map(e => e[1])))}.`, `From ${fmt(Math.min(...menu.extras.map(e => e[1])))} to ${fmt(Math.max(...menu.extras.map(e => e[1])))}.`)) + chips([[tx('Quiero una pizza', 'I want a pizza'), 'pizza'], [tx('Quiero una salchicosteña', 'I want a salchicosteña'), 'salchicosteña']])],
    [/ (tamanos?|que tan grande|sizes?|how big|pulgadas|inches|porciones|slices) /, () => p(tx('Las pizzas vienen en Personal, Medium y Familiar. Las pulgadas exactas pregúntalas por WhatsApp.', 'Pizzas come in Personal, Medium and Familiar (family). Ask us on WhatsApp for the exact inches.')) + wa(PORWA, tx('Hola Pa’l Filo, ¿de cuántas pulgadas son las pizzas?', 'Hi Pa’l Filo, how many inches are the pizzas?'))],
    [/ (mitad|half) /, () => p(tx('Sí: mitad y mitad, o en cuartos con cuatro sabores.', 'Yes: half and half, or four flavors in quarters.')) + ir(tx('Armarla', 'Build it'), 'Pages/pizza.html')],
    [/ (ver mi pedido|mi pedido|carrito|checkout|view my order|my order|my cart|cart) /, () => miPedido()],
    [/ (que es|que son|que significa|que quiere decir|whats? (is|are)?|what does|meaning) (el |la |los |las |un |una |a |an |the )?(filo) /, () => p(tx('<b>Filo</b> es hambre, pero de la brava. “Tengo un filo” es que te comes lo que sea.', '<b>Filo</b> is hunger, the serious kind. “Tengo filo” means you could eat anything.'))],
    [/ (que es|que son|que trae|que lleva|whats? (is|are|in|on)?) .*(salchi\w*) /, () => p(tx('Papas con salchicha, pollo, carne, chorizo, maíz, lechuga y queso, todo en un plato. Es lo nuestro.', 'Fries piled with sausage, chicken, beef, chorizo, corn, lettuce and cheese. It’s our signature.')) + fichas(menu.salchis)],
    [/ (gracias|thank you|thanks|chevere|listo|perfecto|great|cool) /, () => p(tx('¡Con gusto, mi llave!', 'Anytime, mi llave!')) + (contar() ? chips([[tx('Ver mi pedido', 'View my order')]]) : '')],
  ];
  const contar = () => +(document.getElementById('cnt')?.textContent || 0);
  function miPedido() { if (!contar()) return p(tx('Todavía no llevas nada. ¿Te recomiendo algo?', 'Nothing in there yet. Want a suggestion?')) + INICIO(); setTimeout(() => Cart.abrir(true), quieto ? 0 : 350); return p(tx('Aquí está tu pedido.', 'Here’s your order.')); }
  const INICIO = () => chips([[tx('¿Qué me recomiendas?', 'What’s good here?')], [tx('Salchicosteñas', 'Salchicosteñas')], ['Pizza'], ['Combos'], [tx('¿Están abiertos?', 'Are you open?')], [tx('¿Llevan a domicilio?', 'Do you deliver?')]]);
  const CUANTOS = () => p(tx('Depende del filo que tengas. ¿Cuántos son?', 'Depends how hungry you are. How many of you?')) + chips([[tx('Yo solo', 'Just me')], [tx('Somos dos', 'Two of us')], [tx('Somos cuatro', 'Four of us')], [tx('Lo más lleno', 'The most loaded')]]);
  function gente(n) {
    if (n >= 10) return p(tx(`Para ${n} ya es un evento: ahí te conviene el catering.`, `For ${n}, go with catering.`)) + ir(tx('Ver catering', 'See catering'), 'Pages/catering.html');
    const c = menu.combos[n <= 1 ? 0 : n === 2 ? 1 : 2];
    return p(n <= 1 ? tx('Para ti solo, este combo. O si el filo es serio, La Rebosá.', 'Just for you, this combo. Or if you’re really hungry, La Rebosá.') : n === 2 ? tx('Para dos, este combo. Todo por un solo precio.', 'For two, this combo. One price for all of it.') : n <= 4 ? tx('Para el parche, este combo.', 'For the crew, this combo.') : tx(`Para ${n}, arranca con este combo y súmale una salchicosteña para picar entre todos.`, `For ${n}, start with this combo and add a salchicosteña to share.`)) + fichas(n === 2 || (n > 2 && n < 5) ? [c] : n <= 1 ? [c, menu.salchis[1]] : [c, menu.salchis[0]]);
  }

  function responde(texto) {
    const t = norm(texto);
    /* contestó el tamaño que faltaba */
    if (espera) { const { d, q } = espera, k = d.tipo === 'bebida' ? tamBebida(t) : tamPizza(t); espera = null; if (k >= 0) return despacha([suma(d, d.op[k], q)]); if (cola.length) cola = []; }
    if (/^ (hola|buenas|buenos dias|buenas noches|buenas tardes|hey|hi|hello|ey|epa|que mas|quiubo|good evening)( \w+)? $/.test(t)) return p(tx('¡Epa, mi llave! ¿De qué tienes filo?', '¡Epa! What are you hungry for?')) + INICIO();

    const sin = t.match(/ (sin|without|no) (\w+) /), dx = platoEn(t);
    /* pide platos: "dame dos hawaianas familiares y una coca". Con sin/extra se arma en su página */
    if (dx && !hay(t, / (que (trae|lleva|tiene|es)|ingredientes|cuanto|precio|vale|cuesta|how much|price|whats|what is) /)) {
      const partes = t.trim().split(/ y | and | con una? | con | with an? | mas /).map(s => ' ' + s.trim() + ' '), L = partes.map(s => ({ t: s, d: platoEn(s), q: cuantos(s) })).filter(x => x.d);
      const especial = sin || hay(t, / (extra|doble|double) /) || partes.some(s => !platoEn(s) && INGR.some(([r]) => r.test(s)));
      if (especial) return p(sin ? tx('Se puede. Agrégala y escribe eso en “¿Algo para la cocina?” al terminar el pedido.', 'You can. Add it, then write that under “Anything for the kitchen?” at checkout.') : tx('Para ponerle extras, tócala en “Ponerle extras”.', 'To add toppings, tap “Add extras”.')) + fichas([...new Set(L.length ? L.map(x => x.d) : [dx])]);
      if (hay(t, QUIERE) || new RegExp('^ ' + NN + ' ').test(t) || (L.length > 1)) { if (!L.length) L.push({ t, d: dx, q: cuantos(t) }); if (L.length === 1) L[0].t = t; 
        /* lo que no se entendió se dice: nunca se pierde callado */
        const perdido = partes.filter(x => !platoEn(x)).map(x => x.replace(QUIERE, ' ').replace(new RegExp(' (' + 'por favor|porfa|please|me|te|le|tambien|also|para llevar|gracias|thanks|hola|buenas|hi|hello' + ')(?= )', 'g'), ' ').trim()).filter(x => x.length > 2);
        cola = L; const res = despacha([]); return perdido.length ? p(tx(`No te entendí esto: “${esc(perdido.join(', '))}”. Escríbemelo de otra forma.`, `I didn’t get this part: “${esc(perdido.join(', '))}”. Try saying it another way.`)) + res : res; }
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
      if (L.length) return p(no ? tx(`Sin ${nn} tienes:`, `Without ${nn}:`) : tx(`Con ${nn} tienes:`, `With ${nn}:`)) + fichas(L.slice(0, 4)) + (L.length > 4 ? ir(tx('Ver todas las pizzas', 'See all pizzas'), 'Pages/pizza.html') : '');
      return p(no ? tx(`Los platos de la casa llevan ${nn}. Arma una pizza a tu gusto y le pones solo lo que quieras.`, `The house dishes have ${nn}. Build your own pizza with just what you like.`) : tx('Eso junto no viene en un plato de la casa, pero se lo puedes poner a una pizza.', 'No house dish has that combination, but you can add it to a pizza.')) + ir(tx('Armar mi pizza', 'Build my pizza'), 'Pages/pizza.html');
    }
    if (hay(t, / (combos?|promo|promocion|oferta|deal|deals|specials?) /)) return p(tx('Tres combos, cada uno con todo por un solo precio:', 'Three combos, one price for everything in each:')) + fichas(menu.combos);
    if (hay(t, / (salchi\w*|papas|fries|loaded fries) /)) return p(tx('Lo más nuestro. La Rebosá es la misma con camarones y tocineta.', 'Our signature. La Rebosá is the same, plus shrimp and bacon.')) + fichas(menu.salchis);
    if (hay(t, / pizzas? /)) return p(tx('Hay ocho de la casa. Estas son para empezar:', 'Eight house pizzas. Start with these:')) + fichas(menu.pizzas.filter(d => /hawaiana|ay dios|4k/i.test(d.n))) + ir(tx('Ver las ocho', 'See all eight'), 'Pages/pizza.html');
    if (hay(t, / (bebidas?|tomar|gaseosas?|refrescos?|sodas?|drinks?|sed|thirsty) /)) return p(tx('Bien frías:', 'Ice cold:')) + fichas(menu.bebidas);
    if (hay(t, / (menu|carta|que venden|que tienen|que hay|what do you (have|sell)|algo mas|something else|everything) /)) return p(tx('Salchicosteñas, pizza, mazorcada y bebidas. ¿Por dónde empezamos?', 'Salchicosteñas, pizza, mazorcada and drinks. Where do we start?')) + chips([['Salchicosteñas'], ['Pizza'], ['Mazorcada'], ['Combos'], [tx('Bebidas', 'Drinks')]]);
    if (hay(t, / (mas llen\w*|mas grande|harto|cule filo|mucho filo|mucha hambre|loaded|starving|hungry) /)) return p(tx('Entonces La Rebosá o La 4K: las dos más llenas de la casa.', 'Then La Rebosá or La 4K: the two most loaded in the house.')) + fichas([menu.salchis[1], menu.pizzas.find(x => /4k/i.test(x.n))]);
    if (hay(t, / (recomiend\w*|recomendacion|sugier\w*|que pido|no se que|que es lo mejor|mas vendid\w*|recommend\w*|suggest\w*|whats good|best|popular|hambre|filo|ayuda|help) /)) return CUANTOS();
    if (hay(t, / (precios?|cuanto|vale|cuesta|how much|prices?) /)) return p(tx(`Salchicosteñas desde ${fmt(menu.salchis[0].op[0].p)}, pizza desde ${fmt(Math.min(...menu.pizzas.filter(d => !d.libre).map(d => d.op[0].p)))}, mazorcada ${fmt(menu.mazorcas[0].op[0].p)} y bebidas desde ${fmt(menu.bebidas[0].op[0].p)}.`, `Salchicosteñas from ${fmt(menu.salchis[0].op[0].p)}, pizza from ${fmt(Math.min(...menu.pizzas.filter(d => !d.libre).map(d => d.op[0].p)))}, mazorcada ${fmt(menu.mazorcas[0].op[0].p)} and drinks from ${fmt(menu.bebidas[0].op[0].p)}.`)) + chips([['Combos'], ['Salchicosteñas'], ['Pizza']]);
    return p(tx('Esa no me la sé. Te la responde el equipo por WhatsApp, o te ayudo con esto:', 'I don’t know that one. The team can answer on WhatsApp, or I can help with these:')) + wa(PORWA, 'Hola Pa’l Filo: ' + texto) + INICIO();
  }

  /* ---------- 5. La ventana ---------- */
  const KEY = 'palfilo-llave-' + (en ? 'en' : 'es');
  const btn = document.createElement('button'), caja = document.createElement('section');
  btn.className = 'llave-btn'; btn.type = 'button'; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'llave');
  btn.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M6 4h20a4 4 0 0 1 4 4v11a4 4 0 0 1-4 4H15l-7 6v-6H6a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4Z" fill="currentColor"/></svg><span>${tx('¿Qué pido?', 'What should I get?')}</span>`;
  caja.className = 'llave'; caja.id = 'llave'; caja.hidden = true; caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-labelledby', 'llaveT');
  caja.innerHTML = `<header class="llave__cab"><img src="${raiz}IMG/Logo-palfilo-sello.png" alt="" width="46" height="46"><div><h2 class="plana" id="llaveT" lang="es">Mi Llave</h2><p>${tx('Asistente automático', 'Automatic assistant')}</p></div><button type="button" class="btn-texto" data-nueva>${tx('Reiniciar', 'Restart')}</button><button type="button" class="cajon__x" data-cerrar aria-label="${tx('Cerrar el chat', 'Close chat')}"></button></header>
    <div class="llave__log" id="llaveLog" role="log" aria-live="polite" tabindex="-1"></div>
    <form class="llave__pie"><label class="sr" for="llaveTx">${tx('Escribe tu mensaje', 'Type your message')}</label><input id="llaveTx" autocomplete="off" enterkeyhint="send" maxlength="240" placeholder="${tx('Ej. somos 3 y tenemos $30', 'E.g. two hawaianas and a Coke')}"><button type="submit" aria-label="${tx('Enviar', 'Send')}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 20V5M5.5 11.5 12 5l6.5 6.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></form>`;
  document.body.append(btn, caja);
  const log = caja.querySelector('.llave__log'), f = caja.querySelector('form'), inp = f.querySelector('input');
  /* lo que pasa dentro del chat no mueve la página de atrás (los combos escuchan la rueda y el dedo) */
  ['wheel', 'touchstart', 'touchmove', 'touchend'].forEach(e => caja.addEventListener(e, x => x.stopPropagation(), { passive: true }));

  const guarda = () => { try { sessionStorage.setItem(KEY, log.innerHTML.slice(-60000)); } catch (e) {} };
  const baja = el => log.scrollTo({ top: el ? el.offsetTop - 14 : log.scrollHeight, behavior: quieto ? 'auto' : 'smooth' });
  function globo(quien, html) { const d = document.createElement('div'); d.className = 'llave__' + quien; if (quien === 'yo') d.textContent = html; else d.innerHTML = html; log.append(d); return d; }
  let turno = Promise.resolve();
  function dice(texto) {
    texto = texto.trim(); if (!texto) return turno;
    log.querySelectorAll('.llave__chips').forEach(c => c.remove());
    const yo = globo('yo', texto); baja();
    return turno = turno.then(async () => {
      const w = globo('el', '<span class="llave__piensa"><i></i><i></i><i></i></span>'); w.setAttribute('aria-hidden', 'true'); baja();
      let r; try { await Promise.all([cargar(), new Promise(ok => setTimeout(ok, quieto ? 0 : 420))]); r = responde(texto); } catch (e) { r = p(tx('No pude leer el menú: revisa tu conexión y vuelve a escribirme.', 'I couldn’t load the menu: check your connection and try again.')) + wa(PORWA, 'Hola Pa’l Filo: ' + texto); }
      w.remove(); globo('el', r); baja(yo); guarda();
    });
  }
  const saluda = () => { globo('el', p(tx('¡Epa! Soy <b lang="es">Mi Llave</b>, así le decimos en la Costa al amigo del alma. Te ayudo a escoger y a pedir.', '¡Epa! I’m <b lang="es">Mi Llave</b>, what we call a close friend back on the Coast. I’ll help you choose and order.')) + p(tx('¿De qué tienes filo?', 'What are you hungry for?')) + INICIO()); };
  try { const v = sessionStorage.getItem(KEY); if (v) log.innerHTML = v; } catch (e) {}
  if (!log.children.length) saluda();

  /* en celular el chat ocupa toda la pantalla y se encoge con el teclado */
  const vv = window.visualViewport, ajusta = () => { const c = chico.matches && !caja.hidden; caja.style.height = c && vv ? vv.height + 'px' : ''; caja.style.top = c && vv ? vv.offsetTop + 'px' : ''; };
  vv?.addEventListener('resize', () => { ajusta(); if (!caja.hidden && document.activeElement === inp) baja(); }); vv?.addEventListener('scroll', ajusta);
  function abrir(o) {
    if (o === !caja.hidden) return; caja.hidden = !o; btn.setAttribute('aria-expanded', o); document.documentElement.classList.toggle('llave-abierta', o); ajusta();
    document.querySelectorAll('.carpa, main, .pie, .barra-pulgar').forEach(x => { x.inert = o && chico.matches; });
    if (o) { cargar().catch(() => {}); log.scrollTop = log.scrollHeight; if (chico.matches) log.focus({ preventScroll: true }); else inp.focus({ preventScroll: true }); } else btn.focus({ preventScroll: true });
  }
  btn.onclick = () => abrir(true);
  caja.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') abrir(false); });
  f.addEventListener('submit', e => { e.preventDefault(); const t = inp.value; inp.value = ''; dice(t); });
  caja.addEventListener('click', e => {
    if (e.target.closest('[data-cerrar]')) return abrir(false);
    if (e.target.closest('[data-nueva]')) { log.replaceChildren(); espera = null; cola = []; saluda(); guarda(); return inp.focus(); }
    const c = e.target.closest('[data-di]'); if (c) return void dice(c.dataset.di);
    const m = e.target.closest('[data-meter]'); if (m) { Cart.add({ ...JSON.parse(m.dataset.meter), q: 1 }); m.classList.add('va'); setTimeout(() => m.classList.remove('va'), 1400); log.querySelectorAll('.llave__chips').forEach(x => x.remove()); globo('el', p(tx('Listo, va en tu pedido.', 'Done, it’s in your order.')) + SEGUIR()); baja(); guarda(); }
  });
  return { abrir, dice };
})();
