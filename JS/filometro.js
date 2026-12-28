/* Filómetro: el cliente mide su hambre y se lleva un afiche de 1080×1920 para historias.
   El dibujo del canvas es exactamente la imagen que se comparte. Todo pasa en el
   teléfono del cliente: no se sube nada a ningún servidor. */
(() => {
  const cv = document.getElementById('historia'); if (!cv) return;
  const c = cv.getContext('2d'), W = 1080, H = 1920, en = document.documentElement.lang === 'en';
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* frase (dos líneas), pizzas en la torre y colores del fondo por nivel */
  const NIVELES = [
    { es: ['Un', 'filito'], en: ['Just a', 'filito'], n: 1, f: ['#5B0DA8', '#1E0740'], combo: 1 },
    { es: ['Tengo', 'filo'], en: ['Got', 'filo'], n: 2, f: ['#7A1FD0', '#2A0958'], combo: 1 },
    { es: ['Filo', 'del bueno'], en: ['Serious', 'filo'], n: 3, f: ['#C4255A', '#3B0A4A'], combo: 2 },
    { es: ['Cule', 'filo'], en: ['Cule', 'filo'], n: 4, f: ['#FF3B3F', '#7D0A22'], combo: 0 },
    { es: ['¡Me muero', 'del filo!'], en: ['Dying', 'of filo'], n: 5, f: ['#FF9A1F', '#C22B12'], combo: 0 },
  ];
  const COMBOS = ['Combo parche', 'Combo parcero', 'Combo ¡ay Dios mío!'];
  const carga = src => { const i = new Image(); i.src = src; return i; };
  const PZ = ['hawaiana', 'ay-dios-mio', 'la-4k', 'californiana', 'tropical', 'camarones'].map(n => carga('IMG/Pizzas/' + n + '.webp?v=82'));
  const logo = carga('IMG/Marca/logo-principal.png');
  /* la misma esquina de la portada es el fondo del afiche; si no carga, queda el color */
  const esquina = new Image(); esquina.crossOrigin = 'anonymous'; esquina.src = 'https://d2ol7oe51mr4n9.cloudfront.net/user_3O5JYrC8dETzxDj2P7PF1ITkvZV/7893746d-21d3-4cc7-ab5e-66b04b6ced8a.webp';
  /* sombra ya pintada: dibujarla es mucho más liviano que pedirle un desenfoque al celular en cada cuadro */
  const sombra = document.createElement('canvas'); sombra.width = sombra.height = 300;
  { const m = sombra.getContext('2d'), z = m.createRadialGradient(150, 150, 105, 150, 150, 150); z.addColorStop(0, 'rgb(5 3 10 / 0.75)'); z.addColorStop(1, 'rgb(5 3 10 / 0)'); m.fillStyle = z; m.fillRect(0, 0, 300, 300); }
  let fondo = null; /* se pinta una sola vez */
  const pintarFondo = () => {
    if (!esquina.naturalWidth) return;
    fondo = document.createElement('canvas'); fondo.width = W; fondo.height = H; const f = fondo.getContext('2d');
    /* llena el alto y recorta los lados (0.5 = centro) */
    const an = H * esquina.naturalWidth / esquina.naturalHeight; f.drawImage(esquina, (W - an) * 0.5, 0, an, H);
    const v = f.createLinearGradient(0, 0, 0, 900); v.addColorStop(0, 'rgb(13 9 25 / 0.8)'); v.addColorStop(1, 'rgb(13 9 25 / 0.1)'); f.fillStyle = v; f.fillRect(0, 0, W, H);
  };
  let nivel = 3, gira = 0, golpe = 1, visible = false, ultima = 0;

  function letrero(t, x, y, px, color) {
    c.font = `400 ${px}px "Lilita One"`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
    t = t.toUpperCase();
    for (let i = 12; i > 0; i--) { c.fillStyle = '#0D0919'; c.strokeStyle = '#0D0919'; c.lineWidth = px * 0.075; const d = px * 0.011 * i; c.strokeText(t, x + d, y + d); c.fillText(t, x + d, y + d); }
    c.strokeStyle = '#FFF1DC'; c.lineWidth = px * 0.075; c.strokeText(t, x, y); c.fillStyle = color; c.fillText(t, x, y);
  }
  function cabe(t, max, tope) { c.font = '400 100px "Lilita One"'; return Math.min(tope, max / c.measureText(t.toUpperCase()).width * 100); }

  function dibujar(t) {
    const k = NIVELES[nivel - 1], g = c.createRadialGradient(W / 2, 1130, 60, W / 2, 1130, 1250);
    g.addColorStop(0, k.f[0]); g.addColorStop(1, k.f[1]); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (fondo) c.drawImage(fondo, 0, 0);
    /* torre de pizzas: una por nivel; la de adelante va de última */
    const d = 780 - k.n * 26, paso = k.n > 1 ? 350 / (k.n - 1) : 0;
    for (let i = k.n - 1; i >= 0; i--) {
      const im = PZ[(gira + i) % PZ.length]; if (!im.naturalWidth) continue;
      const lado = i ? (i % 2 ? 1 : -1) * 90 : 0, y = 1240 - i * paso * 0.7 + (k.n === 1 ? -60 : 0), s = i ? 1 : golpe;
      c.save(); c.translate(W / 2 + lado, y); c.drawImage(sombra, -d * 0.6, -d * 0.6 + 34, d * 1.2, d * 1.2); c.rotate((i % 2 ? -1 : 1) * t * 0.00015 + i); c.scale(s, s);
      c.drawImage(im, -d / 2, -d / 2, d, d); c.restore();
    }
    const [a, b] = en ? k.en : k.es, pa = cabe(a, 900, 250), pb = cabe(b, 900, 290);
    letrero(a, W / 2, 210 + pa * 0.75, pa, '#FFF1DC' === k.f[0] ? '#FF2440' : '#FFB700'); letrero(b, W / 2, 225 + pa * 0.75 + pb * 0.9, pb, '#FFB700');
    const s = c.createLinearGradient(0, 1380, 0, H); s.addColorStop(0, 'rgb(13 9 25 / 0)'); s.addColorStop(0.55, 'rgb(13 9 25 / 0.82)'); s.addColorStop(1, 'rgb(13 9 25 / 0.95)'); c.fillStyle = s; c.fillRect(0, 1380, W, H - 1380);
    if (logo.naturalWidth) { const w = 330, h = w * logo.naturalHeight / logo.naturalWidth; c.drawImage(logo, W / 2 - w / 2, 1575, w, h); }
    c.font = '800 34px Nunito'; c.textAlign = 'center'; c.fillStyle = '#FFF1DC'; c.fillText('San José, California', W / 2, 1890);
  }
  const reco = document.getElementById('recoFilo');
  function poner(n) {
    nivel = n; golpe = quieto ? 1 : 0.82;
    if (window.gsap && !quieto) gsap.to({ v: golpe }, { v: 1, duration: 0.7, ease: 'elastic.out(1, 0.45)', onUpdate() { golpe = this.targets()[0].v; } });
    const a = document.createElement('a'); a.href = '#combos'; a.textContent = COMBOS[NIVELES[n - 1].combo];
    a.addEventListener('click', e => { if (innerWidth < 900) e.preventDefault(); window.PaloFilo?.sirve([2, 0, 1][NIVELES[n - 1].combo]); });
    reco.replaceChildren(en ? 'For that much filo: ' : 'Para ese filo, pídete el ', a);
    dibujar(performance.now());
  }
  const pizzas = [...document.querySelectorAll('[data-nivel]')];
  const marcar = n => pizzas.forEach((b, i) => { b.classList.toggle('puesta', i < n); b.setAttribute('aria-checked', i === n - 1); b.tabIndex = i === n - 1 ? 0 : -1; });
  pizzas.forEach((b, i) => {
    b.addEventListener('click', () => { marcar(i + 1); poner(i + 1); });
    b.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key], x = pizzas[i + d]; if (!d || !x) return; e.preventDefault(); x.focus(); x.click(); });
  });
  marcar(3);
  document.getElementById('otraPizza').addEventListener('click', () => { gira = (gira + 1) % PZ.length; poner(nivel); });

  document.getElementById('subirFilo').addEventListener('click', async () => {
    const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
    const f = new File([blob], 'mi-filo.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });

  /* solo se redibuja cuando está en pantalla, a 30 cuadros */
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) requestAnimationFrame(cuadro); }).observe(cv);
  function cuadro(t) { if (!visible) return; if (t - ultima > 32) { ultima = t; dibujar(t); } if (!quieto) requestAnimationFrame(cuadro); }
  Promise.all([document.fonts.load('400 100px "Lilita One"'), document.fonts.load('800 34px Nunito'), ...[...PZ, logo, esquina].map(i => i.decode().catch(() => {}))]).then(() => { pintarFondo(); poner(3); });
})();
