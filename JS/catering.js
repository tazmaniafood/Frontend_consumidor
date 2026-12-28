/* Catering: arma el mensaje de cotización y lo manda por WhatsApp (en español, como los pedidos).
   Usa el número y el formato de celular de JS/checkout.js. No promete precios ni cupos. */
(() => {
  const f = document.getElementById('ctForm'); if (!f || !window.Checkout) return;
  const en = document.documentElement.lang === 'en', tx = (es, i) => en ? i : es, $ = s => document.getElementById(s), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const v = k => f[k].value.trim(), comidas = () => [...f.querySelectorAll('[name="comida"]:checked')].map(x => x.value);
  const hoy = new Date(), iso = new Date(hoy - hoy.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); f.fecha.min = iso;
  try { const m = JSON.parse(localStorage.getItem('palfilo-cliente') || '{}'); ['nombre', 'cel', 'ciudad'].forEach(k => { if (m[k]) f[k].value = m[k]; }); } catch (e) {}

  const gente = () => { $('ctGente').textContent = f.gente.value === f.gente.max ? f.gente.max + '+' : f.gente.value; }; gente();
  const REGLAS = {
    tipo: () => f.tipo.value ? '' : tx('Escoge qué celebran', 'Choose the occasion'),
    comida: () => comidas().length ? '' : tx('Escoge al menos un plato', 'Choose at least one dish'),
    fecha: () => !v('fecha') ? tx('Pon la fecha, así sea aproximada', 'Add a date, even a rough one') : v('fecha') < iso ? tx('Esa fecha ya pasó', 'That date has passed') : '',
    ciudad: () => v('ciudad') ? '' : tx('Escribe la ciudad', 'Enter the city'), nombre: () => v('nombre') ? '' : tx('Escribe tu nombre', 'Enter your name'),
    cel: () => { const s = v('cel'), n = Checkout.digitos(s).length; return !s ? tx('Escribe tu celular', 'Enter your phone number') : (s.startsWith('+') && !/^\+1/.test(s) ? n >= 8 : n === 10) ? '' : tx('Deben ser 10 números. Si no es de EE. UU., empieza con +', 'It should have 10 digits. Outside the US, start with +'); },
  };
  const revisar = k => { const m = REGLAS[k](), p = $('ct-' + k + '-e'), i = $('ct-' + k); p.textContent = m; p.hidden = !m; if (i) { i.setAttribute('aria-invalid', !!m); i.closest('.ck-in').classList.toggle('mal', !!m); } return !m; };

  f.addEventListener('input', e => { const i = e.target; if (i.name === 'gente') gente(); if (i.name === 'cel' && i.selectionStart === i.value.length && e.inputType !== 'deleteContentBackward') i.value = Checkout.bonito(i.value); if (REGLAS[i.name] && !$('ct-' + i.name + '-e').hidden) revisar(i.name); });
  f.addEventListener('focusout', e => { if ($('ct-' + e.target.name) && REGLAS[e.target.name] && e.target.value) revisar(e.target.name); });
  /* escoger una ocasión arriba la deja marcada en el formulario */
  document.querySelectorAll('[data-ocasion]').forEach(b => b.addEventListener('click', () => { f.tipo.value = b.dataset.ocasion; revisar('tipo'); $('cotizar').scrollIntoView({ behavior: quieto ? 'auto' : 'smooth' }); }));

  f.addEventListener('submit', e => {
    e.preventDefault();
    const mal = Object.keys(REGLAS).filter(k => !revisar(k));
    if (mal.length) { const i = $('ct-' + mal[0]) || f.querySelector(`[name="${mal[0]}"]`); i.focus({ preventScroll: true }); i.closest('.ck-in, fieldset').scrollIntoView({ block: 'center', behavior: quieto ? 'auto' : 'smooth' }); return; }
    const dia = new Date(v('fecha') + 'T12:00').toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const msg = ['Hola Pa\'l Filo, quiero cotizar un catering:', 'Evento: ' + f.tipo.value, 'Personas: ' + $('ctGente').textContent, 'Fecha: ' + dia, 'Ciudad: ' + v('ciudad'), 'Comida: ' + comidas().join(', '), ...(v('nota') ? ['Notas: ' + v('nota')] : []), '', 'Nombre: ' + v('nombre'), 'Celular: ' + v('cel'), ...(en ? ['Idioma: inglés'] : [])].join('\n');
    const url = 'https://wa.me/' + Checkout.WA + '?text=' + encodeURIComponent(msg);
    $('ctListo').hidden = false; $('ctListo').querySelector('a').href = url; window.open(url, '_blank', 'noopener');
  });
})();
