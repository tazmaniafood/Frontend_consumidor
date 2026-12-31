/* Constructor de salchicosteña y mazorcada: especialidad + toppings extra + salsa extra.
   Todo vive en el HTML como data-*: precio (data-p), nombre en el carrito (data-name), foto del
   plato (data-img) y, si la especialidad trae algo de más que la foto no muestra, data-lleva
   ("Camarones,Tocineta"): esas piezas caen solas. El dibujo lo hace JS/iso.js. */
(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],fmt=n=>'$'+n.toFixed(2);
const G={base:[],ex:[],sa:[]};
$$('.op[data-g]').forEach(el=>{const d=el.dataset;G[d.g].push({el,n:el.querySelector('b').textContent,full:d.name||el.querySelector('b').textContent,p:+d.p||0,img:d.img||'',lleva:(d.lleva||'').split(',').filter(Boolean)})});
const fresh=()=>({base:0,ex:[],sa:[],q:1});
let s=fresh(),shown='';
const price=()=>G.base[s.base].p+s.ex.reduce((t,i)=>t+G.ex[i].p,0)+s.sa.reduce((t,i)=>t+G.sa[i].p,0);
const mark=(o,v)=>{o.el.classList.toggle('on',v);o.el.setAttribute('aria-pressed',v)};
G.base.forEach(o=>{if(!o.img)return;const im=new Image();im.crossOrigin='anonymous';im.src=o.img;im.alt='';const l=o.lleva.includes('Camarones')&&window.Piezas?[Piezas.icono('Camarones',1)]:[];o.el.querySelector('em').replaceChildren(im,...l)});
const cuenta=(a,L)=>Uds.uniq(a).map(i=>[L[i].n,Uds.cnt(a,i)]);
function paint(){
  const b=G.base[s.base],img=$('#pzImg');
  G.base.forEach((o,i)=>mark(o,s.base===i));
  G.ex.forEach((o,i)=>{const c=Uds.cnt(s.ex,i);mark(o,c>0);Uds.paint(o.el,c)});
  G.sa.forEach((o,i)=>{const c=Uds.cnt(s.sa,i);mark(o,c>0);Uds.paint(o.el,c)});
  if(shown!==b.img){shown=b.img;Llegada($('#pz'),img,b.img,b.full)}
  window.Iso?.poner({ex:cuenta(s.ex,G.ex),lleva:b.lleva});
  window.Chorro?.poner(cuenta(s.sa,G.sa));
  const t=price();
  $('#tot').textContent=fmt(t);
  $('#pvSub').textContent=[b.full,s.ex.length?'Extra: '+Uds.names(s.ex,G.ex).join(', '):'',s.sa.length?'Salsas: '+Uds.names(s.sa,G.sa).join(', '):''].filter(Boolean).join(' · ');
  $('#q').textContent=s.q;
  $('#addBtn').textContent='Agregar · '+fmt(t*s.q);
}
document.addEventListener('click',e=>{
  const st=e.target.closest('[data-step]');
  if(st){const op=st.closest('.op');Uds.step(s[op.dataset.g],+op.dataset.i,+st.dataset.step);return paint()}
  const op=e.target.closest('.op');
  if(op){const g=op.dataset.g,i=+op.dataset.i;if(g==='ex'||g==='sa')Uds.toggle(s[g],i);else s.base=i;return paint()}
  const q=e.target.closest('[data-q]');
  if(q){s.q=Math.max(1,Math.min(20,s.q+ +q.dataset.q));return paint()}
  if(e.target.id==='addBtn'){
    const b=G.base[s.base],lines=[];
    if(s.ex.length)lines.push('Extra: '+Uds.names(s.ex,G.ex).join(', '));
    if(s.sa.length)lines.push('Salsas: '+Uds.names(s.sa,G.sa).join(', '));
    Cart.add({name:b.full,lines:lines.length?lines:['Sin extras'],unit:price(),q:s.q});
    s=fresh();paint();window.Iso?.listo();
  }
});
/* Llegar con ?esp=Nombre (desde la portada) deja esa especialidad elegida */
{const n=new URLSearchParams(location.search).get('esp'),i=G.base.findIndex(o=>o.n===n);if(i>=0)s.base=i}
paint();
})();
