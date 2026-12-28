/* Plato isométrico (salchicosteña y mazorcada).
   La foto es la base "virgen" (papas con salchicha, o maíz) servida plana y redonda, como una
   pizza. Encima, un canvas donde los ingredientes caen pieza por pieza, en orden y parejos:
   primero los de la especialidad, uno detrás de otro, y luego los extras que la gente escoge.
   Las salsas se riegan en zigzag. JS/plato.js le dice qué hay con Iso.poner({ ex, sa, lleva }).

   .isla[data-comida] = el disco de comida en la foto (0 a 1000): centro x, centro y, radio a lo
   ancho, radio a lo alto. */
window.Iso = (() => {
  const isla = document.querySelector('.isla'); if (!isla) return null;
  const PERILLAS = { caida: 520, /* ms que tarda en caer una pieza */ lluvia: 420, /* ms en que se reparte la lluvia */ alto: 620, /* desde qué altura cae */ rebote: 22, turno: 260, /* ms entre un ingrediente y el siguiente */ salsa: 900 /* ms del chorro */ };
  const SALSAS = { 'Salsa Pa\'l Filo': ['#F4E3A1', '#C9A94F'], 'Salsa rosada': ['#F2A08C', '#BE5B4A'], 'Salsa verde': ['#A9C77A', '#5E8239'], 'Salsa de tocino': ['#E9C9A0', '#A8713F'], 'Salsa de tomate': ['#D4291C', '#7E0F0A'], 'Salsa BBQ': ['#6B2A14', '#2E0E06'], 'Salsa de chile': ['#E2531B', '#8E2208'] };
  const cv = isla.querySelector('canvas'), c = cv.getContext('2d'), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [CX, CY, RX, RY] = isla.dataset.comida.split(/[ ,]+/).map(Number);
  let piezas = [], salsas = [], hojas = {}, corre = false, esc = 1;

  const medir = () => { const r = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth; if (!w) return; cv.width = cv.height = Math.round(w * r); esc = cv.width / 1000; dibujar(performance.now()); };
  const punto = (a, b) => [CX + RX * a, CY + RY * b];
  function lluvia(n, k, u0, t0) {
    const p = Piezas.CAT[n], r = Piezas.azar(p.f * 131 + ({ v: 7000, q: 3000 }[p.h] || 0) + u0 * 7919 + 5), out = [], vira = r() * 6.283;
    for (let i = 0; i < p.n; i++) {
      /* espiral de girasol: parejo de verdad, con un pelo de desorden para que se vea hecho a mano */
      const d = Math.sqrt((i + 0.5) / p.n) * 0.9 + (r() - 0.5) * 0.07, a = i * 2.39996 + vira + (r() - 0.5) * 0.25, [x, y] = punto(d * Math.cos(a), d * Math.sin(a));
      out.push({ n, x, y, f: p.f, h: p.h, k: Math.floor(r() * Piezas.COLS), t: p.t * (0.88 + r() * 0.24) * (0.95 + 0.06 * (y - CY) / RY), g: r() * 6.283, giro: (r() - 0.5) * 5, t0: t0 + r() * PERILLAS.lluvia, sale: 0, orden: k });
    }
    return out;
  }
  function chorro(n, u0, ahora) {
    /* zigzag de mano: curvas sueltas, más gruesas donde el chorro frena */
    const r = Piezas.azar(n.length * 53 + n.charCodeAt(n.length - 1) * 17 + u0 * 311), pts = [], vueltas = 4 + Math.floor(r() * 2), fase = r() * 6.283, inv = r() > 0.45, N = vueltas * 46, o1 = r() * 9, o2 = r() * 9;
    for (let i = 0; i <= N; i++) {
      const q = i / N, w = q * vueltas * 6.283 + fase, a = 0.07 + 0.86 * q + 0.035 * Math.sin(w * 0.5 + o1) + 0.012 * Math.sin(i * 0.33 + o2), b = 0.5 + (0.37 + 0.06 * Math.sin(w * 0.37 + o2)) * Math.sin(w) + 0.012 * Math.sin(i * 0.41 + o1);
      /* del cuadro al disco: el zigzag se angosta hacia los bordes */
      const A = a * 2 - 1, B = (b * 2 - 1) * Math.sqrt(Math.max(0, 1 - A * A)) * 1.12, [x, y] = inv ? punto(B, A) : punto(A, B); pts.push([x, y, 0.72 + 0.5 * Math.abs(Math.sin(w)) ** 3 + 0.16 * Math.sin(i * 0.52 + o1)]);
    }
    return { id: n + '#' + u0, col: SALSAS[n] || SALSAS['Salsa rosada'], pts, t0: ahora, sale: 0 };
  }

  /* orden de abajo hacia arriba: verde, proteínas, maíz y queso; los extras van encima */
  const CAPA = ['Lechuga', 'Carne molida', 'Pollo desmechado', 'Carne desmechada', 'Chorizo', 'Maíz', 'Queso extra', 'Tocineta', 'Camarones'];
  let turno = 0;
  function poner({ ex, sa, lleva }) {
    const ya = performance.now(), quiero = new Map(), quieroS = new Map(), toca = () => { if (quieto) return -1e6; turno = Math.max(turno, ya); const t = turno; turno += PERILLAS.turno; return t; };
    lleva.filter(n => !SALSAS[n]).sort((a, b) => CAPA.indexOf(a) - CAPA.indexOf(b)).forEach((n, k) => quiero.set(n + '#L', [n, 9, k]));
    ex.forEach(([n, q]) => { for (let u = 0; u < q; u++) quiero.set(n + '#' + u, [n, u, 0]); });
    lleva.filter(n => SALSAS[n]).forEach(n => quieroS.set(n + '#L', [n, 9])); sa.forEach(([n, q]) => { for (let u = 0; u < Math.min(q, 4); u++) quieroS.set(n + '#' + u, [n, u]); });
    const hay = new Set(piezas.filter(p => !p.sale).map(p => p.id)), hayS = new Set(salsas.filter(s => !s.sale).map(s => s.id));
    piezas.forEach(p => { if (!p.sale && !quiero.has(p.id)) p.sale = ya; });
    salsas.forEach(s => { if (!s.sale && !quieroS.has(s.id)) s.sale = ya; });
    quiero.forEach(([n, u, k], id) => { if (hay.has(id) || !Piezas.CAT[n]) return; const o = u === 9 ? k : 100 + serie++; lluvia(n, o, u, toca()).forEach(p => { p.id = id; piezas.push(p); }); });
    quieroS.forEach(([n, u], id) => { if (!hayS.has(id)) { const s = chorro(n, u, toca() + (quieto ? 0 : 250)); s.id = id; salsas.push(s); } });
    piezas.sort((a, b) => a.orden - b.orden || a.y - b.y);
    andar();
  }
  let serie = 0;

  function dibujar(t) {
    c.setTransform(esc, 0, 0, esc, 0, 0); c.clearRect(0, 0, 1000, 1000); let vivo = false;
    piezas = piezas.filter(p => !p.sale || t - p.sale < 320); salsas = salsas.filter(s => !s.sale || t - s.sale < 320);
    for (const p of piezas) {
      const im = hojas[p.h]; if (!im) continue;
      let q = (t - p.t0) / PERILLAS.caida; if (q < 0) { vivo = true; continue; }
      let dy = 0, g = p.g, a = Math.min(1, q * 4), e = 1;
      if (q < 1) { dy = -PERILLAS.alto * (1 - q * q); g += p.giro * (1 - q); vivo = true; }
      else if (q < 1.45) { dy = -PERILLAS.rebote * Math.sin((q - 1) / 0.45 * Math.PI); vivo = true; }
      if (p.sale) { const s = (t - p.sale) / 320; a = 1 - s; dy -= 130 * s * s; e = 1 + s * 0.15; vivo = true; }
      /* sombra: se junta a medida que la pieza baja */
      const cerca = Math.max(0, 1 + dy / 260);
      if (cerca > 0) { c.save(); c.globalAlpha = 0.3 * cerca * a; c.translate(p.x + 5, p.y + 9); c.scale(1, 0.55); c.fillStyle = '#1a0d05'; c.beginPath(); c.arc(0, 0, p.t * 0.33, 0, 6.3); c.fill(); c.restore(); }
      c.save(); c.globalAlpha = a; c.translate(p.x, p.y + dy); c.scale(e, e * 0.78); Piezas.pinta(c, im, p.f, p.k, 0, 0, p.t, g); c.restore();
    }
    c.lineCap = c.lineJoin = 'round';
    for (const s of salsas) {
      const q = Math.min(1, (t - s.t0) / PERILLAS.salsa); if (q < 0) { vivo = true; continue; } const n = Math.max(2, Math.floor(q * s.pts.length)), a = s.sale ? 1 - (t - s.sale) / 320 : 1; if (q < 1 || s.sale) vivo = true;
      const linea = (w, col, dx, dy) => { c.strokeStyle = col; for (let i = 1; i < n; i++) { const A = s.pts[i - 1], B = s.pts[i]; c.lineWidth = w * B[2]; c.beginPath(); c.moveTo(A[0] + dx, A[1] + dy); c.lineTo(B[0] + dx, B[1] + dy); c.stroke(); } };
      c.globalAlpha = a * 0.05; linea(15, '#1a0d05', 3, 7); c.globalAlpha = a; linea(12.5, s.col[1], 0, 1.6); linea(10, s.col[0], 0, 0); c.globalAlpha = a * 0.16; linea(2.6, '#fff6e0', -1.5, -2.8);
      if (q < 1) { const [x, y] = s.pts[n - 1]; c.globalAlpha = 0.95; c.strokeStyle = s.col[0]; c.lineWidth = 8; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 5, y - 200, x + 12, -40); c.stroke(); }
      c.globalAlpha = 1;
    }
    return vivo;
  }
  function andar() { if (corre) return; corre = true; const paso = t => { if (dibujar(t)) requestAnimationFrame(paso); else corre = false; }; requestAnimationFrame(paso); }

  Promise.all(['c', 'v', 'q'].map(h => Piezas.cargar(h).then(im => { hojas[h] = im; andar(); })));
  new ResizeObserver(medir).observe(cv);
  /* se inclina apenas con el mouse, para que se sienta que tiene volumen */
  if (!quieto && matchMedia('(pointer: fine)').matches) {
    isla.addEventListener('pointermove', e => { const r = isla.getBoundingClientRect(); isla.style.setProperty('--ry', ((e.clientX - r.left) / r.width - 0.5) * 7 + 'deg'); isla.style.setProperty('--rx', (0.5 - (e.clientY - r.top) / r.height) * 7 + 'deg'); });
    isla.addEventListener('pointerleave', () => { isla.style.setProperty('--ry', '0deg'); isla.style.setProperty('--rx', '0deg'); });
  }
  /* pedido agregado: el plato da un brinco y queda limpio */
  const listo = () => { if (!quieto) isla.animate([{ scale: 1 }, { scale: 0.96, offset: 0.3 }, { scale: 1.03, offset: 0.65 }, { scale: 1 }], { duration: 520, easing: 'ease-out' }); };
  return { poner, listo, PERILLAS };
})();
