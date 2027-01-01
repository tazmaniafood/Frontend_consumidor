/* Terminar el pedido (todas las páginas). Se abre desde el carrito con Checkout.open(cart).
   A dónde va, cómo se paga y listo: el pedido entra al panel (POST /api/pedidos).
   - Solo a domicilio: no hay local.
   - Los datos se guardan en este dispositivo mientras se escriben (si la persona quiere) y la
     próxima vez salen ya puestos, resumidos en una línea con "Cambiar".
   - Si algo falla se dice y el pedido no se pierde. Cada pedido lleva una clave: reintentar no lo repite.
   - Con tarjeta se paga en la página de Stripe y se vuelve con ?pago=<clave>: aquí se le pregunta al
     servidor si quedó pago. Si los pagos en línea están apagados, el negocio manda el link al celular.
   - ?prueba=1 prende lo que se está probando (pago con la clave de prueba y la IA del chat) solo en esa pestaña.
   Checkout.mandar(ruta, datos) también lo usan catering y el asistente. */
window.Checkout = (() => {
  const KEY = 'palfilo-cliente';
  const en = document.documentElement.lang === 'en', tx = (es, i) => en ? i : es, fmt = n => '$' + n.toFixed(2);
  const STRIPE = new URL('../IMG/Pagos/stripe.png?v=50', document.currentScript.src).href;
  let mem = {}; try { mem = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem('taz-cliente') || '{}') || {}; } catch (e) {}
  if (mem.dir && !mem.calle) mem.calle = mem.dir; /* datos guardados con el formulario viejo */
  let cart = [];
  const prueba = (() => { try { const q = new URLSearchParams(location.search).get('prueba'); if (q === '1') sessionStorage.setItem('palfilo-prueba', '1'); if (q === '0') sessionStorage.removeItem('palfilo-prueba'); return sessionStorage.getItem('palfilo-prueba') === '1'; } catch (e) { return false; } })();
  let enLinea = false; /* lo dice el servidor: ¿se puede pagar aquí mismo? */

  const campo = (n, label, at, extra = '') => `<div class="ck-in${extra}"><label for="ck-${n}">${label}</label><input id="ck-${n}" name="${n}" ${at} aria-describedby="ck-${n}-e"><p class="ck-mal" id="ck-${n}-e" hidden></p></div>`;
  /* una parte de la dirección: van todas en la misma caja y los avisos salen debajo */
  const parte = (n, label, at, extra = '') => `<div class="ck-in${extra}"><label for="ck-${n}">${label}</label><input id="ck-${n}" name="${n}" ${at}${/calle|ciudad/.test(n) ? ` aria-describedby="ck-${n}-e"` : ''}></div>`;
  const opc = (g, v, t, s, logo = '') => `<label class="ck-op"><input type="radio" name="${g}" value="${v}">${logo}<span><b>${t}</b><small${v === 'stripe' ? ' id="ckConTarjeta"' : ''}>${s}</small></span></label>`;
  const opcional = `<i>${tx('opcional', 'optional')}</i>`;
  const dlg = document.createElement('dialog'); dlg.className = 'ck'; dlg.setAttribute('aria-labelledby', 'ckT');
  const ICO = { efectivo: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="8" width="26" height="16" rx="3"/><circle cx="16" cy="16" r="3.6"/><path d="M8 13v6M24 13v6"/></svg>', stripe: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="26" height="18" rx="3"/><path d="M3 13h26M8 20h5"/></svg>' };
  dlg.innerHTML = `
<form class="ck-f" novalidate>
  <div class="ck-h"><h2 id="ckT" class="plana">${tx('Tu pedido va para…', 'Your order goes to…')}</h2><button type="button" class="ck-x" data-ck="close" aria-label="${tx('Volver a mi pedido', 'Back to my order')}"></button></div>
  <div class="ck-b">
    <p class="ck-aviso" id="ckPrueba" hidden>${tx('Prueba: no se cobra nada. En Stripe usa la tarjeta 4242 4242 4242 4242, cualquier fecha que no haya pasado y cualquier código.', 'Test mode: nothing is charged. On Stripe use card 4242 4242 4242 4242, any future date and any code.')}</p>
    <p class="ck-aviso" id="ckCerrado" hidden></p>
    <fieldset data-paso="datos"><legend class="sr">${tx('A dónde lo llevamos', 'Where to')}</legend>
      <div class="ck-resumen" id="ckResumen" hidden><p></p><button type="button" class="btn-texto" data-ck="cambiar">${tx('Cambiar', 'Change')}</button></div>
      <div class="ck-campos" id="ckCampos">
        ${campo('nombre', tx('Nombre', 'Name'), 'autocomplete="name" autocapitalize="words" enterkeyhint="next"')}
        ${campo('cel', tx('Celular', 'Phone'), 'type="tel" inputmode="tel" autocomplete="tel" placeholder="(650) 555-0123" enterkeyhint="next"')}
        <div class="ck-dir" role="group" aria-labelledby="ckDirT"><p class="ck-dir__t" id="ckDirT">${tx('Dirección', 'Address')}</p>
          <div class="ck-dir__caja">
            ${parte('calle', tx('Calle y número', 'Street and number'), 'autocomplete="address-line1" enterkeyhint="next"', ' ancho')}
            ${parte('apto', tx('Apto', 'Apt') + ' ' + opcional, 'autocomplete="address-line2" enterkeyhint="next"')}
            ${parte('ciudad', tx('Ciudad', 'City'), 'autocomplete="address-level2" autocapitalize="words" enterkeyhint="next"')}
            ${parte('ref', tx('Cómo llegar', 'Directions') + ' ' + opcional, `placeholder="${tx('Portón azul, timbre 4', 'Blue gate, bell 4')}" enterkeyhint="done"`, ' ancho')}
          </div>
          <p class="ck-mal" id="ck-calle-e" hidden></p><p class="ck-mal" id="ck-ciudad-e" hidden></p>
        </div>
        <label class="ck-check"><input type="checkbox" name="recordar" checked><span>${tx('Recordar mis datos', 'Remember my details')}</span></label>
      </div>
    </fieldset>
    <fieldset data-paso="pago"><legend>${tx('¿Cómo pagas?', 'How will you pay?')}</legend>
      <div class="ck-ops">${opc('pago', 'efectivo', tx('Efectivo', 'Cash'), tx('Cuando te llegue', 'When it arrives'), ICO.efectivo)}${opc('pago', 'stripe', tx('Tarjeta', 'Card'), tx('Te mandamos el link de pago al celular', 'We text you a payment link'), ICO.stripe)}</div>
      <p class="ck-mal" id="ck-pago-e" hidden></p>
    </fieldset>
    <details class="ck-nota"><summary>${tx('Dejarle una nota a la cocina', 'Leave the kitchen a note')}</summary><div class="ck-in"><label class="sr" for="ck-nota">${tx('Nota para la cocina', 'Note for the kitchen')}</label><textarea id="ck-nota" name="nota" rows="2" maxlength="200" placeholder="${tx('Ej. sin cebolla, soy alérgico al camarón', 'E.g. no onion, I’m allergic to shrimp')}"></textarea></div></details>
  </div>
  <div class="ck-pie"><p class="ck-mal" id="ckFallo" role="alert" hidden></p><button type="submit" class="btn btn--primario ck-go"><span id="ckVa">${tx('Pedir', 'Place order')}</span><b id="ckTot">$0.00</b></button></div>
</form>
<div class="ck-listo" id="ckListo" hidden tabindex="-1"><p class="ck-num letrero" id="ckNum"></p><h2 class="plana" id="ckGracias"></h2><p id="ckSigue"></p><a class="btn btn--primario btn--grande" id="ckPagar" hidden></a><button type="button" class="btn btn--primario btn--grande" id="ckFin" data-ck="fin">${tx('Listo', 'Done')}</button></div>`;
  document.body.append(dlg);
  const f = dlg.querySelector('form'), $ = s => dlg.querySelector(s), v = k => f[k].value.trim();

  /* (650) 555-0123 mientras se escribe; con + adelante se deja como la persona lo ponga */
  const digitos = s => { let d = s.replace(/\D/g, ''); if (d.length === 11 && d[0] === '1') d = d.slice(1); return d; };
  const bonito = s => { if (s.trim().startsWith('+') && !/^\+1/.test(s.trim())) return s; const d = digitos(s).slice(0, 10); return d.length < 4 ? d : d.length < 7 ? `(${d.slice(0, 3)}) ${d.slice(3)}` : `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`; };
  const REGLAS = {
    nombre: () => v('nombre') ? '' : tx('Escribe tu nombre', 'Enter your name'),
    cel: () => { const s = v('cel'), n = digitos(s).length; return !s ? tx('Escribe tu celular', 'Enter your phone number') : (s.startsWith('+') && !/^\+1/.test(s) ? n >= 8 : n === 10) ? '' : tx('Deben ser 10 números. Si no es de EE. UU., empieza con +', 'It should have 10 digits. Outside the US, start with +'); },
    calle: () => /\S{1,}.*\d|\d.*\S/.test(v('calle')) ? '' : v('calle') ? tx('Falta el número de la casa', 'The house number is missing') : tx('Escribe la calle y el número', 'Enter the street and number'),
    ciudad: () => v('ciudad') ? '' : tx('Escribe la ciudad', 'Enter the city'),
    pago: () => f.pago.value ? '' : tx('Escoge cómo pagas', 'Choose how you’ll pay'),
  };
  function revisar(k, callado) {
    const m = REGLAS[k](); if (callado) return !m;
    const p = $('#ck-' + k + '-e'), i = $('#ck-' + k); p.textContent = m; p.hidden = !m;
    if (i) { i.setAttribute('aria-invalid', m ? 'true' : 'false'); i.closest('.ck-in').classList.toggle('mal', !!m); } else p.closest('fieldset').classList.toggle('mal', !!m);
    return !m;
  }
  const DATOS = ['nombre', 'cel', 'calle', 'apto', 'ciudad', 'ref'];
  function guardar() {
    try {
      if (!f.recordar.checked) { localStorage.removeItem(KEY); localStorage.removeItem('taz-cliente'); return; }
      const o = {}; DATOS.forEach(k => { o[k] = v(k); }); o.pago = f.pago.value; localStorage.setItem(KEY, JSON.stringify(o));
    } catch (e) {}
  }
  let abierto = false; /* los campos se abren si falta algo o si la persona toca "Cambiar" */
  function sync() {
    const lleno = ['nombre', 'cel', 'calle', 'ciudad'].every(k => revisar(k, true)); if (!lleno) abierto = true;
    $('#ckCampos').hidden = !abierto; $('#ckResumen').hidden = abierto;
    $('#ckResumen p').textContent = [v('nombre') + ' · ' + v('cel'), [v('calle'), v('apto'), v('ciudad')].filter(Boolean).join(', ')].filter(Boolean).join('\n');
  }
  f.addEventListener('input', e => {
    const i = e.target;
    if (i.name === 'cel' && i.selectionStart === i.value.length && e.inputType !== 'deleteContentBackward') i.value = bonito(i.value);
    if (REGLAS[i.name] && i.closest('.ck-in')?.classList.contains('mal')) revisar(i.name);
    guardar();
  });
  f.addEventListener('focusout', e => { const k = e.target.name; if (k === 'cel') f.cel.value = bonito(v('cel')); if (REGLAS[k] && e.target.id && v(k)) revisar(k); });
  f.addEventListener('change', e => { const k = e.target.name; if (k === 'pago') { revisar(k); $('#ckVa').textContent = dice(); } guardar(); });
  /* Enter pasa al campo siguiente en vez de enviar a medias */
  f.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.target.tagName !== 'INPUT' || !e.target.id) return; e.preventDefault();
    const c = [...f.querySelectorAll('.ck-in input, .ck-in textarea')].filter(x => x.offsetParent), s = c[c.indexOf(e.target) + 1]; if (s) s.focus(); else e.target.blur();
  });
  const vista = listo => { f.hidden = listo; $('#ckListo').hidden = !listo; if (listo) $('#ckListo').focus(); };
  dlg.addEventListener('click', e => {
    if (e.target === dlg) return dlg.close();
    const a = e.target.closest('[data-ck]')?.dataset.ck; if (!a) return;
    if (a === 'close') dlg.close();
    if (a === 'cambiar') { abierto = true; sync(); f.nombre.focus(); }
    if (a === 'fin') dlg.close();
  });
  dlg.addEventListener('close', () => document.documentElement.classList.remove('ck-open'));

  /* ---------- Lo que viaja al panel ---------- */
  const API = /(^|\.)palfilo\.com$|^localhost$|^127\./.test(location.hostname) ? '/api' : ''; /* en GitHub Pages no hay servidor */
  const nuevaClave = () => crypto.randomUUID?.() || '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (+c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +c / 4).toString(16));
  const SINRED = tx('No pudimos mandarlo. Revisa tu conexión e intenta otra vez: aquí no se borra nada.', 'We couldn’t send it. Check your connection and try again: nothing here gets lost.');
  async function mandar(ruta, datos) {
    if (!API) throw new Error(tx('Esta es la página de prueba. Los pedidos se hacen en palfilo.com.', 'This is the test site. Order at palfilo.com.'));
    const corte = new AbortController(), t = setTimeout(() => corte.abort(), 15000); let r;
    try { r = await fetch(API + ruta, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...datos, idioma: en ? 'en' : 'es' }), signal: corte.signal }); } catch (e) { throw new Error(SINRED); } finally { clearTimeout(t); }
    if (r.status === 429) throw new Error(tx('Van muchos intentos seguidos. Espera unos minutos.', 'Too many tries in a row. Wait a few minutes.'));
    if (r.status === 409) throw new Error(tx('No pudimos confirmar el precio de algo que llevas. Quítalo y vuelve a agregarlo.', 'We couldn’t confirm the price of something in your order. Remove it and add it again.'));
    if (r.status === 502 && ruta === '/pedidos') throw new Error(tx('No se pudo abrir el pago. Intenta otra vez o paga en efectivo.', 'We couldn’t open the payment page. Try again or pay cash.'));
    if (!r.ok) throw new Error(r.status === 400 ? tx('Algo del pedido no quedó bien. Revisa tus datos.', 'Something isn’t right. Check your details.') : SINRED);
    return r.json();
  }
  let clave = nuevaClave(), firma = '', yendo = false;
  const fallo = m => { const p = $('#ckFallo'); p.textContent = m; p.hidden = !m; };
  f.addEventListener('submit', async e => {
    e.preventDefault(); if (yendo) return;
    const mal = ['nombre', 'cel', 'calle', 'ciudad', 'pago'].filter(k => !revisar(k));
    if (mal.length) { const k = mal[0], i = $('#ck-' + k) || f.querySelector(`[name="${k}"]`); if (k !== 'pago') { abierto = true; sync(); } i.focus({ preventScroll: true }); i.closest('.ck-in, fieldset').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return; }
    guardar(); fallo('');
    const cerrado = document.documentElement.dataset.abierto === 'no';
    const datos = { nombre: v('nombre'), celular: v('cel'), pago: f.pago.value,
      direccion: [v('calle'), v('apto') && 'Apto ' + v('apto').replace(/^(apto|apt)\.?\s*/i, ''), v('ciudad')].filter(Boolean).join(', ') + (v('ref') ? ' (' + v('ref') + ')' : ''),
      nota: [v('nota'), cerrado && 'Pidió con el negocio cerrado: es para cuando abran.'].filter(Boolean).join(' · '),
      items: cart.map(i => ({ q: i.q, n: i.name, d: i.lines.filter(l => !/^(Bebida|Sin extras)$/.test(l)).join(' · '), p: i.unit })) };
    /* si cambió algo es otro pedido; si es el mismo, la misma clave: no se repite */
    const esta = JSON.stringify(datos); if (esta !== firma) { firma = esta; clave = nuevaClave(); }
    yendo = true; const go = $('.ck-go'), va = $('#ckVa').textContent; go.disabled = true; $('#ckVa').textContent = tx('Mandando…', 'Sending…');
    try {
      const r = await mandar('/pedidos', { ...datos, clave, ...(prueba ? { prueba: true } : {}), sitio: location.hostname.startsWith('asst.') ? 'asst' : 'tienda', conversacion: charla() });
      /* a pagar: el pedido se queda en el carrito hasta que Stripe diga que sí */
      if (r.pagar && /^https:\/\/checkout\.stripe\.com\//.test(r.pagar)) { $('#ckVa').textContent = tx('Abriendo el pago…', 'Opening payment…'); location.href = r.pagar; return; }
      firma = '';
      $('#ckPagar').hidden = true; $('#ckNum').textContent = '#' + r.numero; $('#ckGracias').textContent = tx('Pedido recibido, ', 'Got it, ') + v('nombre').split(' ')[0];
      $('#ckSigue').textContent = (cerrado ? tx('Lo preparamos apenas abramos. ', 'We’ll make it as soon as we open. ') : '') + (f.pago.value === 'stripe' ? tx('Te mandamos el link de pago al ', 'We’ll text the payment link to ') + v('cel') + '.' : tx('Ten listos ', 'Have ') + fmt(r.total) + tx(' en efectivo. Si necesitamos algo, te buscamos al ', ' ready in cash. If we need anything, we’ll reach you at ') + v('cel') + '.');
      f.nota.value = ''; Cart.vaciar(); Cart.abrir(false); vista(true);
    } catch (x) { fallo(x.message); }
    yendo = false; go.disabled = false; $('#ckVa').textContent = va;
  });

  const dice = () => enLinea && f.pago.value === 'stripe' ? tx('Pagar', 'Pay') : tx('Pedir', 'Place order');
  const charla = () => { try { return localStorage.getItem('palfilo-charla') || undefined; } catch (e) { return undefined; } };
  const suelta = () => { yendo = false; $('.ck-go').disabled = false; $('#ckVa').textContent = dice(); };
  addEventListener('pageshow', e => { if (e.persisted) suelta(); }); /* volvió con "atrás" desde Stripe */

  /* ---------- Pago en línea ---------- */
  let opciones = null;
  const pregunta = () => opciones ||= (API ? fetch(API + '/opciones').then(r => r.ok ? r.json() : {}) : Promise.resolve({})).catch(() => { opciones = null; return {}; });
  async function alistaPago() {
    const o = await pregunta(); enLinea = o.pagos === 'real' || (o.pagos === 'prueba' && prueba);
    if (enLinea) $('#ckConTarjeta').textContent = tx('O Apple Pay y Google Pay, en Stripe', 'Or Apple Pay and Google Pay, on Stripe');
    if (!yendo) $('#ckVa').textContent = dice();
    $('#ckPrueba').hidden = !(enLinea && o.pagos === 'prueba');
  }
  /* de vuelta de Stripe */
  async function volvio(k, sinPagar) {
    const u = new URL(location.href); ['pago', 'volvio'].forEach(x => u.searchParams.delete(x)); history.replaceState(null, '', u);
    const muestra = (num, t, s) => { $('#ckNum').textContent = num; $('#ckGracias').textContent = t; $('#ckSigue').textContent = s; };
    $('#ckPagar').hidden = true; muestra('', tx('Revisando tu pago…', 'Checking your payment…'), ''); vista(true); if (!dlg.open) dlg.showModal(); document.documentElement.classList.add('ck-open');
    let r = null; for (let i = 0; i < (sinPagar ? 1 : 6); i++) { if (i) await new Promise(ok => setTimeout(ok, 1500)); try { const x = await fetch(API + '/pagos/' + encodeURIComponent(k)); r = x.ok ? await x.json() : null; } catch (e) {} if (r?.pagado) break; }
    if (r?.pagado) { Cart.vaciar(); return muestra('#' + r.numero, tx('Pago recibido', 'Payment received'), fmt(r.total) + tx('. Ya está en la cocina. Si necesitamos algo, te buscamos al celular.', '. It’s in the kitchen now. If we need anything, we’ll text you.')); }
    if (r?.url) { const a = $('#ckPagar'); a.href = r.url; a.textContent = tx('Pagar ', 'Pay ') + fmt(r.total); a.hidden = false; $('#ckFin').className = 'btn-texto'; $('#ckFin').textContent = tx('Cambiar mi pedido', 'Change my order'); return muestra('', tx('Falta el pago', 'Payment pending'), tx('Tu pedido entra a la cocina cuando pagues. No se te ha cobrado nada.', 'Your order goes to the kitchen once you pay. You haven’t been charged.')); }
    muestra(r ? '#' + r.numero : '', tx('No vemos el pago todavía', 'We don’t see the payment yet'), tx('Si Stripe te dijo que pagaste, no pagues otra vez: el pedido entra solo apenas se confirme.', 'If Stripe said you paid, don’t pay again: your order goes in as soon as it’s confirmed.'));
  }

  let puesto = false;
  { const q = new URLSearchParams(location.search), k = q.get('pago'); if (API && k && /^[0-9a-f-]{36}$/i.test(k)) addEventListener('load', () => volvio(k, q.has('volvio'))); }
  return { API, prueba, mandar, nuevaClave, bonito, digitos, open(c) {
    cart = c; if (!cart.length) return;
    if (!puesto) { puesto = true; DATOS.forEach(k => { if (mem[k]) f[k].value = mem[k]; }); if (mem.cel) f.cel.value = bonito(mem.cel); if (mem.pago) f.pago.value = mem.pago; }
    abierto = false; vista(false); alistaPago(); $('#ckFin').className = 'btn btn--primario btn--grande'; $('#ckFin').textContent = tx('Listo', 'Done');
    fallo('');
    $('#ckTot').textContent = fmt(cart.reduce((t, i) => t + i.q * i.unit, 0));
    const h = document.querySelector('[data-horario]'), cerrado = document.documentElement.dataset.abierto === 'no'; $('#ckCerrado').hidden = !cerrado; if (cerrado && h) $('#ckCerrado').textContent = h.textContent.replace(' ', ': ') + '. ' + tx('Si pides ahora, lo preparamos al abrir.', 'Order now and we’ll make it when we open.');
    dlg.querySelectorAll('.ck-mal').forEach(p => { p.hidden = true; }); dlg.querySelectorAll('.mal').forEach(x => x.classList.remove('mal'));
    sync(); dlg.showModal(); document.documentElement.classList.add('ck-open'); $('.ck-b').scrollTop = 0;
  } };
})();
