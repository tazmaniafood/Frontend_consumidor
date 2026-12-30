/* Catering: las puertas de ocasiones, el resumen de la cotización y el movimiento. La cotización llega al panel, en Mensajes (POST /api/mensajes).
   Usa el envío y el formato de celular de JS/checkout.js. No promete precios ni cupos. */
(() => {
  const f = document.getElementById('ctForm'); if (!f || !window.Checkout) return;
  const en = document.documentElement.lang === 'en', tx = (es, i) => en ? i : es, $ = s => document.getElementById(s), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const v = k => f[k].value.trim();
  const hoy = new Date(), iso = new Date(hoy - hoy.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); f.fecha.min = iso;
  try { const m = JSON.parse(localStorage.getItem('palfilo-cliente') || '{}'); ['nombre', 'cel', 'ciudad'].forEach(k => { if (m[k]) f[k].value = m[k]; }); } catch (e) {}

  const gente = () => { const g = f.gente; $('ctGente').textContent = g.value; g.style.setProperty('--p', (g.value - g.min) / (g.max - g.min)); }; gente();
  f.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; f.gente.value = +f.gente.value + +b.dataset.g; gente(); papel(); });

  /* el resumen: una frase que se completa con cada dato */
  const EN = { 'Cumpleaños': 'Birthday', 'Oficina': 'Office event', 'Matrimonio': 'Wedding', 'Otro evento': 'Event' };
  const dias = (l, o) => { const d = new Date(v('fecha') + 'T12:00'); return isNaN(d) ? '' : d.toLocaleDateString(l, o); };
  function papel() {
    const t = f.tipo.value, dia = v('fecha') && dias(en ? 'en-US' : 'es', { day: 'numeric', month: 'long' });
    $('ctResumen').textContent = (t ? (en ? EN[t] : t) : tx('Evento', 'Event')) + tx(' para ', ' for ') + $('ctGente').textContent + (dia ? tx(', el ', ', ') + dia : '') + (v('ciudad') ? tx(' en ', ' in ') + v('ciudad') : '');
  }
  const REGLAS = {
    tipo: () => f.tipo.value ? '' : tx('Escoge qué celebran', 'Choose the occasion'),
    fecha: () => !v('fecha') ? tx('Pon la fecha, así sea aproximada', 'Add a date, even a rough one') : v('fecha') < iso ? tx('Esa fecha ya pasó', 'That date has passed') : '',
    ciudad: () => v('ciudad') ? '' : tx('Escribe la ciudad', 'Enter the city'), nombre: () => v('nombre') ? '' : tx('Escribe tu nombre', 'Enter your name'),
    cel: () => { const s = v('cel'), n = Checkout.digitos(s).length; return !s ? tx('Escribe tu celular', 'Enter your phone number') : (s.startsWith('+') && !/^\+1/.test(s) ? n >= 8 : n === 10) ? '' : tx('Deben ser 10 números. Si no es de EE. UU., empieza con +', 'It should have 10 digits. Outside the US, start with +'); },
  };
  const revisar = k => { const m = REGLAS[k](), p = $('ct-' + k + '-e'), i = $('ct-' + k); p.textContent = m; p.hidden = !m; if (i) { i.setAttribute('aria-invalid', !!m); i.closest('.ck-in').classList.toggle('mal', !!m); } return !m; };

  f.ciudad.placeholder = 'San José'; f.nombre.placeholder = tx('¿Cómo te llamas?', 'What’s your name?'); f.nota.placeholder = tx('Hora, lugar, alergias…', 'Time, place, allergies…');
  papel();
  f.addEventListener('input', e => { const i = e.target; if (i.name === 'gente') gente(); papel(); if (i.name === 'cel' && i.selectionStart === i.value.length && e.inputType !== 'deleteContentBackward') i.value = Checkout.bonito(i.value); if (REGLAS[i.name] && !$('ct-' + i.name + '-e').hidden) revisar(i.name); });
  f.addEventListener('focusout', e => { if ($('ct-' + e.target.name) && REGLAS[e.target.name] && e.target.value) revisar(e.target.name); });
  /* ocasiones y platos: una ventana abierta a la vez en cada grupo; "Cotizar" deja la ocasión marcada en el formulario */
  const conMouse = matchMedia('(hover: hover) and (min-width: 900px)').matches;
  ['.ocasion', '.servido'].forEach(q => { const g = [...document.querySelectorAll(q)], abrir = p => g.forEach(x => { x.classList.toggle('on', x === p); x.querySelector('button').setAttribute('aria-expanded', x === p); }); g.forEach(p => { p.querySelector('button').addEventListener('click', () => abrir(p)); if (conMouse) p.addEventListener('pointerenter', () => abrir(p)); }); });
  document.querySelectorAll('[data-elige]').forEach(a => a.addEventListener('click', () => { f.tipo.value = a.dataset.elige; revisar('tipo'); papel(); }));

  /* movimiento */
  if (!quieto && window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.timeline({ delay: 0.15 }).from('.ct-portada h1 span', { y: 90, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.12 }).from('.ct-portada__tx > div > *', { y: 30, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.1 }, 0.45);
    gsap.to('.ct-portada video', { yPercent: 9, ease: 'none', scrollTrigger: { trigger: '.ct-portada', start: 'top top', end: 'bottom top', scrub: true } });
    const lema = [...document.querySelectorAll('[data-palabras]')].find(p => p.offsetParent);
    if (lema) { const t = lema.textContent; lema.setAttribute('aria-label', t); lema.innerHTML = t.split(' ').map(w => `<span aria-hidden="true">${w}</span>`).join(' '); gsap.fromTo(lema.children, { opacity: 0.18 }, { opacity: 1, ease: 'none', stagger: 0.5, scrollTrigger: { trigger: lema, start: 'top 82%', end: 'bottom 48%', scrub: 0.4 } }); }
    document.querySelectorAll('.ct-cab, #ctForm, .ct-ocasiones ul, .mesa').forEach(e => gsap.from(e, { y: 46, opacity: 0, duration: 1.05, ease: 'expo.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: e, start: 'top 90%', once: true } }));
  }

  let clave = Checkout.nuevaClave(), yendo = false;
  f.addEventListener('submit', async e => {
    e.preventDefault(); if (yendo) return;
    const mal = Object.keys(REGLAS).filter(k => !revisar(k));
    if (mal.length) { const i = $('ct-' + mal[0]) || f.querySelector(`[name="${mal[0]}"]`); i.focus({ preventScroll: true }); i.closest('.ck-in, fieldset').scrollIntoView({ block: 'center', behavior: quieto ? 'auto' : 'smooth' }); return; }
    const b = f.querySelector('[type="submit"]'), aviso = $('ctMal'); yendo = b.disabled = true; aviso.hidden = true;
    try {
      await Checkout.mandar('/mensajes', { clave, tipo: 'catering', nombre: v('nombre'), celular: v('cel'), datos: { evento: f.tipo.value, personas: +f.gente.value, fecha: v('fecha'), ciudad: v('ciudad'), nota: v('nota') } });
      $('ctGraciasTx').textContent = $('ctResumen').textContent + '. ' + tx('Te contactamos al ', 'We’ll reach you at ') + v('cel') + tx(' con el menú y el precio.', ' with the menu and the price.');
      f.hidden = true; $('ctGracias').hidden = false; $('ctGracias').focus({ preventScroll: true }); $('ctGracias').scrollIntoView({ block: 'center', behavior: quieto ? 'auto' : 'smooth' });
    } catch (x) { aviso.textContent = x.message; aviso.hidden = false; }
    yendo = b.disabled = false;
  });
})();
