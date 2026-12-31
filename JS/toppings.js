/* Compartido por pizza, salchipapas y mazorcada.
   1) Toppings por categoría: primero se elige Proteínas o Vegetales, luego los toppings,
      y "‹ Volver" regresa a las categorías. Cada categoría muestra cuántos van elegidos.
   2) Botón "Ingredientes" de cada especialidad. */
(()=>{
const $$=(s,r=document)=>[...r.querySelectorAll(s)];

/* ---------- 1) Categorías de toppings ---------- */
/* .tp = toppings, .sl = salsas: cada bloque abre y cierra por su cuenta */
$$('.tp, .sl').forEach(tp=>{
  const cats=tp.querySelector('.cats'),panels=$$('.catpanel',tp),single=panels.length===1;
  const show=c=>{
    cats.hidden=!!c||single;
    panels.forEach(p=>{const on=single||p.dataset.cat===c;p.hidden=!on;if(on&&c&&!single)p.querySelector('.back').focus({preventScroll:true})});
    if(!c&&!single)cats.querySelector(`[data-cat="${tp.dataset.last||''}"]`)?.focus({preventScroll:true});
  };
  if(single){panels[0].querySelector('.back').hidden=true;const sm=tp.closest('.step')?.querySelector('h3 small');if(sm)sm.textContent='Se agregan a tu pedido'}
  tp.addEventListener('click',e=>{
    const c=e.target.closest('.cat');if(c){tp.dataset.last=c.dataset.cat;return show(c.dataset.cat)}
    if(e.target.closest('.back'))show(null);
  });
  const count=()=>$$('.cat',tp).forEach(c=>{
    const on=$$(`.catpanel[data-cat="${c.dataset.cat}"] .op.on b`,tp).map(b=>b.textContent);
    c.querySelector('.cnt').textContent=on.length?on.length:'';
    c.classList.toggle('has',on.length>0);
    const sel=c.querySelector('.sel');sel.dataset.def??=sel.textContent;
    sel.textContent=on.length?on.join(', '):sel.dataset.def;
  });
  /* corre después del script de la página, cuando ya se marcaron las opciones */
  document.addEventListener('click',e=>{setTimeout(count);if(e.target.id==='addBtn')setTimeout(()=>show(null))});
  show(null);count();
});

/* ---------- 2) "Ingredientes": despliega lo que lleva la especialidad sin escogerla ---------- */
const abrirVer=v=>{const o=v.getAttribute('aria-expanded')!=='true',op=v.closest('.op');v.setAttribute('aria-expanded',o);op.querySelector('.lleva').hidden=!o;op.classList.toggle('abierta',o);v.textContent=o?'Ocultar':'Ingredientes'};
['click','keydown'].forEach(ev=>document.addEventListener(ev,e=>{const v=e.target.closest?.('.ver');if(!v||(ev==='keydown'&&e.key!=='Enter'&&e.key!==' '))return;e.preventDefault();e.stopPropagation();abrirVer(v)},true));
document.addEventListener('keyup',e=>{if(e.key===' '&&e.target.closest?.('.ver'))e.preventDefault()},true);

/* ---------- 3) Cualquier cambio de topping o salsa sube la página hasta el plato ----------
   Se espera un instante por si la persona sigue tocando; la caída y el chorro arrancan cuando
   el plato ya se ve (Plato.espera en JS/chorro.js). Tamaño y borde no suben. */
const pv=document.querySelector('.pv');let reloj=0;
const subir=()=>{
  /* pizza por partes: si aún falta elegir el sabor de alguna parte, se queda en la lista */
  if(!pv||Plato.seVe()||document.querySelector('#split .sec.vacia'))return;
  document.getElementById('stage').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});
};
document.addEventListener('click',e=>{
  if(!e.target.closest('.op, #backEsp')||e.target.closest('[data-g="size"],[data-g="edge"]'))return;
  clearTimeout(reloj);reloj=setTimeout(subir,Plato.GRACIA);
});
})();
