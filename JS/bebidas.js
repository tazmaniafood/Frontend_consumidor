/* Bebidas: cada tarjeta tiene 3 tamaños (Personal/lata, 1.5 L y 2 L) como botones .tam
   con su precio (data-p) y el nombre para el carrito (data-l).
   Los tres tamaños están siempre en el marco: el escogido pasa al frente y los otros dos
   esperan atrás. data-pos: 0 = al frente, -1 = atrás a la izquierda, 1 = atrás a la derecha. */
(()=>{
const fmt=n=>'$'+n.toFixed(2);
document.querySelectorAll('.bb').forEach(c=>{
  const name=c.dataset.n,ronda=c.querySelector('.ronda'),fotos=[...ronda.children],qn=c.querySelector('.qn'),add=c.querySelector('.add'),pr=c.querySelector('.pr');
  const T=[...c.querySelectorAll('.tam')].map(el=>({el,p:+el.dataset.p,l:el.dataset.l}));
  let q=1,t=0;
  const show=()=>{
    c.dataset.tam=t;ronda.setAttribute('aria-label',name+' '+T[t].l);
    fotos.forEach((f,i)=>{f.dataset.pos=(i-t+4)%3-1});
  };
  const paint=()=>{
    T.forEach((o,i)=>{o.el.classList.toggle('on',i===t);o.el.setAttribute('aria-pressed',i===t)});
    pr.textContent=fmt(T[t].p);qn.textContent=q;add.textContent='Agregar · '+fmt(T[t].p*q);show();
  };
  c.addEventListener('click',e=>{
    const ir=e.target.closest('[data-ir]');
    if(ir){t=+ir.dataset.ir;return paint()}
    const tb=e.target.closest('.tam');
    if(tb){t=T.findIndex(o=>o.el===tb);return paint()}
    const b=e.target.closest('[data-q]');
    if(b){q=Math.max(1,Math.min(20,q+ +b.dataset.q));return paint()}
    if(e.target===add){Cart.add({name:name+' '+T[t].l,lines:['Bebida'],unit:T[t].p,q});q=1;paint()}
  });
  paint();
});
})();
