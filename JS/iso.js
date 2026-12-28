/* Plato isométrico (salchicosteña y mazorcada).
   La foto es el plato servido de la casa, recortado, en porcelana negra y sin salsa.
   Encima, un canvas donde los ingredientes caen en la cima y ruedan por la montaña hasta su
   puesto: lo que una especialidad trae de más (data-lleva) y los extras que la gente escoge. Las salsas se sirven aparte, así que no se dibujan. JS/plato.js le dice qué hay con
   Iso.poner({ ex, lleva }).

   Reparto: cada pieza prueba varios puestos y se queda con el más lejano de todas las que ya hay,
   así ningún topping tapa a otro ni queda una zona vacía.

   .isla[data-comida] = la silueta de la comida en la foto (0 a 1000): puntos "x,y x,y ...". */
window.Iso = (() => {
  const isla = document.querySelector('.isla'); if (!isla) return null;
  const PERILLAS = { caida: 520, /* ms que tarda en caer una pieza */ lluvia: 420, /* ms en que se reparte la lluvia */ alto: 620, /* desde qué altura cae */ rueda: 0.6, /* qué tanto cae hacia la cima antes de rodar (0 a 1) */ pieza: 1.14, /* tamaño general de las piezas */ intentos: 140, /* puestos que prueba cada pieza: más = más parejo */ cantidad: 2.1, /* cuántas piezas por ingrediente */ turno: 260 /* ms entre un ingrediente y el siguiente */ };
  const cv = isla.querySelector('canvas'), c = cv.getContext('2d'), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COMIDA = isla.dataset.comida.trim().split(/\s+/).map(p => p.split(',').map(Number)), xs = COMIDA.map(p => p[0]), ys = COMIDA.map(p => p[1]);
  const X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys), CIMA = [(X0 + X1) / 2, Y0 + (Y1 - Y0) * 0.3];
  const AREA = Math.abs(COMIDA.reduce((s, [a, b], i) => { const [e, f] = COMIDA[(i + 1) % COMIDA.length]; return s + a * f - e * b; }, 0)) / 2;
  const dentro = (x, y) => { let d = false; for (let i = 0, j = COMIDA.length - 1; i < COMIDA.length; j = i++) { const [a, b] = COMIDA[i], [e, f] = COMIDA[j]; if (b > y !== f > y && x < (e - a) * (y - b) / (f - b) + a) d = !d; } return d; };
  let piezas = [], hojas = {}, sombras = {}, corre = false, esc = 1;

  const medir = () => { const r = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth; if (!w) return; cv.width = cv.height = Math.round(w * r); esc = cv.width / 1000; dibujar(performance.now()); };
  function lluvia(n, k, u0, t0) {
    const p = Piezas.CAT[n], N = Math.max(4, Math.round(p.n * PERILLAS.cantidad)), r = Piezas.azar(p.f * 131 + (p.h === 'v' ? 7000 : 0) + u0 * 7919 + 5), out = [], ya = piezas.filter(q => !q.sale), LADO = Math.sqrt(AREA * 1.2 / N) * 0.92;
    for (let i = 0; i < N; i++) {
      let mejor = null, lejos = -1e9;
      for (let c = 0; c < PERILLAS.intentos; c++) {
        const x = X0 + r() * (X1 - X0), y = Y0 + r() * (Y1 - Y0); if (!dentro(x, y)) continue;
        /* primero lejos de los de su mismo topping (hasta LADO, su separación ideal) y después lejos de los demás */
        let suyos = 1, otros = 1; for (const q of out) suyos = Math.min(suyos, Math.hypot(q.x - x, (q.y - y) * 1.2) / LADO); for (const q of ya) { const m = Math.hypot(q.x - x, (q.y - y) * 1.2) / ((q.t + p.t) * 0.5); if (q.n === n) suyos = Math.min(suyos, m * 0.9); else otros = Math.min(otros, m); }
        const d = suyos * 1.7 + otros;
        if (d > lejos) { lejos = d; mejor = [x, y]; }
      }
      if (!mejor) continue;
      const [x, y] = mejor;
      out.push({ n, x, y, z: y, f: p.f, h: p.h, k: Math.floor(r() * Piezas.COLS), t: p.t * PERILLAS.pieza * (0.9 + r() * 0.2) * (0.9 + 0.2 * (y - Y0) / (Y1 - Y0)), g: r() * 6.283, giro: (r() - 0.5) * 6, t0: t0 + r() * PERILLAS.lluvia, sale: 0, orden: k });
    }
    return out;
  }
  /* orden en que caen, de abajo hacia arriba: lo verde, el queso y la papita, y encima las carnes para que se vean */
  const CAPA = ['Lechuga', 'Queso extra', 'Papa ripio', 'Carne molida', 'Pollo desmechado', 'Carne desmechada', 'Maíz', 'Chorizo', 'Tocineta', 'Camarones'];
  let turno = 0;
  function poner({ ex, lleva }) {
    const ya = performance.now(), quiero = new Map(), toca = () => { if (quieto) return -1e6; turno = Math.max(turno, ya); const t = turno; turno += PERILLAS.turno; return t; };
    [...lleva].sort((a, b) => CAPA.indexOf(a) - CAPA.indexOf(b)).forEach((n, k) => quiero.set(n + '#L', [n, 9, k]));
    ex.forEach(([n, q]) => { for (let u = 0; u < q; u++) quiero.set(n + '#' + u, [n, u, 0]); });
    const hay = new Set(piezas.filter(p => !p.sale).map(p => p.id));
    piezas.forEach(p => { if (!p.sale && !quiero.has(p.id)) p.sale = ya; });
    quiero.forEach(([n, u, k], id) => { if (hay.has(id) || !Piezas.CAT[n]) return; const o = u === 9 ? k : 100 + serie++; lluvia(n, o, u, toca()).forEach(p => { p.id = id; piezas.push(p); }); });
    piezas.sort((a, b) => a.orden - b.orden || a.z - b.z);
    andar();
  }
  let serie = 0;

  function dibujar(t) {
    c.setTransform(esc, 0, 0, esc, 0, 0); c.clearRect(0, 0, 1000, 1000); let vivo = false;
    piezas = piezas.filter(p => !p.sale || t - p.sale < 320);
    for (const p of piezas) {
      const im = hojas[p.h]; if (!im) continue;
      let q = (t - p.t0) / PERILLAS.caida; if (q < 0) { vivo = true; continue; }
      let dy = 0, dx = 0, g = p.g, a = Math.min(1, q * 4), e = 1; const cimaX = (CIMA[0] - p.x) * PERILLAS.rueda, cimaY = (CIMA[1] - p.y) * PERILLAS.rueda;
      /* primero cae sobre la cima y después rueda ladera abajo hasta su puesto */
      if (q < 1) { dx = cimaX; dy = cimaY - PERILLAS.alto * (1 - q * q); g += p.giro; vivo = true; }
      else if (q < 1.9) { const s = (1 - (q - 1) / 0.9) ** 3; dx = cimaX * s; dy = cimaY * s; g += p.giro * s; vivo = true; }
      if (p.sale) { const s = (t - p.sale) / 320; a = 1 - s; dy -= 130 * s * s; e = 1 + s * 0.15; vivo = true; }
      /* sombra: la silueta de la pieza; se junta con ella a medida que baja */
      const cerca = q < 1 ? Math.max(0, 1 - PERILLAS.alto * (1 - q * q) / 260) : 1;
      if (cerca > 0) { c.save(); c.globalAlpha = 0.5 * cerca * a; c.translate(p.x + dx + 4, p.y + (q < 1 ? cimaY : dy) + 8); c.scale(e, e * 0.82); c.rotate(g); const m = Piezas.S / 2; c.drawImage(sombras[p.h], p.k * m, p.f * m, m, m, -p.t * 0.54, -p.t * 0.54, p.t * 1.08, p.t * 1.08); c.restore(); }
      c.save(); c.globalAlpha = a; c.translate(p.x + dx, p.y + dy); c.scale(e, e * 0.82); Piezas.pinta(c, im, p.f, p.k, 0, 0, p.t, g); c.restore();
    }
    return vivo;
  }
  function andar() { if (corre) return; corre = true; const paso = t => { if (dibujar(t)) requestAnimationFrame(paso); else corre = false; }; requestAnimationFrame(paso); }

  Promise.all(['c', 'v'].map(h => Piezas.cargar(h).then(im => { hojas[h] = im; if (im) sombras[h] = Piezas.sombra(im); andar(); })));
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
