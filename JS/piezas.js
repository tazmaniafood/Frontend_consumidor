/* Piezas sueltas de los toppings (fotos recortadas).
   Dos hojas con casillas de 150 px y 8 variantes por fila:
     carnes:    IMG/Toppings/piezas-carnes.webp
     vegetales: IMG/Toppings/piezas-vegetales.webp
   Las usan la pizza (JS/pizza.js), el plato isométrico (JS/iso.js) y los íconos de los botones.

   CATÁLOGO: para cada topping, la hoja, la fila y
     n   = cuántas piezas caen en el plato isométrico por cada unidad
     t   = tamaño de la pieza en el plato (1000 = ancho de la foto)
     fino = 1 si la pieza no lleva canto (hebras y granos)
     pn  = cuántas van regadas en la pizza, pt = su tamaño ahí (1000 = ancho de la pizza) */
window.Piezas = (() => {
  const S = 150, COLS = 8, raiz = new URL('..', document.currentScript.src).href;
  const HOJAS = { c: { src: raiz + 'IMG/Toppings/piezas-carnes.webp?v=1', filas: 8 }, v: { src: 'https://d2ol7oe51mr4n9.cloudfront.net/user_3O5JYrC8dETzxDj2P7PF1ITkvZV/7d004d24-2cf9-44ff-bb16-08fd5e85ae15.webp', filas: 12 } };
  const CAT = {
    /* lechuga y papa ripio vienen en las especialidades, no se venden sueltas */
    'Lechuga': { h: 'v', f: 9, n: 62, t: 126 }, 'Papa ripio': { h: 'v', f: 11, n: 15, t: 112 },
    'Queso extra': { fino: 1, h: 'v', f: 10, n: 17, t: 112 },
    'Jamón': { h: 'c', f: 0, n: 11, t: 82 }, 'Tocineta': { h: 'c', f: 1, n: 10, t: 100 }, 'Pepperoni': { h: 'c', f: 2, n: 10, t: 78 },
    'Pollo desmechado': { h: 'c', f: 3, n: 26, t: 104 }, 'Carne desmechada': { h: 'c', f: 4, n: 28, t: 108 }, 'Carne molida': { h: 'c', f: 5, n: 24, t: 70 },
    'Chorizo': { h: 'c', f: 6, n: 14, t: 84 }, 'Camarones': { h: 'c', f: 7, n: 9, t: 92 },
    'Champiñones': { h: 'v', f: 0, n: 11, t: 88, pn: 34, pt: 104 }, 'Piña': { h: 'v', f: 1, n: 11, t: 78, pn: 36, pt: 84 }, 'Maíz': { fino: 1, h: 'v', f: 2, n: 46, t: 34, pn: 190, pt: 32 },
    'Cebolla': { h: 'v', f: 3, n: 15, t: 84, pn: 48, pt: 94 }, 'Pimentón': { h: 'v', f: 4, n: 14, t: 82, pn: 46, pt: 92 }, 'Tomate': { h: 'v', f: 5, n: 10, t: 84, pn: 26, pt: 112 },
    'Jalapeño': { h: 'v', f: 6, n: 11, t: 62, pn: 38, pt: 68 }, 'Durazno': { h: 'v', f: 7, n: 9, t: 92, pn: 27, pt: 112 }, 'Cereza': { h: 'v', f: 8, n: 9, t: 56, pn: 26, pt: 62 },
  };
  const hoja = {};
  /* el queso rallado sale grisoso y con un halo en la foto: se limpia el halo y se aclara a crema */
  function aclara(im) {
    const b = document.createElement('canvas'), c = b.getContext('2d'), y = CAT['Queso extra'].f * S; b.width = im.width; b.height = im.height; c.drawImage(im, 0, 0);
    try {
      const D = c.getImageData(0, y, b.width, S), d = D.data;
      for (let i = 0; i < d.length; i += 4) { const l = (d[i] + d[i + 1] + d[i + 2]) / 765, v = Math.min(1, 0.5 + l * 0.62); d[i + 3] *= Math.max(0, Math.min(1, (l - 0.42) / 0.2)) * Math.max(0, Math.min(1, (d[i + 3] - 110) / 90)); d[i] = 255 * v; d[i + 1] = 247 * v; d[i + 2] = 222 * v; }
      c.putImageData(D, 0, y);
    } catch (e) { /* sin permiso para leer la foto, queda como viene */ }
    return b;
  }
  const cargar = h => hoja[h] ||= new Promise(r => { const i = new Image(); if (h === 'v') i.crossOrigin = 'anonymous'; i.onload = () => r(h === 'v' ? aclara(i) : i); i.onerror = () => r(null); i.src = HOJAS[h].src; });
  /* azar con semilla: el mismo topping cae siempre igual */
  const azar = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pinta = (c, im, f, k, x, y, t, g) => { c.save(); c.translate(x, y); c.rotate(g); c.drawImage(im, k * S, f * S, S, S, -t / 2, -t / 2, t, t); c.restore(); };

  /* La sombra de una hoja: la misma silueta, oscura y difuminada, una casilla a la vez */
  function sombra(im) {
    const b = document.createElement('canvas'), c = b.getContext('2d'), m = S / 2; b.width = im.width / 2; b.height = im.height / 2;
    if ('filter' in c) c.filter = 'blur(3px)';
    for (let y = 0; y < b.height; y += m) for (let x = 0; x < b.width; x += m) { c.save(); c.beginPath(); c.rect(x, y, m, m); c.clip(); c.drawImage(im, x * 2, y * 2, S, S, x + 4, y + 4, m - 8, m - 8); c.restore(); }
    c.filter = 'none'; c.globalCompositeOperation = 'source-in'; c.fillStyle = '#1c0c04'; c.fillRect(0, 0, b.width, b.height); return b;
  }

  /* El canto de una hoja: las mismas piezas, oscurecidas, para dibujarlas debajo y dar grosor */
  function canto(im) {
    const b = document.createElement('canvas'), c = b.getContext('2d'); b.width = im.width; b.height = im.height;
    c.drawImage(im, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgb(58 22 8 / 0.5)'; c.fillRect(0, 0, b.width, b.height); return b;
  }

  /* Capa para la pizza: el topping regado en un círculo, sin amontonarse */
  const hechas = {};
  function capa(n) {
    const p = CAT[n], L = 900, cv = document.createElement('canvas'); cv.width = cv.height = L;
    cargar(p.h).then(im => {
      if (!im) return;
      if (!hechas[n]) {
        const b = document.createElement('canvas'), c = b.getContext('2d'), r = azar(p.f * 977 + 31), pts = []; b.width = b.height = L;
        const R = L * 0.435 - p.pt * 0.2; let d = Math.sqrt(Math.PI * R * R / p.pn) * 0.94, falla = 0;
        while (pts.length < p.pn && falla < 9000) {
          const a = r() * 6.283, q = R * Math.sqrt(r()), x = L / 2 + q * Math.cos(a), y = L / 2 + q * Math.sin(a);
          if (pts.every(o => Math.hypot(o[0] - x, o[1] - y) > d)) pts.push([x, y]); else if (++falla % 400 === 0) d *= 0.93;
        }
        pts.forEach(([x, y], i) => pinta(c, im, p.f, i % COLS, x, y, p.pt * L / 1000 * (0.86 + r() * 0.26), r() * 6.283));
        hechas[n] = b;
      }
      cv.getContext('2d').drawImage(hechas[n], 0, 0);
    });
    return cv;
  }
  /* Ícono: una pieza sola, por CSS */
  function icono(n, k = 0) {
    const p = CAT[n], i = document.createElement('i'); i.className = 'pieza';
    i.style.cssText = `background-image:url("${HOJAS[p.h].src}");background-size:${COLS * 100}% ${HOJAS[p.h].filas * 100}%;background-position:${k / (COLS - 1) * 100}% ${p.f / (HOJAS[p.h].filas - 1) * 100}%`;
    return i;
  }
  /* los botones de vegetales cambian su dibujo por la foto de la pieza */
  document.querySelectorAll('.op[data-g="ex"][data-cat="veg"]').forEach(o => { const n = o.querySelector('b').textContent; if (CAT[n]) o.querySelector('em').replaceChildren(icono(n, 1)); });
  document.querySelectorAll('.cat').forEach(c => c.querySelector('.cat-em')?.replaceChildren(icono(c.dataset.cat === 'pro' ? 'Chorizo' : 'Tomate', 1)));
  return { CAT, COLS, S, cargar, azar, pinta, sombra, canto, capa, icono };
})();
