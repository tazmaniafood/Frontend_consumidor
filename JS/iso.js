/* Plato isométrico (salchicosteña y mazorcada).
   La foto es el plato real visto de tres cuartos; encima, un canvas donde los toppings caen
   pieza por pieza sobre el montículo y las salsas se riegan en zigzag. JS/plato.js le dice
   qué hay elegido con Iso.poner({ ex, sa, lleva }) y aquí se calcula qué cae y qué se va.

   La superficie de la comida es el rombo de .isla[data-comida]: las 4 esquinas del borde de la
   caja en la foto (0 a 1000), en orden: izquierda, fondo, derecha, frente; y al final, la
   altura del montículo. */
window.Iso = (() => {
  const isla = document.querySelector('.isla'); if (!isla) return null;
  const PERILLAS = { caida: 520, /* ms que tarda en caer una pieza */ lluvia: 420, /* ms en que se reparte la lluvia */ alto: 620, /* desde qué altura cae */ rebote: 26, salsa: 900 /* ms del chorro */ };
  const SALSAS = { 'Salsa Pa\'l Filo': ['#F4E3A1', '#C9A94F'], 'Salsa rosada': ['#F2A08C', '#BE5B4A'], 'Salsa verde': ['#A9C77A', '#5E8239'], 'Salsa de tocino': ['#E9C9A0', '#A8713F'], 'Salsa de tomate': ['#D4291C', '#7E0F0A'], 'Salsa BBQ': ['#6B2A14', '#2E0E06'], 'Salsa de chile': ['#E2531B', '#8E2208'] };
  const cv = isla.querySelector('canvas'), c = cv.getContext('2d'), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const D = isla.dataset.comida.split(/[ ,]+/).map(Number), [I, F, R, P] = [0, 2, 4, 6].map(i => [D[i], D[i + 1]]), ALTO = D[8];
  let piezas = [], salsas = [], hojas = {}, corre = false, esc = 1;

  const medir = () => { const r = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth; if (!w) return; cv.width = cv.height = Math.round(w * r); esc = cv.width / 1000; dibujar(performance.now()); };
  /* u: del lado izquierdo al derecho del fondo; v: del fondo al frente */
  function punto(u, v) {
    const a = [F[0] + (R[0] - F[0]) * u, F[1] + (R[1] - F[1]) * u], b = [I[0] + (P[0] - I[0]) * u, I[1] + (P[1] - I[1]) * u];
    const du = 1 - (2 * u - 1) ** 2, dv = 1 - (2 * v - 1) ** 2;
    return [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v - ALTO * Math.sqrt(Math.max(0, du * dv))];
  }
  function lluvia(n, k, u0, ahora) {
    const p = Piezas.CAT[n], r = Piezas.azar(p.f * 131 + ({ v: 7000, q: 3000 }[p.h] || 0) + u0 * 7919 + 5), out = [], base = r() * 997;
    for (let i = 0; i < p.n; i++) {
      /* Halton: reparte parejo sin que se vea la cuadrícula */
      const h = (j, b) => { let f = 1, s = 0; while (j > 0) { f /= b; s += f * (j % b); j = Math.floor(j / b); } return s; };
      const j = Math.floor(base) + i, u = 0.07 + 0.86 * h(j, 2), v = 0.07 + 0.86 * h(j, 3), [x, y] = punto(u, v);
      out.push({ id: n + '#' + u0, n, x, y, z: u + v, f: p.f, h: p.h, k: Math.floor(r() * Piezas.COLS), t: p.t * (0.86 + r() * 0.28) * (0.92 + 0.08 * (u + v)), g: r() * 6.283, giro: (r() - 0.5) * 5, t0: ahora + r() * PERILLAS.lluvia, sale: 0, orden: k });
    }
    return out;
  }
  function chorro(n, u0, ahora) {
    /* zigzag de mano: curvas sueltas, más gruesas donde el chorro frena */
    const r = Piezas.azar(n.length * 53 + n.charCodeAt(n.length - 1) * 17 + u0 * 311), pts = [], vueltas = 4 + Math.floor(r() * 2), fase = r() * 6.283, inv = r() > 0.45, N = vueltas * 46, o1 = r() * 9, o2 = r() * 9;
    for (let i = 0; i <= N; i++) {
      const q = i / N, w = q * vueltas * 6.283 + fase, a = 0.1 + 0.8 * q + 0.035 * Math.sin(w * 0.5 + o1) + 0.012 * Math.sin(i * 0.33 + o2), b = 0.5 + (0.37 + 0.06 * Math.sin(w * 0.37 + o2)) * Math.sin(w) + 0.012 * Math.sin(i * 0.41 + o1);
      const [x, y] = inv ? punto(b, a) : punto(a, b); pts.push([x, y, 0.72 + 0.5 * Math.abs(Math.sin(w)) ** 3 + 0.16 * Math.sin(i * 0.52 + o1)]);
    }
    return { id: n + '#' + u0, col: SALSAS[n] || SALSAS['Salsa rosada'], pts, t0: ahora, sale: 0 };
  }

  const ini = quieto ? -1e5 : 0;
  function poner({ ex, sa, lleva }) {
    const ahora = performance.now() + ini, quiero = new Map(), quieroS = new Map();
    lleva.forEach(n => quiero.set(n + '#L', [n, 9])); ex.forEach(([n, q]) => { for (let u = 0; u < q; u++) quiero.set(n + '#' + u, [n, u]); });
    sa.forEach(([n, q]) => { for (let u = 0; u < Math.min(q, 4); u++) quieroS.set(n + '#' + u, [n, u]); });
    const hay = new Set(piezas.filter(p => !p.sale).map(p => p.id)), hayS = new Set(salsas.filter(s => !s.sale).map(s => s.id));
    piezas.forEach(p => { if (!p.sale && !quiero.has(p.id)) p.sale = performance.now(); });
    salsas.forEach(s => { if (!s.sale && !quieroS.has(s.id)) s.sale = performance.now(); });
    quiero.forEach(([n, u], id) => { if (hay.has(id) || !Piezas.CAT[n]) return; lluvia(n, piezas.length, u, ahora).forEach(p => { p.id = id; piezas.push(p); }); });
    quieroS.forEach(([n, u], id) => { if (!hayS.has(id)) salsas.push(chorro(n, u, ahora)); });
    /* lo de atrás primero; si están cerca, manda el que se puso de último */
    piezas.sort((a, b) => Math.round(a.z * 7) - Math.round(b.z * 7) || a.orden - b.orden);
    andar();
  }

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
      const q = Math.min(1, (t - s.t0) / PERILLAS.salsa), n = Math.max(2, Math.floor(q * s.pts.length)), a = s.sale ? 1 - (t - s.sale) / 320 : 1; if (q < 1 || s.sale) vivo = true;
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
