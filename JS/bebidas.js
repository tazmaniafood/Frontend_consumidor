/* Bebidas: cada tarjeta tiene 3 tamaños (Personal/lata, 1.5 L y 2 L) como botones .tam
   con su precio (data-p) y el nombre para el carrito (data-l).
   La foto sale de la casilla que toca en la imagen de bebidas (.beb, --bx). */
(()=>{
const fmt=n=>'$'+n.toFixed(2);
document.querySelectorAll('.bb').forEach(c=>{
  const name=c.dataset.n,img=c.querySelector('.marco .beb'),qn=c.querySelector('.qn'),add=c.querySelector('.add'),pr=c.querySelector('.pr');
  const T=[...c.querySelectorAll('.tam')].map(el=>({el,p:+el.dataset.p,l:el.dataset.l}));
  let q=1,t=0;
  const show=()=>{
    c.dataset.tam=t;img.setAttribute('aria-label',name+' '+T[t].l);
    if(img.dataset.t===String(t))return;
    img.dataset.t=t;img.style.setProperty('--bx',t);img.classList.remove('pop');void img.offsetWidth;img.classList.add('pop');
  };
  const paint=()=>{
    T.forEach((o,i)=>{o.el.classList.toggle('on',i===t);o.el.setAttribute('aria-pressed',i===t)});
    pr.textContent=fmt(T[t].p);qn.textContent=q;add.textContent='Agregar · '+fmt(T[t].p*q);show();
  };
  c.addEventListener('click',e=>{
    const tb=e.target.closest('.tam');
    if(tb){t=T.findIndex(o=>o.el===tb);return paint()}
    const b=e.target.closest('[data-q]');
    if(b){q=Math.max(1,Math.min(20,q+ +b.dataset.q));return paint()}
    if(e.target===add){Cart.add({name:name+' '+T[t].l,lines:['Bebida'],unit:T[t].p,q});q=1;paint()}
  });
  paint();
});
})();
