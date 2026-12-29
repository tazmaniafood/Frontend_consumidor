/* Catering: las puertas de ocasiones, el papel que se llena y el movimiento. También arma el mensaje de cotización y lo manda por WhatsApp (en español, como los pedidos).
   Usa el número y el formato de celular de JS/checkout.js. No promete precios ni cupos. */
(() => {
  const f = document.getElementById('ctForm'); if (!f || !window.Checkout) return;
  const en = document.documentElement.lang === 'en', tx = (es, i) => en ? i : es, $ = s => document.getElementById(s), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const v = k => f[k].value.trim(), comidas = () => [...f.querySelectorAll('[name="comida"]:checked')].map(x => x.value);
  const hoy = new Date(), iso = new Date(hoy - hoy.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); f.fecha.min = iso;
  try { const m = JSON.parse(localStorage.getItem('palfilo-cliente') || '{}'); ['nombre', 'cel', 'ciudad'].forEach(k => { if (m[k]) f[k].value = m[k]; }); } catch (e) {}

  const gente = () => { $('ctGente').textContent = f.gente.value === f.gente.max ? f.gente.max + '+' : f.gente.value; }; gente();
  f.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; f.gente.value = +f.gente.value + +b.dataset.g; gente(); papel(); });

  /* el papel: cada dato se escribe apenas la persona lo da */
  const EN = { 'Cumpleaños': 'Birthday', 'Oficina': 'Office', 'Matrimonio': 'Wedding', 'Otra fiesta': 'Another party', 'Bebidas': 'Drinks' }, dice = s => en ? EN[s] || s : s;
  const dias = (l, o) => { const d = new Date(v('fecha') + 'T12:00'); return isNaN(d) ? '' : d.toLocaleDateString(l, o); };
  function papel() {
    const D = { tipo: dice(f.tipo.value), gente: $('ctGente').textContent, fecha: v('fecha') && dias(en ? 'en-US' : 'es', { weekday: 'short', day: 'numeric', month: 'long' }), ciudad: v('ciudad'), comida: comidas().map(dice).join(', ') };
    for (const k in D) { const e = f.querySelector(`[data-res="${k}"]`), t = D[k] || '—'; if (e.textContent === t) continue; e.textContent = t; if (k !== 'gente' && k !== 'ciudad') { e.classList.remove('nuevo'); void e.offsetWidth; e.classList.add('nuevo'); } }
  }
  const REGLAS = {
    tipo: () => f.tipo.value ? '' : tx('Escoge qué celebran', 'Choose the occasion'),
    comida: () => comidas().length ? '' : tx('Escoge al menos un plato', 'Choose at least one dish'),
    fecha: () => !v('fecha') ? tx('Pon la fecha, así sea aproximada', 'Add a date, even a rough one') : v('fecha') < iso ? tx('Esa fecha ya pasó', 'That date has passed') : '',
    ciudad: () => v('ciudad') ? '' : tx('Escribe la ciudad', 'Enter the city'), nombre: () => v('nombre') ? '' : tx('Escribe tu nombre', 'Enter your name'),
    cel: () => { const s = v('cel'), n = Checkout.digitos(s).length; return !s ? tx('Escribe tu celular', 'Enter your phone number') : (s.startsWith('+') && !/^\+1/.test(s) ? n >= 8 : n === 10) ? '' : tx('Deben ser 10 números. Si no es de EE. UU., empieza con +', 'It should have 10 digits. Outside the US, start with +'); },
  };
  const revisar = k => { const m = REGLAS[k](), p = $('ct-' + k + '-e'), i = $('ct-' + k); p.textContent = m; p.hidden = !m; if (i) { i.setAttribute('aria-invalid', !!m); i.closest('.ck-in').classList.toggle('mal', !!m); } return !m; };

  papel();
  f.addEventListener('input', e => { const i = e.target; if (i.name === 'gente') gente(); papel(); if (i.name === 'cel' && i.selectionStart === i.value.length && e.inputType !== 'deleteContentBackward') i.value = Checkout.bonito(i.value); if (REGLAS[i.name] && !$('ct-' + i.name + '-e').hidden) revisar(i.name); });
  f.addEventListener('focusout', e => { if ($('ct-' + e.target.name) && REGLAS[e.target.name] && e.target.value) revisar(e.target.name); });
  /* ocasiones: una puerta abierta a la vez; "Cotizar" deja la ocasión marcada en el formulario */
  const puertas = [...document.querySelectorAll('.ocasion')], abrir = p => puertas.forEach(x => { x.classList.toggle('on', x === p); x.querySelector('button').setAttribute('aria-expanded', x === p); });
  puertas.forEach(p => { p.querySelector('button').addEventListener('click', () => abrir(p)); if (matchMedia('(hover: hover) and (min-width: 900px)').matches) p.addEventListener('pointerenter', () => abrir(p)); });
  document.querySelectorAll('[data-elige]').forEach(a => a.addEventListener('click', () => { f.tipo.value = a.dataset.elige; revisar('tipo'); papel(); }));

  /* movimiento */
  if (!quieto && window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.timeline({ delay: 0.15 }).from('.ct-portada h1 span', { y: 90, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.12 }).from('.ct-portada__tx > div > *', { y: 30, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.1 }, 0.45);
    gsap.to('.ct-portada video', { yPercent: 9, ease: 'none', scrollTrigger: { trigger: '.ct-portada', start: 'top top', end: 'bottom top', scrub: true } });
    const lema = [...document.querySelectorAll('[data-palabras]')].find(p => p.offsetParent);
    if (lema) { const t = lema.textContent; lema.setAttribute('aria-label', t); lema.innerHTML = t.split(' ').map(w => `<span aria-hidden="true">${w}</span>`).join(' '); gsap.fromTo(lema.children, { opacity: 0.18 }, { opacity: 1, ease: 'none', stagger: 0.5, scrollTrigger: { trigger: lema, start: 'top 82%', end: 'bottom 48%', scrub: 0.4 } }); }
    document.querySelectorAll('.ct-cab, .bandeja, .ct-campos fieldset, .ct-ocasiones ul, .ct-papel').forEach(e => gsap.from(e, { y: 46, opacity: 0, duration: 1.05, ease: 'expo.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: e, start: 'top 90%', once: true } }));
  }

  f.addEventListener('submit', e => {
    e.preventDefault();
    const mal = Object.keys(REGLAS).filter(k => !revisar(k));
    if (mal.length) { const i = $('ct-' + mal[0]) || f.querySelector(`[name="${mal[0]}"]`); i.focus({ preventScroll: true }); i.closest('.ck-in, fieldset').scrollIntoView({ block: 'center', behavior: quieto ? 'auto' : 'smooth' }); return; }
    const dia = dias('es', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const msg = ['Hola Pa\'l Filo, quiero cotizar un catering:', 'Evento: ' + f.tipo.value, 'Personas: ' + $('ctGente').textContent, 'Fecha: ' + dia, 'Ciudad: ' + v('ciudad'), 'Comida: ' + comidas().join(', '), ...(v('nota') ? ['Notas: ' + v('nota')] : []), '', 'Nombre: ' + v('nombre'), 'Celular: ' + v('cel'), ...(en ? ['Idioma: inglés'] : [])].join('\n');
    const url = 'https://wa.me/' + Checkout.WA + '?text=' + encodeURIComponent(msg);
    $('ctListo').hidden = false; $('ctListo').querySelector('a').href = url; window.open(url, '_blank', 'noopener');
  });
})();
