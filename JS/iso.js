/* Plato isométrico (salchicosteña y mazorcada).
   La foto es la base "virgen" (papas con salchicha, o maíz) servida plana y redonda, como una
   pizza. Encima, un canvas donde los ingredientes caen pieza por pieza, en orden y parejos:
   primero los de la especialidad, uno detrás de otro, y luego los extras que la gente escoge.
   Las salsas se sirven aparte, así que no se dibujan. JS/plato.js le dice qué hay con Iso.poner({ ex, lleva }).

   .isla[data-comida] = el disco de comida en la foto (0 a 1000): centro x, centro y, radio a lo
   ancho, radio a lo alto. */
window.Iso = (() => {
  const isla = document.querySelector('.isla'); if (!isla) return null;
  const PERILLAS = { caida: 520, /* ms que tarda en caer una pieza */ lluvia: 420, /* ms en que se reparte la lluvia */ alto: 620, /* desde qué altura cae */ rebote: 22, turno: 260 /* ms entre un ingrediente y el siguiente */ };
  const cv = isla.querySelector('canvas'), c = cv.getContext('2d'), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [CX, CY, RX, RY] = isla.dataset.comida.split(/[ ,]+/).map(Number);
  let piezas = [], hojas = {}, sombras = {}, corre = false, esc = 1;

  const medir = () => { const r = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth; if (!w) return; cv.width = cv.height = Math.round(w * r); esc = cv.width / 1000; dibujar(performance.now()); };
  const punto = (a, b) => [CX + RX * a, CY + RY * b];
  function lluvia(n, k, u0, t0) {
    const p = Piezas.CAT[n], r = Piezas.azar(p.f * 131 + (p.h === 'v' ? 7000 : 0) + u0 * 7919 + 5), out = [], vira = r() * 6.283;
    for (let i = 0; i < p.n; i++) {
      /* espiral de girasol: parejo de verdad, con un pelo de desorden para que se vea hecho a mano */
      const d = Math.sqrt((i + 0.5) / p.n) * 0.9 + (r() - 0.5) * 0.07, a = i * 2.39996 + vira + (r() - 0.5) * 0.25, [x, y] = punto(d * Math.cos(a), d * Math.sin(a));
      out.push({ n, x, y, f: p.f, h: p.h, k: Math.floor(r() * Piezas.COLS), t: p.t * (0.88 + r() * 0.24) * (0.95 + 0.06 * (y - CY) / RY), g: r() * 6.283, giro: (r() - 0.5) * 5, t0: t0 + r() * PERILLAS.lluvia, sale: 0, orden: k });
    }
    return out;
  }
  /* orden de abajo hacia arriba: verde, proteínas, maíz y queso; los extras van encima */
  const CAPA = ['Lechuga', 'Carne molida', 'Pollo desmechado', 'Carne desmechada', 'Maíz', 'Queso extra', 'Papa ripio', 'Chorizo', 'Tocineta', 'Camarones'];
  let turno = 0;
  function poner({ ex, lleva }) {
    const ya = performance.now(), quiero = new Map(), toca = () => { if (quieto) return -1e6; turno = Math.max(turno, ya); const t = turno; turno += PERILLAS.turno; return t; };
    [...lleva].sort((a, b) => CAPA.indexOf(a) - CAPA.indexOf(b)).forEach((n, k) => quiero.set(n + '#L', [n, 9, k]));
    ex.forEach(([n, q]) => { for (let u = 0; u < q; u++) quiero.set(n + '#' + u, [n, u, 0]); });
    const hay = new Set(piezas.filter(p => !p.sale).map(p => p.id));
    piezas.forEach(p => { if (!p.sale && !quiero.has(p.id)) p.sale = ya; });
    quiero.forEach(([n, u, k], id) => { if (hay.has(id) || !Piezas.CAT[n]) return; const o = u === 9 ? k : 100 + serie++; lluvia(n, o, u, toca()).forEach(p => { p.id = id; piezas.push(p); }); });
    piezas.sort((a, b) => a.orden - b.orden || a.y - b.y);
    andar();
  }
  let serie = 0;

  function dibujar(t) {
    c.setTransform(esc, 0, 0, esc, 0, 0); c.clearRect(0, 0, 1000, 1000); let vivo = false;
    piezas = piezas.filter(p => !p.sale || t - p.sale < 320);
    for (const p of piezas) {
      const im = hojas[p.h]; if (!im) continue;
      let q = (t - p.t0) / PERILLAS.caida; if (q < 0) { vivo = true; continue; }
      let dy = 0, g = p.g, a = Math.min(1, q * 4), e = 1;
      if (q < 1) { dy = -PERILLAS.alto * (1 - q * q); g += p.giro * (1 - q); vivo = true; }
      else if (q < 1.45) { dy = -PERILLAS.rebote * Math.sin((q - 1) / 0.45 * Math.PI); vivo = true; }
      if (p.sale) { const s = (t - p.sale) / 320; a = 1 - s; dy -= 130 * s * s; e = 1 + s * 0.15; vivo = true; }
      /* sombra: la silueta de la pieza; se junta con ella a medida que baja */
      const cerca = Math.max(0, 1 + dy / 260);
      if (cerca > 0) { c.save(); c.globalAlpha = 0.5 * cerca * a; c.translate(p.x + 4 - dy * 0.08, p.y + 7); c.scale(e, e * 0.78); c.rotate(g); const m = Piezas.S / 2; c.drawImage(sombras[p.h], p.k * m, p.f * m, m, m, -p.t * 0.54, -p.t * 0.54, p.t * 1.08, p.t * 1.08); c.restore(); }
      c.save(); c.globalAlpha = a; c.translate(p.x, p.y + dy); c.scale(e, e * 0.78); Piezas.pinta(c, im, p.f, p.k, 0, 0, p.t, g); c.restore();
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
