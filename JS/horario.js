/* Horario de Pa'l Filo: miércoles a domingo, de 6 a 11 pm, hora de San José (California).
   - Llena los avisos [data-horario] con "Abierto hasta las 11 pm" o cuándo abrimos.
   - Si está cerrado, saca una vez por visita el cartel: cuándo abrimos, cuánto falta y los días.
   Para probar: ?abierto=1 o ?cerrado=1 en la dirección. */
(() => {
  const HORARIO = { dias: [3, 4, 5, 6, 0], abre: 18, cierra: 23, zona: 'America/Los_Angeles' };
  const IG = 'https://www.instagram.com/tazmaniafoodoficial/';
  const FB = 'https://www.facebook.com/p/Tazmania-Food-61559588588174/';
  const raiz = new URL('..', document.currentScript ? document.currentScript.src : location.href).href;
  const en = document.documentElement.lang === 'en';
  const DIAS = {
    es: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
    en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  };

  /* Día y hora en San José, sin importar dónde esté el cliente */
  function ahora() {
    const partes = new Intl.DateTimeFormat('en-US', { timeZone: HORARIO.zona, weekday: 'short', hour: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
    const dia = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(partes.find(p => p.type === 'weekday').value);
    const hora = +partes.find(p => p.type === 'hour').value % 24;
    return { dia, hora };
  }

  function estado() {
    const q = new URLSearchParams(location.search);
    const { dia, hora } = ahora();
    let abierto = HORARIO.dias.includes(dia) && hora >= HORARIO.abre && hora < HORARIO.cierra;
    if (q.has('abierto')) abierto = true;
    if (q.has('cerrado')) abierto = false;
    if (abierto) return { abierto, texto: en ? 'Open until 11 pm' : 'Abierto hasta las 11 pm' };
    /* Próxima apertura */
    if (HORARIO.dias.includes(dia) && hora < HORARIO.abre) return { abierto, texto: en ? 'Closed · we open today at 6 pm' : 'Cerrado · abrimos hoy a las 6 pm', cuando: en ? 'today at 6 pm' : 'hoy a las 6 pm' };
    for (let i = 1; i <= 7; i++) {
      const d = (dia + i) % 7;
      if (!HORARIO.dias.includes(d)) continue;
      const cuando = i === 1 ? (en ? 'tomorrow at 6 pm' : 'mañana a las 6 pm') : (en ? `${DIAS.en[d]} at 6 pm` : `el ${DIAS.es[d]} a las 6 pm`);
      return { abierto, texto: (en ? 'Closed · we open ' : 'Cerrado · abrimos ') + cuando, cuando };
    }
    return { abierto, texto: '' };
  }

  const e = estado();
  document.documentElement.dataset.abierto = e.abierto ? 'si' : 'no';
  /* "Cerrado" en letrero y el cuándo en letra corrida, más liviano */
  document.querySelectorAll('[data-horario]').forEach(el => {
    const [, palabra, resto] = e.texto.match(/^(\S+)(?: ·)? ?(.*)$/) || [, e.texto, ''], b = document.createElement('b'), c = document.createElement('span');
    b.textContent = palabra; c.textContent = resto; el.replaceChildren(b, ' ', c);
  });
  document.querySelectorAll('[data-horario-corto]').forEach(el => { el.textContent = e.abierto ? (en ? 'Open' : 'Abierto') : (en ? 'Closed' : 'Cerrado'); });
  /* El aviso de la carpa: se abre con el mouse o el foco (CSS) y con un toque en celular */
  const hoy = ahora().dia;
  document.querySelectorAll('.horario__dia[data-dia="' + hoy + '"]').forEach(d => d.classList.add('hoy'));
  document.querySelectorAll('.cartelito__caja').forEach(b => {
    b.addEventListener('click', () => b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') === 'true' ? 'false' : 'true'));
    b.addEventListener('blur', () => b.setAttribute('aria-expanded', 'false'));
  });
  /* un toque afuera lo guarda (en iPhone el botón no siempre pierde el foco) */
  document.addEventListener('click', ev => {
    document.querySelectorAll('.cartelito__caja[aria-expanded="true"]').forEach(b => { if (!b.contains(ev.target)) b.setAttribute('aria-expanded', 'false'); });
  });

  if (e.abierto || document.body.classList.contains('chat')) return; /* en el asistente no hay cartel: lo dice él */
  try { if (sessionStorage.getItem('palfilo-cartel') && !new URLSearchParams(location.search).has('cerrado')) return; } catch (_) {}

  const dlg = document.createElement('dialog');
  dlg.className = 'cartel-cerrado';
  dlg.setAttribute('aria-labelledby', 'cartel-titulo');
  /* cuánto falta para abrir, contado en la hora de San José */
  const faltan = () => {
    const p = new Intl.DateTimeFormat('en-US', { timeZone: HORARIO.zona, hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()), m = +p.find(x => x.type === 'minute').value, { dia, hora } = ahora();
    let d = 0; while (!HORARIO.dias.includes((dia + d) % 7) || (d === 0 && hora >= HORARIO.abre)) d++;
    const t = d * 1440 + HORARIO.abre * 60 - hora * 60 - m, D = Math.floor(t / 1440), H = Math.floor(t % 1440 / 60), M = t % 60;
    return D ? (en ? `${D} d ${H} h` : `${D} d ${H} h`) : H ? `${H} h ${M} min` : `${M} min`;
  };
  const LETRAS = en ? ['S', 'M', 'T', 'W', 'T', 'F', 'S'] : ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
  dlg.innerHTML = `
    <div class="cartel-cerrado__hoja">
      <p class="cartel-cerrado__ya"><i aria-hidden="true"></i>${en ? 'We’re closed right now' : 'Ahora estamos cerrados'}</p>
      <h2 class="letrero" id="cartel-titulo">${en ? 'We open ' : 'Abrimos '}<span>${e.cuando}</span></h2>
      <p class="cartel-cerrado__faltan">${en ? 'That’s in ' : 'Faltan '}<b>${faltan()}</b></p>
      <div class="cartel-cerrado__semana" role="img" aria-label="${en ? 'Open Wednesday to Sunday, 6 to 11 pm, San José time' : 'Abierto de miércoles a domingo, de 6 a 11 pm, hora de San José'}">${[1, 2, 3, 4, 5, 6, 0].map(d => `<span class="${HORARIO.dias.includes(d) ? 'abre' : ''}${d === hoy ? ' hoy' : ''}">${LETRAS[d]}</span>`).join('')}<small>6 – 11 pm</small></div>
      <button class="btn btn--primario cartel-cerrado__ir" type="button" data-action="explorar" autofocus>${en ? 'See the menu' : 'Ver el menú'}</button>
      <p class="cartel-cerrado__redes">${en ? 'Find us on' : 'Búscanos en'} <a href="${IG}" target="_blank" rel="noopener">Instagram</a> ${en ? 'and' : 'y'} <a href="${FB}" target="_blank" rel="noopener">Facebook</a></p>
    </div>`;
  document.body.append(dlg);
  dlg.addEventListener('click', ev => {
    if (ev.target === dlg || ev.target.closest('[data-action="explorar"]')) dlg.close();
  });
  dlg.addEventListener('close', () => { try { sessionStorage.setItem('palfilo-cartel', '1'); } catch (_) {} });
  const abrir = () => { if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', ''); };
  /* si el telón está subiendo, el cartel sale cuando termine */
  if (document.documentElement.classList.contains('telon')) setTimeout(abrir, 1500); else abrir();
})();
