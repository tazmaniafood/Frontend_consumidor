/* Plato isométrico (salchicosteña y mazorcada).
   La foto es el plato servido de la casa, recortado, en porcelana negra y sin salsa.
   Encima, un canvas donde los ingredientes caen en la cima y ruedan por la montaña hasta su
   puesto: lo que una especialidad trae de más (data-lleva) y los extras que la gente escoge. Las salsas se sirven aparte, así que no se dibujan. JS/plato.js le dice qué hay con
   Iso.poner({ ex, lleva }).

   Volumen (para que no parezcan calcomanías): cada pieza se inclina según la ladera donde cae, tiene
   canto, proyecta sombra, toma la luz y las sombras de la foto que tiene debajo, y al final algunas
   hebras de la propia foto (lechuga, papita) le pasan por encima, así queda metida en la comida.

   Reparto: cada pieza prueba varios puestos y se queda con el más lejano de todas las que ya hay,
   así ningún topping tapa a otro ni queda una zona vacía.

   .isla[data-comida] = la silueta de la comida en la foto (0 a 1000): puntos "x,y x,y ...". */
window.Iso = (() => {
  const isla = document.querySelector('.isla'); if (!isla) return null;
  const PERILLAS = { caida: 520, /* ms que tarda en caer una pieza */ lluvia: 420, /* ms en que se reparte la lluvia */ alto: 620, /* desde qué altura cae */ rueda: 0.6, /* qué tanto cae hacia la cima antes de rodar (0 a 1) */ pieza: 1.14, /* tamaño general de las piezas */ intentos: 140, /* puestos que prueba cada pieza: más = más parejo */ cantidad: 1.65, /* cuántas piezas por ingrediente */ canto: 0.075, /* grosor de la pieza */ tapa: 0.5, /* cuánta comida pasa por encima de las piezas (0 a 1) */ luz: 0.85, /* cuánto copian la luz de la foto (0 a 1) */ turno: 260 /* ms entre un ingrediente y el siguiente */ };
  const cv = isla.querySelector('canvas'), c = cv.getContext('2d'), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COMIDA = isla.dataset.comida.trim().split(/\s+/).map(p => p.split(',').map(Number)), xs = COMIDA.map(p => p[0]), ys = COMIDA.map(p => p[1]);
  const X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys), CIMA = [(X0 + X1) / 2, Y0 + (Y1 - Y0) * 0.3];
  const AREA = Math.abs(COMIDA.reduce((s, [a, b], i) => { const [e, f] = COMIDA[(i + 1) % COMIDA.length]; return s + a * f - e * b; }, 0)) / 2;
  const dentro = (x, y) => { let d = false; for (let i = 0, j = COMIDA.length - 1; i < COMIDA.length; j = i++) { const [a, b] = COMIDA[i], [e, f] = COMIDA[j]; if (b > y !== f > y && x < (e - a) * (y - b) / (f - b) + a) d = !d; } return d; };
  let piezas = [], hojas = {}, sombras = {}, cantos = {}, corre = false, esc = 1;

  const medir = () => { const r = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth; if (!w) return; cv.width = cv.height = Math.round(w * r); esc = cv.width / 1000; sucio = true; dibujar(performance.now()); };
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
      const [x, y] = mejor, nx = (x - CIMA[0]) / (X1 - X0) * 2, ny = (y - (Y0 + Y1) / 2) / (Y1 - Y0) * 2;
      /* plano de la ladera visto desde la cámara: a los lados se ladea, atrás se aplasta y al frente se abre */
      const pl = [1 - 0.18 * Math.abs(nx), nx * 0.42 + (r() - 0.5) * 0.42, (r() - 0.5) * 0.3, Math.max(0.42, 0.74 + 0.2 * ny + (r() - 0.5) * 0.24)];
      out.push({ n, x, y, pl, z: y, f: p.f, h: p.h, k: Math.floor(r() * Piezas.COLS), t: p.t * PERILLAS.pieza * (0.9 + r() * 0.2) * (0.9 + 0.2 * (y - Y0) / (Y1 - Y0)), g: r() * 6.283, giro: (r() - 0.5) * 6, t0: t0 + r() * PERILLAS.lluvia, sale: 0, orden: k });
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
    piezas.forEach(p => { if (!p.sale && !quiero.has(p.id)) p.sale = ya; }); sucio = true;
    quiero.forEach(([n, u, k], id) => { if (hay.has(id) || !Piezas.CAT[n]) return; const o = u === 9 ? k : 100 + serie++; lluvia(n, o, u, toca()).forEach(p => { p.id = id; piezas.push(p); }); });
    piezas.sort((a, b) => a.orden - b.orden || a.z - b.z);
    andar();
  }
  let serie = 0;

  /* una pieza con su sombra, su canto y su cara. voltea = 1 quieta; menos mientras da vueltas en el aire */
  function pon(k, p, dx, dy, a, e, g, voltea, suelo) {
    const im = hojas[p.h], [m0, m1, m2, m3] = p.pl, m = Piezas.S / 2, T = p.t * e;
    if (suelo != null) { k.save(); k.globalAlpha = (Piezas.CAT[p.n].fino ? 0.4 : 0.62) * a * suelo[1]; k.translate(p.x + dx + 5, p.y + suelo[0] + T * 0.1 + 5); k.transform(m0, m1, m2, m3, 0, 0); k.rotate(g); k.drawImage(sombras[p.h], p.k * m, p.f * m, m, m, -T * 0.55, -T * 0.55, T * 1.1, T * 1.1); k.restore(); }
    const cara = (hoja, y) => { k.save(); k.translate(p.x + dx, p.y + dy + y); k.transform(m0, m1 * voltea, m2, m3 * voltea, 0, 0); Piezas.pinta(k, hoja, p.f, p.k, 0, 0, T, g); k.restore(); };
    k.globalAlpha = a; const H = Piezas.CAT[p.n].fino ? 0 : T * PERILLAS.canto; for (let i = H ? 4 : 0; i > 0; i--) cara(cantos[p.h], H * i / 4 - H * 0.5); cara(im, -H * 0.5); k.globalAlpha = 1;
  }

  /* De la foto del plato salen dos capas: su luz (para sombrear las piezas) y sus hebras (para taparlas a ratos) */
  const foto = isla.querySelector('img'); let luz = null, hebras = null, mirada = '';
  const lienzo = (w, h = w) => { const b = document.createElement('canvas'); b.width = w; b.height = h; return b; };
  function mira() {
    if (!foto.complete || !foto.naturalWidth || mirada === foto.src) return; mirada = foto.src;
    try {
      const W = 700, A = lienzo(W), a = A.getContext('2d', { willReadFrequently: true }); a.drawImage(foto, 0, 0, W, W);
      const borra = n => { const q = lienzo(n); q.getContext('2d').drawImage(A, 0, 0, n, n); const g = lienzo(W), c2 = g.getContext('2d', { willReadFrequently: true }); c2.imageSmoothingQuality = 'high'; c2.drawImage(q, 0, 0, W, W); return c2.getImageData(0, 0, W, W).data; };
      const D = a.getImageData(0, 0, W, W), d = D.data, cerca = borra(88), lejos = borra(9), r = Piezas.azar(41), R = lienzo(26), rc = R.getContext('2d'), RD = rc.createImageData(26, 26);
      for (let i = 0; i < RD.data.length; i += 4) { RD.data[i] = r() * 255; RD.data[i + 3] = 255; } rc.putImageData(RD, 0, 0);
      const G = lienzo(W), gc = G.getContext('2d', { willReadFrequently: true }); gc.imageSmoothingQuality = 'high'; gc.drawImage(R, 0, 0, W, W); const ru = gc.getImageData(0, 0, W, W).data;
      const L = a.createImageData(W, W), l = (x, i) => x[i] * 0.3 + x[i + 1] * 0.59 + x[i + 2] * 0.11, tope = 1 - PERILLAS.tapa * 0.72;
      for (let i = 0; i < d.length; i += 4) {
        const yo = l(d, i), c1 = l(cerca, i), c0 = l(lejos, i) + 1, f = Math.max(0.42, Math.min(1.06, 0.98 + (c1 / c0 - 1) * 0.9)), v = 255 * Math.min(1, 1 - PERILLAS.luz * (1 - f));
        L.data[i] = v; L.data[i + 1] = v * 0.985; L.data[i + 2] = v * 0.955; L.data[i + 3] = 255;
        const z = ru[i] / 255, he = (yo - c1 - 3) / 11, manto = (z - tope) / 0.1;
        d[i + 3] = d[i + 3] * Math.max(0, Math.min(1, Math.min(he, manto * 1.6)));
      }
      luz = lienzo(W); luz.getContext('2d').putImageData(L, 0, 0); hebras = lienzo(W); hebras.getContext('2d').putImageData(D, 0, 0); sucio = true;
    } catch (e) { luz = hebras = null; } /* si la foto no deja leerse, las piezas igual caen */
  }
  foto.addEventListener('load', mira);

  /* capa de las piezas ya acomodadas: se rehace solo cuando cambia algo */
  let sucio = true, capaQ = null, firma = '';
  function asentadas(lista) {
    const f = lista.length + ':' + (lista.length ? lista[0].id + lista[lista.length - 1].id : '') + cv.width; if (!sucio && f === firma) return capaQ; sucio = false; firma = f;
    capaQ = capaQ && capaQ.width === cv.width ? capaQ : lienzo(cv.width); const k = capaQ.getContext('2d'); k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, cv.width, cv.width); k.setTransform(esc, 0, 0, esc, 0, 0);
    for (const p of lista) pon(k, p, 0, 0, 1, 1, p.g, 1, [0, 1]);
    if (luz) { const forma = lienzo(cv.width); forma.getContext('2d').drawImage(capaQ, 0, 0); k.globalCompositeOperation = 'multiply'; k.drawImage(luz, 0, 0, 1000, 1000); k.globalCompositeOperation = 'destination-in'; k.setTransform(1, 0, 0, 1, 0, 0); k.drawImage(forma, 0, 0); k.globalCompositeOperation = 'source-over'; k.setTransform(esc, 0, 0, esc, 0, 0); }
    if (hebras) k.drawImage(hebras, 0, 0, 1000, 1000);
    return capaQ;
  }

  function dibujar(t) {
    let vivo = false; piezas = piezas.filter(p => !p.sale || t - p.sale < 320); mira();
    const quietas = [], moviendo = [];
    for (const p of piezas) if (hojas[p.h]) (p.sale || (t - p.t0) / PERILLAS.caida < 1.9 ? moviendo : quietas).push(p);
    const q0 = asentadas(quietas); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); if (quietas.length) c.drawImage(q0, 0, 0); c.setTransform(esc, 0, 0, esc, 0, 0);
    for (const p of moviendo) {
      vivo = true; const q = (t - p.t0) / PERILLAS.caida; if (q < 0) continue;
      let dx = 0, dy = 0, g = p.g, a = Math.min(1, q * 4), e = 1, vol = 1, sue = [0, 1]; const cimaX = (CIMA[0] - p.x) * PERILLAS.rueda, cimaY = (CIMA[1] - p.y) * PERILLAS.rueda;
      /* primero cae sobre la cima dando vueltas y después rueda ladera abajo hasta su puesto */
      if (q < 1) { const alto = PERILLAS.alto * (1 - q * q); dx = cimaX; dy = cimaY - alto; g += p.giro; vol = Math.cos((1 - q) * p.giro * 2.2); e = 1 + 0.18 * (1 - q); sue = [cimaY, Math.max(0, 1 - alto / 260)]; }
      else if (q < 1.9) { const s = (1 - (q - 1) / 0.9) ** 3; dx = cimaX * s; dy = cimaY * s - Math.abs(Math.sin(s * 6)) * 14 * s; g += p.giro * s; vol = 1 - 0.35 * Math.abs(Math.sin(s * 5)) * s; sue = [cimaY * s, 1]; }
      if (p.sale) { const s = (t - p.sale) / 320; a = 1 - s; dy -= 130 * s * s; e = 1 + s * 0.15; sue = null; }
      pon(c, p, dx, dy, a, e, g, vol, sue);
    }
    return vivo;
  }
  function andar() { if (corre) return; corre = true; const paso = t => { if (dibujar(t)) requestAnimationFrame(paso); else corre = false; }; requestAnimationFrame(paso); }

  Promise.all(['c', 'v'].map(h => Piezas.cargar(h).then(im => { hojas[h] = im; if (im) { sombras[h] = Piezas.sombra(im); cantos[h] = Piezas.canto(im); } sucio = true; andar(); })));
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
