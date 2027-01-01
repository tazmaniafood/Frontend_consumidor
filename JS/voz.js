/* Notas de voz del chat. Toca el micrófono, habla y manda (máximo un minuto).
   - El audio se pasa aquí a WAV liviano (mono, 16 kHz) y va a POST /api/chat/audio, que devuelve lo que dijo.
   - No se guarda en ninguna parte: para volver a oírlo está solo en la memoria de esta pestaña, y se
     suelta al empezar otra conversación, al recargar o al cerrar. En la charla queda el texto.
   - Si el navegador no puede grabar, el micrófono no sale. */
(() => {
  const A = window.Asistente, f = document.getElementById('escribe'), mic = document.getElementById('mic'), en = document.documentElement.lang === 'en', tx = (es, i) => en ? i : es;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!A?.conIA || !Ctx || !window.MediaRecorder || !navigator.mediaDevices?.getUserMedia) return;
  f.classList.add('con-voz');
  const MAX = 60, HZ = 16000, caja = document.getElementById('graba'), reloj = document.getElementById('reloj'), onda = document.getElementById('onda');
  const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  let g = null; /* lo que se está grabando */
  const urls = new Set(); let sonando = null;

  /* Si el navegador ya tiene el micrófono bloqueado no vuelve a mostrar el cartel, y la página no puede forzarlo:
     se le dice a la persona dónde prenderlo en su aparato. Cuando lo prende, el chat se entera y le avisa. */
  const permiso = () => navigator.permissions?.query({ name: 'microphone' }).catch(() => null) ?? Promise.resolve(null);
  let pendiente = false;
  async function sinMicrofono(e) {
    if (!/NotAllowed|Security/.test(e.name)) return A.avisa(e.name === 'NotReadableError' ? tx('Otra aplicación está usando el micrófono. Ciérrala e intenta otra vez.', 'Another app is using the microphone. Close it and try again.') : tx('No encontré el micrófono. Escríbeme y ya.', 'I couldn’t find a microphone. You can type instead.'));
    const q = await permiso(), ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), and = /Android/.test(ua);
    if (/Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|BytedanceWebview|WhatsApp|Line\//i.test(ua)) return A.avisa(tx('Aquí adentro no me dejan usar el micrófono. Abre asst.palfilo.com en Safari o Chrome, o escríbeme.', 'The microphone doesn’t work inside this app. Open asst.palfilo.com in Safari or Chrome, or type instead.'));
    if (q?.state === 'prompt') return A.avisa(tx('Toca el micrófono otra vez y dale “Permitir” al cartel que sale.', 'Tap the microphone again and choose “Allow” when asked.'));
    A.avisa(tx('El micrófono está bloqueado para esta página, por eso no sale el cartel. Préndelo así:', 'The microphone is blocked for this page, so the prompt won’t show. Turn it on like this:'), ios && /CriOS/.test(ua)
      ? [tx('Abre Ajustes del iPhone y baja hasta Chrome', 'Open iPhone Settings and scroll to Chrome'), tx('Prende Micrófono', 'Turn on Microphone'), tx('Vuelve aquí y toca el micrófono', 'Come back and tap the microphone')]
      : ios ? [tx('Toca el botón que está al lado de la dirección de la página', 'Tap the button next to the page address'), tx('Entra a los ajustes del sitio web', 'Open Website Settings'), tx('En Micrófono escoge Permitir, y recarga la página', 'Set Microphone to Allow, then reload')]
      : and ? [tx('Toca el ícono que está a la izquierda de la dirección', 'Tap the icon to the left of the address'), tx('Entra a Permisos y prende Micrófono', 'Open Permissions and turn on Microphone'), tx('Si no aparece: Ajustes del teléfono, Aplicaciones, tu navegador, Permisos, Micrófono', 'Not there? Phone Settings, Apps, your browser, Permissions, Microphone')]
      : [tx('Haz clic en el ícono que está a la izquierda de la dirección', 'Click the icon to the left of the address'), tx('Prende Micrófono', 'Turn on Microphone'), tx('Recarga la página', 'Reload the page')]);
    if (q && !pendiente) { pendiente = true; q.addEventListener('change', () => { if (q.state !== 'denied') { pendiente = false; A.avisa(tx('Listo, toca el micrófono y háblame.', 'All set. Tap the microphone and talk to me.')); } }, { once: true }); }
  }

  async function empieza() {
    if (g || mic.getAttribute('aria-busy') === 'true') return; mic.setAttribute('aria-busy', 'true'); sonando?.pause();
    const ctx = new Ctx(); let flujo;
    try { flujo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
    catch (e) { ctx.close(); mic.removeAttribute('aria-busy'); return sinMicrofono(e); }
    mic.removeAttribute('aria-busy'); ctx.resume?.();
    const rec = new MediaRecorder(flujo), partes = [], an = ctx.createAnalyser(); an.fftSize = 512; ctx.createMediaStreamSource(flujo).connect(an);
    const yo = g = { ctx, flujo, rec, an, t0: performance.now(), niveles: [], manda: false };
    rec.ondataavailable = e => { if (e.data.size) partes.push(e.data); };
    rec.onstop = () => { suelta(yo); if (yo.manda) listo(new Blob(partes, { type: rec.mimeType }), ctx); else ctx.close(); };
    rec.start(); f.classList.add('grabando'); caja.hidden = false; caja.querySelector('[data-voz=manda]').focus({ preventScroll: true }); pinta();
  }
  function suelta(x) { x.flujo.getTracks().forEach(t => t.stop()); if (g !== x) return; g = null; f.classList.remove('grabando'); caja.hidden = true; }
  function termina(manda) { if (!g || g.rec.state === 'inactive') return; g.manda = manda && performance.now() - g.t0 > 600; g.rec.stop(); }

  function pinta() {
    if (!g) return; const s = (performance.now() - g.t0) / 1000; reloj.textContent = mmss(s); if (s >= MAX) return termina(true);
    const d = new Uint8Array(g.an.fftSize); g.an.getByteTimeDomainData(d); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v - 128) / 128);
    if (!g.ult || s - g.ult > 0.07) { g.ult = s; g.niveles.push(Math.min(1, m * 2.2)); }
    const r = Math.min(2, devicePixelRatio), w = onda.clientWidth * r, h = onda.clientHeight * r, c = onda.getContext('2d'), paso = 5 * r; if (onda.width !== Math.round(w)) { onda.width = Math.round(w); onda.height = Math.round(h); }
    c.clearRect(0, 0, w, h); c.fillStyle = '#FFF1DC';
    g.niveles.slice(-Math.floor(w / paso)).reverse().forEach((n, i) => { const a = Math.max(3 * r, n * h); c.fillRect(w - (i + 1) * paso, (h - a) / 2, 3 * r, a); });
    requestAnimationFrame(pinta);
  }

  /* lo que grabó el teléfono → muestras a 16 kHz en un solo canal */
  async function muestras(blob, ctx) {
    const b = await new Promise(async (ok, no) => { try { const q = ctx.decodeAudioData(await blob.arrayBuffer(), ok, no); q?.then?.(ok, no); } catch (e) { no(e); } });
    const C = Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i)), k = b.sampleRate / HZ, n = Math.min(MAX * HZ, Math.floor(b.length / k)), s = new Float32Array(n);
    for (let i = 0; i < n; i++) { const a = Math.floor(i * k), z = Math.max(a + 1, Math.floor((i + 1) * k)); let t = 0; for (const c of C) for (let j = a; j < z; j++) t += c[j]; s[i] = t / (z - a) / C.length; }
    return s;
  }
  function wav(s) {
    const b = new DataView(new ArrayBuffer(44 + s.length * 2)), t = (o, x) => [...x].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    t(0, 'RIFF'); b.setUint32(4, 36 + s.length * 2, true); t(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, HZ, true); b.setUint32(28, HZ * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); t(36, 'data'); b.setUint32(40, s.length * 2, true);
    for (let i = 0; i < s.length; i++) b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s[i])) * 32767, true);
    return new Blob([b], { type: 'audio/wav' });
  }
  const suena = '<svg class="toca" viewBox="0 0 24 24"><path d="M7 4.5v15l12.500-7.500z"/></svg><svg class="pausa" viewBox="0 0 24 24"><path d="M6.500 5h4v14h-4zM13.500 5h4v14h-4z"/></svg>'.replace(/(\.\d)00/g, '$1');
  function reproductor(s, blob) {
    const N = 26, picos = Array.from({ length: N }, (_, i) => { let m = 0; for (let j = Math.floor(i * s.length / N); j < (i + 1) * s.length / N; j += 8) m = Math.max(m, Math.abs(s[j] || 0)); return m; }), tope = Math.max(0.05, ...picos), dura = s.length / HZ;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'chat__voz'; b.setAttribute('aria-label', tx('Oír tu audio', 'Play your recording'));
    b.innerHTML = `<i>${suena}</i><span>${picos.map(x => `<u style="--h:${(x / tope).toFixed(2)}"></u>`).join('')}</span><b>${mmss(Math.max(1, Math.round(dura)))}</b>`;
    const u = URL.createObjectURL(blob), a = new Audio(u), B = b.querySelectorAll('u'), t = b.querySelector('b'); urls.add(u);
    const marca = () => { const x = a.currentTime / dura; B.forEach((e, i) => e.classList.toggle('ya', i / N < x)); t.textContent = mmss(a.currentTime || Math.max(1, Math.round(dura))); };
    a.ontimeupdate = marca; a.onplay = () => { if (sonando && sonando !== a) sonando.pause(); sonando = a; b.classList.add('suena'); }; a.onpause = () => b.classList.remove('suena'); a.onended = () => { a.currentTime = 0; marca(); };
    b.onclick = () => a.paused ? a.play().catch(() => {}) : a.pause();
    return b;
  }
  async function listo(blob, ctx) {
    let s; try { s = await muestras(blob, ctx); } catch (e) {} ctx.close();
    if (!s || s.length < HZ * 0.4) return A.avisa(tx('No alcancé a oírte. Intenta otra vez.', 'I didn’t catch that. Try again.'));
    const w = wav(s);
    A.dice('', { boton: reproductor(s, w), async oye() {
      const corte = new AbortController(), t = setTimeout(() => corte.abort(), 30000);
      try { const r = await fetch(Checkout.API + '/chat/audio', { method: 'POST', headers: { 'Content-Type': 'audio/wav' }, body: w, signal: corte.signal }); if (!r.ok) throw r.status; return (await r.json()).texto || ''; } finally { clearTimeout(t); }
    } });
  }

  mic.addEventListener('click', empieza);
  caja.addEventListener('click', e => { const v = e.target.closest('[data-voz]')?.dataset.voz; if (v) termina(v === 'manda'); });
  addEventListener('keydown', e => { if (e.key === 'Escape') termina(false); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { termina(false); sonando?.pause(); } });
  document.addEventListener('click', e => { if (e.target.closest('[data-nueva]')) { termina(false); sonando?.pause(); urls.forEach(u => URL.revokeObjectURL(u)); urls.clear(); } });
})();
