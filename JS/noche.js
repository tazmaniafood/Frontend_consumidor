/* La esquina se prende (WebGL, sin librerías).
   Toma la foto de la portada y le da vida: los bombillos se encienden de izquierda a
   derecha, el picó late al fondo y sube el humo de la comida. Si el equipo no puede, o la persona pidió
   menos movimiento, queda la foto quieta. Solo dibuja mientras la portada está a la vista. */
(() => {
  const PERILLAS = {
    encender: 2.6,  /* segundos que tarda en prenderse la esquina */
    pulso: 1.55,    /* golpes del picó por segundo (1.55 = 93 bpm, champeta suave) */
    golpe: 1,       /* fuerza del golpe: 0 = quieto */
    humo: 1,        /* cuánto humo sale de la comida */
    nitidez: 1.5,   /* densidad máxima de píxeles; menos = más liviano */
  };
  const carpa = document.querySelector('.carpa'), caja = document.querySelector('.portada__foto'), img = document.getElementById('esquina'), cv = document.getElementById('noche');
  if (!caja || !img || !cv) return;
  const pintarCarpa = () => carpa.classList.toggle('solida', scrollY > innerHeight * 0.12);
  addEventListener('scroll', pintarCarpa, { passive: true }); pintarCarpa();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return;
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
  varying vec2 v; uniform sampler2D foto; uniform vec2 esc, des, mano, pico; uniform vec4 plato; uniform float t, on, radio, pulso, golpe, humo, lej;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  void main(){
    vec2 q=(v-.5)*(1.-lej*.08)*.985+.5; q=q*esc+des+mano*.006;
    /* picó: cada golpe empuja las cornetas un pelo hacia afuera */
    float b=pow(1.-fract(t*pulso),5.)*golpe*smoothstep(.75,1.,on);
    vec2 d=q-pico; float c=smoothstep(radio,radio*.25,length(d*vec2(1.,.6)));
    q-=d*b*c*.012;
    vec3 k=texture2D(foto,q).rgb;
    float l=max(k.r,max(k.g,k.b)), calido=smoothstep(.62,.98,l)*smoothstep(.02,.2,k.r-k.b), viol=smoothstep(.45,.95,k.b)*smoothstep(.05,.3,k.b-k.g);
    k*=1.+calido*.22*sin(t*2.+n(q*vec2(24.,11.))*20.);
    k+=k*viol*b*vec3(.55,.35,.7);
    /* humo: sube desde los platos, ancho y suave */
    vec2 m=(q-plato.xy)/plato.zw; float up=-m.y, f=n(vec2(m.x*3.2+n(vec2(m.y*2.,t*.25))*1.4,m.y*2.6+t*.55))*n(vec2(m.x*6.-t*.12,m.y*4.2+t*.9));
    k+=vec3(.95,.86,.8)*smoothstep(.16,.62,f)*smoothstep(1.1,.2,abs(m.x))*smoothstep(-.25,.15,up)*smoothstep(1.7,.25,up)*.3*humo*smoothstep(.6,1.,on);
    /* encendido: la luz avanza y titila en el borde, como cuando prenden la planta */
    float fr=on*1.5-.25-q.x*.8, a=smoothstep(0.,.28,fr); a*=mix(step(.42,h(vec2(floor(t*17.),floor(q.x*7.)))),1.,smoothstep(.1,.5,fr));
    k*=mix(vec3(.13,.15,.24),vec3(1.),a);
    k+=(h(v*900.+fract(t))-.5)*.022;
    gl_FragColor=vec4(k,1.);
  }`;
  const mk = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['esc', 'des', 'mano', 'pico', 't', 'on', 'plato', 'radio', 'pulso', 'golpe', 'humo', 'lej'].forEach(k => { U[k] = gl.getUniformLocation(pr, k); });
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b));

  let puesta = '', t0 = 0, vista = true, corre = false, mx = 0, my = 0, ax = 0, ay = 0;
  function medir() {
    const r = Math.min(devicePixelRatio || 1, PERILLAS.nitidez), w = caja.clientWidth, a = caja.clientHeight;
    cv.width = w * r; cv.height = a * r; gl.viewport(0, 0, cv.width, cv.height);
    /* mismo encuadre que object-fit: cover y object-position */
    const ri = img.naturalWidth / img.naturalHeight, rc = w / a, ex = Math.min(1, rc / ri), ey = Math.min(1, ri / rc);
    const [px, py] = getComputedStyle(img).objectPosition.split(' ').map(x => parseFloat(x) / 100), alta = ri < 1;
    gl.uniform2f(U.esc, ex, ey); gl.uniform2f(U.des, (1 - ex) * px, (1 - ey) * py);
    /* dónde está el picó, y de dónde sube el humo, dentro de cada foto (0 a 1) */
    gl.uniform2f(U.pico, alta ? 0.52 : 0.66, alta ? 0.54 : 0.55); gl.uniform1f(U.radio, alta ? 0.42 : 0.24);
    if (alta) gl.uniform4f(U.plato, 0.5, 0.66, 0.42, 0.22); else gl.uniform4f(U.plato, 0.62, 0.7, 0.24, 0.4);
    gl.uniform1f(U.pulso, PERILLAS.pulso); gl.uniform1f(U.golpe, PERILLAS.golpe); gl.uniform1f(U.humo, PERILLAS.humo);
  }
  function cuadro(ms) {
    if (!vista || document.hidden) { corre = false; return; }
    if (!t0) t0 = ms + (document.documentElement.classList.contains('telon') ? 900 : 0);
    const s = Math.max(0, (ms - t0) / 1000); ax += (mx - ax) * 0.05; ay += (my - ay) * 0.05;
    gl.uniform1f(U.t, s % 600); gl.uniform1f(U.on, Math.min(1, s / PERILLAS.encender)); gl.uniform2f(U.mano, ax, ay); gl.uniform1f(U.lej, Math.min(1, scrollY / innerHeight));
    gl.drawArrays(gl.TRIANGLES, 0, 3); caja.classList.add('viva');
    requestAnimationFrame(cuadro);
  }
  const andar = () => { if (!corre && puesta && vista) { corre = true; requestAnimationFrame(cuadro); } };
  function poner() {
    if (!img.naturalWidth || puesta === img.currentSrc) return;
    try { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); } catch (_) { return; }
    puesta = img.currentSrc; medir(); andar();
  }
  img.addEventListener('load', poner); if (img.complete) poner();
  addEventListener('resize', () => { if (puesta) medir(); });
  addEventListener('visibilitychange', andar);
  if (matchMedia('(pointer: fine)').matches) addEventListener('pointermove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
  cv.addEventListener('webglcontextlost', () => { caja.classList.remove('viva'); vista = false; });
  new IntersectionObserver(([e]) => { vista = e.isIntersecting; andar(); }).observe(caja);
})();
