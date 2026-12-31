/* Compartido por pizza, salchipapas y mazorcada.
   1) Toppings por categoría: primero se elige Proteínas o Vegetales, luego los toppings,
      y "‹ Volver" regresa a las categorías. Cada categoría muestra cuántos van elegidos.
   2) Ventanita "Ingredientes" de cada especialidad. */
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

/* ---------- 2) "Ingredientes": una ventanita junto al botón, sin escoger la especialidad ----------
   La lista vive en el HTML (.lleva i, con su emoji en data-e). La ventanita es una sola, flota sobre
   la página sin oscurecerla ni mover la tarjeta, y se cierra al tocar afuera, con Esc o al bajar. */
const vent=document.createElement('div');vent.className='ings';vent.hidden=true;vent.setAttribute('role','dialog');document.body.append(vent);
let deQuien=null;
const cerrar=()=>{if(!deQuien)return;deQuien.setAttribute('aria-expanded','false');deQuien=null;vent.hidden=true};
const abrirVer=v=>{
  if(deQuien===v)return cerrar();
  cerrar();deQuien=v;v.setAttribute('aria-expanded','true');
  const op=v.closest('.op'),t=document.createElement('b'),ul=document.createElement('ul');
  t.textContent=op.querySelector('.tx b').textContent;ul.setAttribute('role','list');
  $$('.lleva i',op).forEach(i=>{const li=document.createElement('li'),e=document.createElement('span'),d=i.dataset.e||'';e.setAttribute('aria-hidden','true');
    if(d.startsWith('img:')){const im=new Image();im.src=d.slice(4);im.alt='';e.append(im)}else e.textContent=d;li.append(e,i.textContent);ul.append(li)});
  vent.replaceChildren(t,ul);vent.setAttribute('aria-label',t.textContent);vent.classList.toggle('ancha',ul.children.length>5);vent.hidden=false;
  const q=v.getBoundingClientRect();sitio={x0:q.left,y0:q.top};ubicar();
};
let sitio={x0:0,y0:0};
function ubicar(){
  const v=deQuien;
  /* debajo del botón; si no cabe, encima. El piquito siempre apunta al botón */
  const r=v.getBoundingClientRect(),w=vent.offsetWidth,h=vent.offsetHeight,barra=document.querySelector('.add')?.getBoundingClientRect(),piso=barra&&barra.top<innerHeight&&barra.left<r.right?barra.top:innerHeight;
  const x=Math.max(10,Math.min(r.left+r.width/2-w/2,innerWidth-w-10)),arriba=r.bottom+10+h>piso-6&&r.top-h-10>(document.querySelector('.carpa')?.offsetHeight||0);
  vent.style.left=x+'px';vent.style.top=(arriba?r.top-h-10:r.bottom+10)+'px';vent.classList.toggle('arriba',arriba);vent.style.setProperty('--pico',Math.max(18,Math.min(r.left+r.width/2-x,w-18))+'px');
}
['click','keydown'].forEach(ev=>document.addEventListener(ev,e=>{
  if(ev==='keydown'&&e.key==='Escape')return cerrar();
  const v=e.target.closest?.('.ver');
  if(!v){if(ev==='click'&&!e.target.closest?.('.ings'))cerrar();return}
  if(ev==='keydown'&&e.key!=='Enter'&&e.key!==' ')return;
  e.preventDefault();e.stopPropagation();abrirVer(v)},true));
/* al bajar: si el botón apenas se corrió, la ventanita lo sigue; si se fue, se cierra */
document.addEventListener('scroll',()=>{if(!deQuien)return;const r=deQuien.getBoundingClientRect();Math.hypot(r.left-sitio.x0,r.top-sitio.y0)>60?cerrar():ubicar()},{capture:true,passive:true});addEventListener('resize',cerrar);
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
