/* Terminar el pedido (todas las páginas). Se abre desde el carrito con Checkout.open(cart).
   1. ¿Cómo lo recibes?  2. Tus datos  3. ¿Cómo pagas?  y arma el mensaje de WhatsApp.
   - Los datos se guardan en este celular mientras se escriben (si la persona quiere) y la
     próxima vez salen ya puestos, resumidos en una línea con "Cambiar".
   - Cada campo avisa lo suyo al salir de él; los nombres de autocomplete dejan que el
     teléfono llene nombre, celular y dirección de una.
   - El sitio no cobra en línea: con Stripe, el negocio manda el link de pago por WhatsApp. */
window.Checkout = (() => {
  const WA = '16506830906', KEY = 'palfilo-cliente';
  const en = document.documentElement.lang === 'en', tx = (es, i) => en ? i : es, fmt = n => '$' + n.toFixed(2);
  const STRIPE = new URL('../IMG/Pagos/stripe.png?v=50', document.currentScript.src).href;
  let mem = {}; try { mem = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem('taz-cliente') || '{}') || {}; } catch (e) {}
  if (mem.dir && !mem.calle) mem.calle = mem.dir; /* datos guardados con el formulario viejo */
  let cart = [];

  const campo = (n, label, at, extra = '') => `<div class="ck-in${extra}"><label for="ck-${n}">${label}</label><input id="ck-${n}" name="${n}" ${at} aria-describedby="ck-${n}-e"><p class="ck-mal" id="ck-${n}-e" hidden></p></div>`;
  const opc = (g, v, t, s, logo = '') => `<label class="ck-op"><input type="radio" name="${g}" value="${v}">${logo}<span><b>${t}</b><small>${s}</small></span></label>`;
  const opcional = `<i>${tx('opcional', 'optional')}</i>`;
  const dlg = document.createElement('dialog'); dlg.className = 'ck'; dlg.setAttribute('aria-labelledby', 'ckT');
  dlg.innerHTML = `
<form class="ck-f" novalidate>
  <div class="ck-h"><button type="button" class="ck-volver" data-ck="close"><span aria-hidden="true">‹</span> ${tx('Mi pedido', 'My order')}</button><h2 id="ckT" class="plana">${tx('Ya casi comes', 'Almost there')}</h2></div>
  <div class="ck-b">
    <p class="ck-aviso" id="ckCerrado" hidden></p>
    <fieldset data-paso="entrega"><legend>${tx('¿Cómo lo recibes?', 'How do you want it?')}</legend>
      <div class="ck-ops">${opc('entrega', 'domicilio', tx('A domicilio', 'Delivery'), tx('Te lo llevamos', 'We bring it to you'))}${opc('entrega', 'local', tx('Yo lo recojo', 'Pickup'), tx('Te damos la dirección por WhatsApp', 'We send you the address on WhatsApp'))}</div>
      <p class="ck-mal" id="ck-entrega-e" hidden></p>
    </fieldset>
    <fieldset data-paso="datos"><legend>${tx('Tus datos', 'Your details')}</legend>
      <div class="ck-resumen" id="ckResumen" hidden><p></p><button type="button" class="btn-texto" data-ck="cambiar">${tx('Cambiar', 'Change')}</button></div>
      <div class="ck-campos" id="ckCampos">
        ${campo('nombre', tx('Nombre', 'Name'), 'autocomplete="name" autocapitalize="words" enterkeyhint="next"')}
        ${campo('cel', tx('Celular', 'Phone'), 'type="tel" inputmode="tel" autocomplete="tel" placeholder="(650) 555-0123" enterkeyhint="next"')}
        <div class="ck-dir" id="ckDir" hidden>
          ${campo('calle', tx('Calle y número', 'Street address'), 'autocomplete="address-line1" enterkeyhint="next"', ' ancho')}
          ${campo('apto', tx('Apto', 'Apt') + ' ' + opcional, 'autocomplete="address-line2" enterkeyhint="next"')}
          ${campo('ciudad', tx('Ciudad', 'City'), 'autocomplete="address-level2" enterkeyhint="next"')}
          ${campo('zip', 'ZIP', 'inputmode="numeric" autocomplete="postal-code" maxlength="5" enterkeyhint="next"')}
          ${campo('ref', tx('Indicaciones', 'Directions') + ' ' + opcional, `placeholder="${tx('Ej. portón azul, timbre 4', 'E.g. blue gate, bell 4')}" enterkeyhint="done"`, ' ancho')}
        </div>
        <label class="ck-check"><input type="checkbox" name="recordar" checked><span>${tx('Recordar mis datos en este dispositivo', 'Remember my details on this device')}</span></label>
      </div>
    </fieldset>
    <fieldset data-paso="pago"><legend>${tx('¿Cómo pagas?', 'How will you pay?')}</legend>
      <div class="ck-ops">${opc('pago', 'efectivo', tx('Efectivo', 'Cash'), tx('Pagas al recibir', 'Pay when you get it'))}${opc('pago', 'stripe', tx('Tarjeta', 'Card'), tx('Link de pago por WhatsApp. También Apple Pay y Google Pay', 'Payment link on WhatsApp. Apple Pay and Google Pay too'), `<img class="ck-logo" src="${STRIPE}" alt="Stripe">`)}</div>
      <p class="ck-mal" id="ck-pago-e" hidden></p>
    </fieldset>
    <fieldset><div class="ck-in"><label for="ck-nota">${tx('¿Algo para la cocina?', 'Anything for the kitchen?')} ${opcional}</label><textarea id="ck-nota" name="nota" rows="2" maxlength="200" placeholder="${tx('Ej. sin cebolla, soy alérgico al camarón', 'E.g. no onion, I’m allergic to shrimp')}"></textarea></div></fieldset>
  </div>
  <div class="ck-pie"><div class="ck-tot"><small id="ckN"></small><b id="ckTot" class="plana">$0.00</b></div><button type="submit" class="btn btn--whatsapp ck-go">${tx('Enviar por WhatsApp', 'Send on WhatsApp')}</button></div>
</form>
<div class="ck-listo" id="ckListo" hidden tabindex="-1"><h2 class="plana">${tx('Falta un toque', 'One more tap')}</h2><p>${tx('Tu pedido quedó escrito en WhatsApp. Dale enviar allá y te respondemos para confirmarlo.', 'Your order is written out in WhatsApp. Hit send there and we’ll reply to confirm.')}</p>
  <button type="button" class="btn btn--primario btn--grande" data-ck="enviado">${tx('Ya lo envié', 'I sent it')}</button><a class="btn btn--secundario" id="ckOtra" target="_blank" rel="noopener">${tx('Abrir WhatsApp otra vez', 'Open WhatsApp again')}</a><button type="button" class="btn-texto" data-ck="corregir">${tx('Corregir algo', 'Fix something')}</button></div>`;
  document.body.append(dlg);
  const f = dlg.querySelector('form'), $ = s => dlg.querySelector(s), v = k => f[k].value.trim(), dom = () => f.entrega.value === 'domicilio';

  /* (650) 555-0123 mientras se escribe; con + adelante se deja como la persona lo ponga */
  const digitos = s => { let d = s.replace(/\D/g, ''); if (d.length === 11 && d[0] === '1') d = d.slice(1); return d; };
  const bonito = s => { if (s.trim().startsWith('+') && !/^\+1/.test(s.trim())) return s; const d = digitos(s).slice(0, 10); return d.length < 4 ? d : d.length < 7 ? `(${d.slice(0, 3)}) ${d.slice(3)}` : `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`; };
  const REGLAS = {
    nombre: () => v('nombre') ? '' : tx('Escribe tu nombre', 'Enter your name'),
    cel: () => { const s = v('cel'), n = digitos(s).length; return !s ? tx('Escribe tu celular', 'Enter your phone number') : (s.startsWith('+') && !/^\+1/.test(s) ? n >= 8 : n === 10) ? '' : tx('Deben ser 10 números. Si no es de EE. UU., empieza con +', 'It should have 10 digits. Outside the US, start with +'); },
    calle: () => !dom() || /\S{1,}.*\d|\d.*\S/.test(v('calle')) ? '' : v('calle') ? tx('Falta el número de la casa', 'The house number is missing') : tx('Escribe la calle y el número', 'Enter the street and number'),
    ciudad: () => !dom() || v('ciudad') ? '' : tx('Escribe la ciudad', 'Enter the city'),
    zip: () => !dom() || /^\d{5}$/.test(v('zip')) ? '' : tx('Son 5 números', '5 digits'),
    entrega: () => f.entrega.value ? '' : tx('Escoge cómo lo recibes', 'Choose delivery or pickup'),
    pago: () => f.pago.value ? '' : tx('Escoge cómo pagas', 'Choose how you’ll pay'),
  };
  function revisar(k, callado) {
    const m = REGLAS[k](); if (callado) return !m;
    const p = $('#ck-' + k + '-e'), i = $('#ck-' + k); p.textContent = m; p.hidden = !m;
    if (i) { i.setAttribute('aria-invalid', m ? 'true' : 'false'); i.closest('.ck-in').classList.toggle('mal', !!m); } else p.closest('fieldset').classList.toggle('mal', !!m);
    return !m;
  }
  const DATOS = ['nombre', 'cel', 'calle', 'apto', 'ciudad', 'zip', 'ref'];
  function guardar() {
    try {
      if (!f.recordar.checked) { localStorage.removeItem(KEY); localStorage.removeItem('taz-cliente'); return; }
      const o = {}; DATOS.forEach(k => { o[k] = v(k); }); o.entrega = f.entrega.value; o.pago = f.pago.value; localStorage.setItem(KEY, JSON.stringify(o));
    } catch (e) {}
  }
  let abierto = false; /* los campos se abren si falta algo o si la persona toca "Cambiar" */
  function sync() {
    $('#ckDir').hidden = !dom();
    const lleno = ['nombre', 'cel', 'calle', 'ciudad', 'zip'].every(k => revisar(k, true)); if (!lleno) abierto = true;
    $('#ckCampos').hidden = !abierto; $('#ckResumen').hidden = abierto;
    $('#ckResumen p').textContent = [v('nombre') + ' · ' + v('cel'), dom() ? [v('calle'), v('apto'), v('ciudad'), v('zip')].filter(Boolean).join(', ') : ''].filter(Boolean).join('\n');
  }
  f.addEventListener('input', e => {
    const i = e.target;
    if (i.name === 'cel' && i.selectionStart === i.value.length && e.inputType !== 'deleteContentBackward') i.value = bonito(i.value);
    if (i.name === 'zip') i.value = i.value.replace(/\D/g, '').slice(0, 5);
    if (REGLAS[i.name] && i.closest('.ck-in')?.classList.contains('mal')) revisar(i.name);
    guardar();
  });
  f.addEventListener('focusout', e => { const k = e.target.name; if (k === 'cel') f.cel.value = bonito(v('cel')); if (REGLAS[k] && e.target.id && v(k)) revisar(k); });
  f.addEventListener('change', e => { const k = e.target.name; if (k === 'entrega' || k === 'pago') { revisar(k); sync(); } guardar(); });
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
    if (a === 'corregir') vista(false);
    if (a === 'enviado') { f.nota.value = ''; Cart.vaciar(); dlg.close(); Cart.abrir(false); }
  });
  dlg.addEventListener('close', () => document.documentElement.classList.remove('ck-open'));

  f.addEventListener('submit', e => {
    e.preventDefault();
    const mal = ['entrega', 'nombre', 'cel', 'calle', 'ciudad', 'zip', 'pago'].filter(k => !revisar(k));
    if (mal.length) { const k = mal[0], i = $('#ck-' + k) || f.querySelector(`[name="${k}"]`); sync(); i.focus({ preventScroll: true }); i.closest('.ck-in, fieldset').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return; }
    guardar();
    const tot = cart.reduce((t, i) => t + i.q * i.unit, 0);
    const msg = ['Hola Pa\'l Filo, quiero hacer este pedido:', ...cart.map(i => `${i.q}x ${i.name} (${i.lines.join('; ')}) - ${fmt(i.q * i.unit)}`), 'Total: ' + fmt(tot),
      ...(v('nota') ? ['', 'Para la cocina: ' + v('nota')] : []), '', 'Nombre: ' + v('nombre'), 'Celular: ' + v('cel'),
      'Pago: ' + (f.pago.value === 'stripe' ? 'Stripe (tarjeta / Apple Pay / Google Pay). Envíenme el link de pago' : 'Efectivo'), dom() ? 'Entrega: A domicilio' : 'Entrega: Yo lo recojo',
      ...(dom() ? ['Dirección: ' + [v('calle'), v('apto') && 'Apto ' + v('apto').replace(/^(apto|apt)\.?\s*/i, ''), v('ciudad'), v('zip')].filter(Boolean).join(', ') + (v('ref') ? ' (' + v('ref') + ')' : '')] : []),
      ...(en ? ['Idioma: inglés'] : [])].join('\n');
    const url = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg); $('#ckOtra').href = url;
    window.open(url, '_blank', 'noopener'); vista(true);
  });

  let puesto = false;
  return { WA, bonito, digitos, open(c) {
    cart = c; if (!cart.length) return;
    if (!puesto) { puesto = true; DATOS.forEach(k => { if (mem[k]) f[k].value = mem[k]; }); if (mem.cel) f.cel.value = bonito(mem.cel); ['entrega', 'pago'].forEach(k => { if (mem[k]) f[k].value = mem[k]; }); }
    abierto = false; vista(false);
    const n = cart.reduce((t, i) => t + i.q, 0); $('#ckN').textContent = n === 1 ? tx('1 producto', '1 item') : n + tx(' productos', ' items');
    $('#ckTot').textContent = fmt(cart.reduce((t, i) => t + i.q * i.unit, 0));
    const h = document.querySelector('[data-horario]'), cerrado = document.documentElement.dataset.abierto === 'no'; $('#ckCerrado').hidden = !cerrado; if (cerrado && h) $('#ckCerrado').textContent = h.textContent + '. ' + tx('Puedes dejar tu pedido escrito y te respondemos al abrir.', 'You can leave your order and we’ll reply when we open.');
    dlg.querySelectorAll('.ck-mal').forEach(p => { p.hidden = true; }); dlg.querySelectorAll('.mal').forEach(x => x.classList.remove('mal'));
    sync(); dlg.showModal(); document.documentElement.classList.add('ck-open'); $('.ck-b').scrollTop = 0;
  } };
})();
