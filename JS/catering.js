/* Catering: las puertas de ocasiones, el resumen de la cotización y el movimiento. La cotización llega al panel, en Mensajes (POST /api/mensajes).
   Usa el envío y el formato de celular de JS/checkout.js. No promete precios ni cupos. */
(() => {
  const f = document.getElementById('ctForm'); if (!f || !window.Checkout) return;
  const en = document.documentElement.lang === 'en', tx = (es, i) => en ? i : es, $ = s => document.getElementById(s), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const v = k => f[k].value.trim();
  const hoy = new Date(), iso = new Date(hoy - hoy.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); 
  try { const m = JSON.parse(localStorage.getItem('palfilo-cliente') || '{}'); ['nombre', 'cel', 'ciudad'].forEach(k => { if (m[k]) f[k].value = m[k]; }); } catch (e) {}

  const gente = () => { const g = f.gente; $('ctGente').textContent = g.value; g.style.setProperty('--p', (g.value - g.min) / (g.max - g.min)); }; gente();
  f.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; f.gente.value = +f.gente.value + +b.dataset.g; gente(); papel(); });

  /* el resumen: una frase que se completa con cada dato */
  const EN = { 'Cumpleaños': 'Birthday', 'Oficina': 'Office event', 'Matrimonio': 'Wedding', 'Otro evento': 'Event' };
  const dias = (l, o) => { const d = new Date(v('fecha') + 'T12:00'); return isNaN(d) ? '' : d.toLocaleDateString(l, o); };
  const otro = () => f.tipo.value === 'Otro evento', corta = () => otro() && v('idea') && v('idea').length <= 60; /* la idea corta reemplaza a "Otro evento" */
  const idea = () => { $('ctIdea').hidden = !otro(); };
  function papel() {
    idea(); const t = corta() ? v('idea') : f.tipo.value, dia = v('fecha') && dias(en ? 'en-US' : 'es', { day: 'numeric', month: 'long' });
    $('ctResumen').textContent = (t ? (en ? EN[t] || t : t) : tx('Evento', 'Event')) + tx(' para ', ' for ') + $('ctGente').textContent + (dia ? tx(', el ', ', ') + dia : '') + (v('ciudad') ? tx(' en ', ' in ') + v('ciudad') : '');
  }
  const REGLAS = {
    tipo: () => f.tipo.value ? '' : tx('Escoge qué celebran', 'Choose the occasion'),
    idea: () => otro() && !v('idea') ? tx('Cuéntanos qué evento es', 'Tell us what the event is') : '',
    fecha: () => !v('fecha') ? tx('Pon la fecha, así sea aproximada', 'Add a date, even a rough one') : v('fecha') < iso ? tx('Esa fecha ya pasó', 'That date has passed') : '',
    ciudad: () => v('ciudad') ? '' : tx('Escribe la ciudad', 'Enter the city'), direccion: () => v('direccion') ? '' : tx('Escribe la dirección. Si aún no la tienes, pon la zona', 'Enter the address. If you don’t have it yet, the area is fine'), nombre: () => v('nombre') ? '' : tx('Escribe tu nombre', 'Enter your name'),
    cel: () => { const s = v('cel'), n = Checkout.digitos(s).length; return !s ? tx('Escribe tu celular', 'Enter your phone number') : (s.startsWith('+') && !/^\+1/.test(s) ? n >= 8 : n === 10) ? '' : tx('Deben ser 10 números. Si no es de EE. UU., empieza con +', 'It should have 10 digits. Outside the US, start with +'); },
  };
  const revisar = k => { const m = REGLAS[k](), p = $('ct-' + k + '-e'), i = $('ct-' + k); p.textContent = m; p.hidden = !m; if (i) { i.setAttribute('aria-invalid', !!m); i.closest('.ck-in').classList.toggle('mal', !!m); } return !m; };

  f.ciudad.placeholder = 'San José'; f.direccion.placeholder = tx('Calle y número, o el nombre del lugar', 'Street and number, or the venue’s name'); f.idea.placeholder = tx('Un grado, un bautizo, un torneo…', 'A graduation, a christening, a tournament…'); f.nombre.placeholder = tx('Tu nombre', 'Your name'); f.nota.placeholder = tx('Hora, lugar, alergias…', 'Time, place, allergies…');
  papel();
  f.addEventListener('input', e => { const i = e.target; if (i.name === 'gente') gente(); papel(); if (i.name === 'cel' && i.selectionStart === i.value.length && e.inputType !== 'deleteContentBackward') i.value = Checkout.bonito(i.value); if (REGLAS[i.name] && !$('ct-' + i.name + '-e').hidden) revisar(i.name); });
  f.addEventListener('focusout', e => { if ($('ct-' + e.target.name) && REGLAS[e.target.name] && e.target.value) revisar(e.target.name); });
  /* ocasiones: una ventana abierta a la vez; "Cotizar" deja la ocasión marcada en el formulario */
  const conMouse = matchMedia('(hover: hover) and (min-width: 900px)').matches;
  ['.ocasion'].forEach(q => { const g = [...document.querySelectorAll(q)], abrir = p => g.forEach(x => { x.classList.toggle('on', x === p); x.querySelector('button').setAttribute('aria-expanded', x === p); }); g.forEach(p => { p.querySelector('button').addEventListener('click', () => abrir(p)); if (conMouse) p.addEventListener('pointerenter', () => abrir(p)); }); });
  document.querySelectorAll('[data-elige]').forEach(a => a.addEventListener('click', () => { f.tipo.value = a.dataset.elige; revisar('tipo'); papel(); }));

  /* el calendario: propio, para que no salga el del navegador. Es un <dialog>: Esc o tocar afuera lo cierra;
     flechas mueven el día, AvPág y RePág el mes. En celular sale desde abajo. */
  {
    const L = en ? 'en-US' : 'es', bot = $('ct-fecha'), cal = document.createElement('dialog'), dos = n => String(n).padStart(2, '0');
    const aIso = d => d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate()), aDia = s => new Date(s + 'T12:00'), fin = new Date(hoy.getFullYear() + 1, hoy.getMonth() + 1, 0, 12), tope = aIso(fin);
    const letras = en ? ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] : ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];
    let foco = aDia(iso);
    const cartel = () => { const s = v('fecha'); let t = tx('Escoge el día', 'Pick a day'); if (s) { t = aDia(s).toLocaleDateString(L, { weekday: innerWidth < 640 ? undefined : 'short', day: 'numeric', month: 'short', year: 'numeric' }); t = t[0].toUpperCase() + t.slice(1); } $('ctFechaTx').textContent = t; bot.classList.toggle('vacia', !s); };
    cal.className = 'cal'; cal.setAttribute('aria-label', tx('Fecha del evento', 'Event date')); document.body.append(cal);
    const flecha = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
    function pinta(enfoca) {
      const a = foco.getFullYear(), m = foco.getMonth(), uno = new Date(a, m, 1, 12), hueco = (uno.getDay() + 6) % 7, n = new Date(a, m + 1, 0).getDate(), mes = uno.toLocaleDateString(L, { month: 'long' });
      let dias = '<i></i>'.repeat(hueco);
      for (let k = 1; k <= n; k++) { const d = new Date(a, m, k, 12), s = aIso(d), no = s < iso || s > tope; dias += `<button type="button" data-dia="${s}" tabindex="${k === foco.getDate() ? 0 : -1}" aria-label="${d.toLocaleDateString(L, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}"${s === v('fecha') ? ' aria-pressed="true"' : ''}${s === iso ? ' class="hoy"' : ''}${no ? ' disabled' : ''}>${k}</button>`; }
      cal.innerHTML = `<div class="cal__cab"><button type="button" data-mes="-1" aria-label="${tx('Mes anterior', 'Previous month')}"${aIso(uno) <= iso ? ' disabled' : ''}>${flecha('M15 5l-7 7 7 7')}</button><p class="plana" aria-live="polite">${mes[0].toUpperCase() + mes.slice(1)} ${a}</p><button type="button" data-mes="1" aria-label="${tx('Mes siguiente', 'Next month')}"${aIso(new Date(a, m + 1, 1, 12)) > tope ? ' disabled' : ''}>${flecha('M9 5l7 7-7 7')}</button></div><div class="cal__sem" aria-hidden="true">${letras.map(l => `<span>${l}</span>`).join('')}</div><div class="cal__dias">${dias}</div>`;
      if (enfoca) cal.querySelector('[data-dia][tabindex="0"]')?.focus();
    }
    const cabe = d => aIso(d) < iso ? aDia(iso) : aIso(d) > tope ? aDia(tope) : d;
    const otroMes = n => { const u = new Date(foco.getFullYear(), foco.getMonth() + n + 1, 0, 12); foco = cabe(new Date(u.getFullYear(), u.getMonth(), Math.min(foco.getDate(), u.getDate()), 12)); };
    const ubica = () => { if (innerWidth < 640) { cal.style.left = cal.style.top = ''; return; } const r = bot.getBoundingClientRect(), h = cal.offsetHeight, w = cal.offsetWidth; cal.style.left = Math.max(12, Math.min(r.left, innerWidth - w - 12)) + 'px'; cal.style.top = Math.max(12, r.bottom + 8 + h < innerHeight ? r.bottom + 8 : r.top - h - 8 > 0 ? r.top - h - 8 : innerHeight - h - 12) + 'px'; };
    bot.addEventListener('click', () => { foco = aDia(v('fecha') || iso); pinta(); cal.showModal(); ubica(); cal.querySelector('[data-dia][tabindex="0"]')?.focus(); });
    addEventListener('resize', () => cal.open && ubica()); addEventListener('scroll', () => cal.open && ubica(), { passive: true });
    cal.addEventListener('click', e => {
      if (e.target === cal) return cal.close();
      const m = e.target.closest('[data-mes]'), d = e.target.closest('[data-dia]');
      if (m) { otroMes(+m.dataset.mes); pinta(); ubica(); const q = cal.querySelector(`[data-mes="${m.dataset.mes}"]`); (q.disabled ? cal.querySelector('[data-mes]:not(:disabled)') : q)?.focus(); }
      if (d) { f.fecha.value = d.dataset.dia; cartel(); cal.close(); papel(); revisar('fecha'); }
    });
    cal.addEventListener('keydown', e => {
      const paso = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!e.target.closest('[data-dia]')) return;
      if (paso) foco = cabe(new Date(foco.getFullYear(), foco.getMonth(), foco.getDate() + paso, 12)); else if (e.key === 'PageDown' || e.key === 'PageUp') otroMes(e.key === 'PageDown' ? 1 : -1); else return;
      e.preventDefault(); pinta(true); ubica();
    });
    cartel();
  }

  /* ciudades del Área de la Bahía: sugiere mientras se escribe, sin la lista del navegador. Se puede escribir otra. */
  {
    const C = 'San José|San Francisco|Oakland|Fremont|Santa Clara|Sunnyvale|Milpitas|Mountain View|Palo Alto|Hayward|San Mateo|Redwood City|Daly City|Berkeley|Concord|Richmond|Antioch|Vallejo|Fairfield|Santa Rosa|Napa|San Rafael|Novato|Petaluma|Walnut Creek|Pleasanton|Livermore|Dublin|San Ramon|Danville|Union City|Newark|San Leandro|Alameda|Castro Valley|Campbell|Cupertino|Los Gatos|Saratoga|Los Altos|Morgan Hill|Gilroy|Menlo Park|East Palo Alto|San Carlos|Belmont|Foster City|Burlingame|Millbrae|San Bruno|South San Francisco|Pacifica|Half Moon Bay|Pittsburg|Brentwood|Martinez|Pleasant Hill|Emeryville|Mill Valley|Vacaville'.split('|');
    const i = f.ciudad, l = $('ctCiudades'), llano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); let k = -1, ve = [];
    const cierra = () => { l.hidden = true; k = -1; i.setAttribute('aria-expanded', 'false'); i.removeAttribute('aria-activedescendant'); };
    const marca = () => [...l.children].forEach((o, n) => { o.setAttribute('aria-selected', n === k); if (n === k) { i.setAttribute('aria-activedescendant', o.id); l.scrollTop = Math.max(0, o.offsetTop - 60); } });
    const abre = () => {
      const q = llano(i.value.trim()); ve = (q ? [...C.filter(c => llano(c).startsWith(q)), ...C.filter(c => !llano(c).startsWith(q) && llano(c).includes(' ' + q))] : C.slice(0, 8)).slice(0, 8);
      if (!ve.length || (ve.length === 1 && llano(ve[0]) === q)) return cierra();
      k = -1; l.innerHTML = ve.map((c, n) => `<li role="option" id="ctC${n}" aria-selected="false">${c}</li>`).join(''); l.hidden = false; i.setAttribute('aria-expanded', 'true');
    };
    const pone = c => { i.value = c; cierra(); papel(); revisar('ciudad'); };
    i.addEventListener('focus', abre); i.addEventListener('input', abre); i.addEventListener('blur', () => setTimeout(cierra, 120));
    l.addEventListener('pointerdown', e => e.preventDefault()); l.addEventListener('click', e => { const o = e.target.closest('li'); if (o) pone(o.textContent); });
    i.addEventListener('keydown', e => {
      if (e.key === 'Escape' || e.key === 'Tab') return cierra(); if (l.hidden) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); k = (k + (e.key === 'ArrowDown' ? 1 : -1) + ve.length) % ve.length; marca(); } else if (e.key === 'Enter' && k >= 0) { e.preventDefault(); pone(ve[k]); }
    });
  }

  /* movimiento */
  if (!quieto && window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.timeline({ delay: 0.15 }).from('.ct-portada h1 span', { y: 90, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.12 }).from('.ct-portada__baja > *', { y: 30, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.1 }, 0.45);
    gsap.to('.ct-portada video', { yPercent: 9, ease: 'none', scrollTrigger: { trigger: '.ct-portada', start: 'top top', end: 'bottom top', scrub: true } });
    const lema = [...document.querySelectorAll('[data-palabras]')].find(p => p.offsetParent);
    if (lema) { const t = lema.textContent; lema.setAttribute('aria-label', t); lema.innerHTML = t.split(' ').map(w => `<span aria-hidden="true">${w}</span>`).join(' '); gsap.fromTo(lema.children, { opacity: 0.18 }, { opacity: 1, ease: 'none', stagger: 0.5, scrollTrigger: { trigger: lema, start: 'top 82%', end: 'bottom 48%', scrub: 0.4 } }); }
    document.querySelectorAll('.ct-cab, #ctForm, .ct-ocasiones ul').forEach(e => gsap.from(e, { y: 46, opacity: 0, duration: 1.05, ease: 'expo.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: e, start: 'top 90%', once: true } }));
  }

  let clave = Checkout.nuevaClave(), yendo = false;
  f.addEventListener('submit', async e => {
    e.preventDefault(); if (yendo) return;
    const mal = Object.keys(REGLAS).filter(k => !revisar(k));
    if (mal.length) { const i = $('ct-' + mal[0]) || f.querySelector(`[name="${mal[0]}"]`); i.focus({ preventScroll: true }); i.closest('.ck-in, fieldset').scrollIntoView({ block: 'center', behavior: quieto ? 'auto' : 'smooth' }); return; }
    const b = f.querySelector('[type="submit"]'), aviso = $('ctMal'); yendo = b.disabled = true; aviso.hidden = true;
    /* el panel muestra "en <dirección, ciudad>" (hasta 80 letras); si no cabe, la dirección va en la nota */
    const sitio = v('direccion') + ', ' + v('ciudad'), cabe = sitio.length <= 80;
    try {
      await Checkout.mandar('/mensajes', { clave, tipo: 'catering', nombre: v('nombre'), celular: v('cel'), datos: { evento: corta() ? v('idea') : f.tipo.value, personas: +f.gente.value, fecha: v('fecha'), ciudad: cabe ? sitio : v('ciudad'), nota: [cabe ? '' : tx('Dirección: ', 'Address: ') + v('direccion'), otro() && !corta() ? tx('Idea: ', 'Idea: ') + v('idea') : '', v('nota')].filter(Boolean).join('. ') } });
      $('ctGraciasTx').textContent = $('ctResumen').textContent + '. ' + tx('Te contactamos al ', 'We’ll reach you at ') + v('cel') + tx(' con el menú y el precio.', ' with the menu and the price.');
      f.hidden = true; $('ctGracias').hidden = false; $('ctGracias').focus({ preventScroll: true }); $('ctGracias').scrollIntoView({ block: 'center', behavior: quieto ? 'auto' : 'smooth' });
    } catch (x) { aviso.textContent = x.message; aviso.hidden = false; }
    yendo = b.disabled = false;
  });
})();
