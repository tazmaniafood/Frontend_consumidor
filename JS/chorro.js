/* Chorro de salsa sobre el plato (pizza, salchicosteña y mazorcada).
   Al escoger una salsa cae un chorro desde arriba, va y viene, y deja su hilo sobre la comida.
   Si se quita, el hilo se borra. Uso: Chorro.poner([['Salsa rosada', 2], ...]).
   También: Plato.seVe() dice si el plato está a la vista y Plato.espera() cuánto demorar una
   animación para que la persona alcance a verla cuando la página sube (JS/toppings.js). */
window.Plato = (() => {
  const st = document.getElementById('stage');
  const seVe = () => {
    if (!st) return true;
    const r = st.getBoundingClientRect(), a = document.querySelector('.carpa')?.getBoundingClientRect().bottom || 0;
    return Math.min(r.bottom, innerHeight) - Math.max(r.top, a) > r.height * 0.88;
  };
  return { GRACIA: 320, seVe, espera: () => (seVe() ? 0 : 950) };
})();
window.Chorro = (() => {
  const plato = document.getElementById('pz'); if (!plato) return null;
  const PERILLAS = { dura: 1250, /* ms que tarda en regarse */ grosor: 15, /* ancho del hilo (1000 = ancho del plato) */ vueltas: 6, /* idas y venidas */ tope: 3 /* hilos que se dibujan por salsa */ };
  /* color del hilo, su borde y su reflejo */
  const TINTA = { 'filo': ['#FFC93C', '#B87408', '#FFEFA8'], 'rosada': ['#F4A08C', '#B9563F', '#FFE0D4'], 'verde': ['#79BD45', '#37661B', '#D2F0A8'], 'tocino': ['#E9B48A', '#94532B', '#FFE6CF'], 'tomate': ['#D7261E', '#7D0F0A', '#FF8F7E'], 'bbq': ['#6B2414', '#2E0C05', '#C4694C'], 'chile': ['#D8432A', '#6E0F05', '#FFA27C'] };
  const tinta = n => { const k = n.toLowerCase(); return TINTA[Object.keys(TINTA).find(x => k.includes(x))] || TINTA.rosada; };
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, iso = plato.classList.contains('isla');
  /* por dónde va la comida en el plato: centro, radios y giro */
  const Z = iso ? { x: 487, y: 452, rx: 265, ry: 165, a: 0.2 } : { x: 500, y: 500, rx: 350, ry: 350, a: 0 };
  const ALTO = 450; /* aire que tiene el lienzo por encima del plato */
  const cv = document.createElement('canvas'); cv.className = 'chorro'; cv.setAttribute('aria-hidden', 'true'); plato.append(cv);
  const c = cv.getContext('2d'); let hilos = [], corre = false, turno = 0;

  function camino(semilla) {
    const N = 170, g = Z.a + semilla * 0.83, f = semilla * 1.9, P = [];
    for (let i = 0; i <= N; i++) {
      const k = i / N, v = -0.86 + 1.72 * k, w = Math.sin(k * Math.PI * PERILLAS.vueltas + f) * Math.sqrt(1 - v * v) * 0.93 + Math.sin(k * 31 + f) * 0.025;
      const x = v * Math.cos(g) - w * Math.sin(g), y = v * Math.sin(g) + w * Math.cos(g);
      P.push([Z.x + x * Z.rx, Z.y + y * Z.ry, 1 + 0.2 * Math.sin(k * 23 + f * 2)]);
    }
    return P;
  }
  function hilo(h, hasta, alfa) {
    const P = h.p, n = Math.max(1, Math.floor(hasta * (P.length - 1))), G = PERILLAS.grosor;
    const capa = (dx, dy, extra, color, a) => {
      c.globalAlpha = alfa * a; c.strokeStyle = color; c.lineCap = c.lineJoin = 'round'; c.lineWidth = G * extra;
      c.beginPath(); c.moveTo(P[0][0] + dx, P[0][1] + dy); for (let i = 1; i <= n; i++) c.lineTo(P[i][0] + dx, P[i][1] + dy); c.stroke();
    };
    capa(3, 7, 1.15, '#1a0703', 0.42); capa(0, 1.5, 1.16, h.t[1], 1); capa(0, 0, 0.9, h.t[0], 1); capa(-1.5, -2.6, 0.24, h.t[2], 0.75);
    c.globalAlpha = 1; return P[n];
  }
  function dibujar(ahora) {
    let vivo = false; hilos = hilos.filter(h => !h.sale || ahora - h.sale < 260);
    const e = cv.width / 1000; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(e, 0, 0, e, 0, ALTO * e);
    for (const h of hilos) {
      const q = (ahora - h.t0) / PERILLAS.dura; if (q < 0) { vivo = true; continue; }
      const alfa = h.sale ? 1 - (ahora - h.sale) / 260 : 1; if (h.sale || q < 1.2) vivo = true;
      const k = Math.min(1, Math.max(0, (q - 0.14) / 0.86));
      if (k > 0) hilo(h, k, alfa);
      if (q < 1.2 && !h.sale) { /* el chorro que cae: arranca arriba, sigue la punta y al final se corta */
        const [x, y] = h.p[Math.floor(k * (h.p.length - 1))], arriba = -ALTO, largo = y - arriba, G = PERILLAS.grosor;
        const y0 = q > 1 ? arriba + largo * Math.min(1, (q - 1) / 0.2) ** 2 : arriba, y1 = q < 0.14 ? arriba + largo * (q / 0.14) ** 2 : y, bx = Z.x + (x - Z.x) * 0.55;
        const X = t => bx + (x - bx) * t * t, tira = (dx, w, color, a) => { c.globalAlpha = a; c.strokeStyle = color; c.lineCap = 'round'; c.lineWidth = w; c.beginPath(); for (let i = 0; i <= 14; i++) { const yy = y0 + (y1 - y0) * i / 14; c.lineTo(X((yy - arriba) / largo) + dx, yy); } c.stroke(); };
        if (y1 > y0 + 1) { tira(0, G * 1.12, h.t[1], 1); tira(0, G * 0.9, h.t[0], 1); tira(-2.4, G * 0.24, h.t[2], 0.8); }
        if (q >= 0.14 && q < 1.12) { c.globalAlpha = 1; c.fillStyle = h.t[1]; c.beginPath(); c.ellipse(x, y + 2, G * 1.25, G * 0.86, 0, 0, 7); c.fill(); c.fillStyle = h.t[0]; c.beginPath(); c.ellipse(x, y, G * 1.08, G * 0.7, 0, 0, 7); c.fill(); }
        c.globalAlpha = 1;
      }
    }
    return vivo;
  }
  const andar = () => { if (corre) return; corre = true; const paso = t => { if (dibujar(t)) requestAnimationFrame(paso); else corre = false; }; requestAnimationFrame(paso); };
  const medir = () => { const w = plato.clientWidth; if (!w) return; cv.width = Math.round(w * Math.min(devicePixelRatio || 1, 2)); cv.height = Math.round(cv.width * (1000 + ALTO) / 1000); dibujar(performance.now()); };
  new ResizeObserver(medir).observe(plato);

  let serie = 0;
  function poner(lista) {
    const ya = performance.now(), quiero = new Map();
    lista.forEach(([n, q]) => { for (let u = 0; u < Math.min(q, PERILLAS.tope); u++) quiero.set(n + '#' + u, n); });
    const hay = new Set(hilos.filter(h => !h.sale).map(h => h.id));
    hilos.forEach(h => { if (!h.sale && !quiero.has(h.id)) h.sale = ya; });
    quiero.forEach((n, id) => { if (hay.has(id)) return; turno = Math.max(turno, ya + Plato.espera()); hilos.push({ id, t: tinta(n), p: camino(serie++), t0: quieto ? -1e6 : turno, sale: 0 }); turno += 500; });
    andar();
  }
  return { poner, PERILLAS };
})();
