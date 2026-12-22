import*as C from'./core.js';
import*as DB from'./store.js';
import{show3d}from'./view3d.js';
const KEY='homelab-v1',$=s=>document.querySelector(s);
const h=v=>String(v??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
let S,tab=0,sel=null,locked=false;
try{S=await DB.load();if(!S){const raw=localStorage.getItem(KEY);S=raw?JSON.parse(raw):null}}catch{locked=true}
if(!S){const p=C.sample();S={active:p.id,projects:[p],catalog:C.CATS.map(c=>C.device({name:c+' genérico',cat:c,mount:c==='Servidor rack'?'rack':'bandeja'}))}}
const P=()=>S.projects.find(p=>p.id===S.active);
const save=()=>{if(!locked)DB.write(S).catch(()=>alert('No se pudo guardar. Exporta una copia.'))};
const f=(k,l,o)=>({k,l,o});
const devs=()=>P().devices.map(d=>[d.id,d.name]);
const DEV=[f('name','Nombre'),f('cat','Categoría',C.CATS),f('state','Estado',['actual','previsto']),f('verif','Fiabilidad de los datos',['pendiente','verificado','aproximado','manual']),f('maker','Fabricante'),f('model','Modelo'),f('mount','Montaje',['rack','bandeja','soporte','accesorio']),f('u','Altura ocupada (U)','n'),f('w','Ancho (mm)','n'),f('h','Alto (mm)','n'),f('d','Fondo (mm)','n'),f('kg','Peso (kg)','n'),f('watts','Consumo (W)','n'),f('capW','Capacidad PDU/SAI (W)','n'),f('wh','Batería SAI (Wh)','n'),f('price','Precio (€)','n'),f('ports','Puertos'),f('speeds','Velocidades de red'),f('ifaces','Interfaces'),f('host','Hostname'),f('ip','IP'),f('os','Sistema'),f('services','Servicios','a'),f('specs','Especificaciones','a'),f('issues','Problemas conocidos','a'),f('notes','Notas','a')];
const FORMS={devices:DEV,catalog:DEV,
 racks:[f('name','Nombre'),f('width','Anchura (pulgadas)',['10','19','personalizada']),f('units','Altura (U)','n'),f('uMm','Alto de cada U (mm)','n'),f('depth','Fondo (mm)','n'),f('innerW','Ancho interior (mm)','n'),f('outerW','Ancho exterior (mm)','n'),f('posts','Distancia entre montantes (mm)','n'),f('type','Estructura',['abierta','cerrada','mural','sobremesa','personalizada']),f('color','Color','c'),f('material','Material'),f('rails','Raíles y montantes'),f('panels','Puertas y paneles'),f('acc','Bandejas y accesorios','a'),f('maxKg','Carga máxima (kg)','n')],
 links:[f('a','Origen',devs),f('ap','Puerto origen'),f('b','Destino',devs),f('bp','Puerto destino'),f('cable','Cable',['Cat5e','Cat6','Cat6a','Fibra','DAC','Otro']),f('speed','Velocidad'),f('mode','Modo',['acceso','trunk']),f('vlan','VLAN'),f('status','Estado',['pendiente','conectado']),f('notes','Etiquetas y notas','a')],
 vlans:[f('vid','ID','n'),f('name','Nombre'),f('notes','Notas','a')],
 subnets:[f('name','Nombre'),f('cidr','Subred (CIDR)'),f('gw','Gateway'),f('notes','Notas','a')],
 temps:[f('date','Fecha'),f('place','Lugar'),f('c','Temperatura (°C)','n'),f('notes','Ventilación','a')],
 meta:[f('name','Nombre del proyecto'),f('tariff','Tarifa (€/kWh)','n'),f('notes','Resumen','a'),f('current','Proyectos actuales','a'),f('plans','Ampliaciones previstas','a'),f('issues','Problemas generales','a')]};
function edit(col,item){
 const list=col==='catalog'?S.catalog:col==='meta'?null:P()[col],d=$('#dlg');
 const v=item??(col==='racks'?{name:'Rack',width:'10',units:8,uMm:44.45,color:'#3b4654'}:col.match(/devices|catalog/)?C.device({}):{});
 d.innerHTML=`<form method="dialog">${FORMS[col].map(({k,l,o})=>{const val=h(v[k]),opts=typeof o==='function'?o():Array.isArray(o)?o.map(x=>[x,x]):null;return`<label>${l}${opts?`<select name="${k}">${opts.map(([a,b])=>`<option value="${h(a)}" ${a==v[k]?'selected':''}>${h(b)}</option>`).join('')}</select>`:o==='a'?`<textarea name="${k}">${val}</textarea>`:`<input name="${k}" ${o==='n'?'type="number" step="any" min="0"':o==='c'?'type="color"':''} value="${val}">`}</label>`}).join('')}<menu>${item&&list?'<button value="del">Eliminar</button>':''}<button value="x" formnovalidate>Cancelar</button><button value="ok" class="pri">Guardar</button></menu></form>`;
 d.returnValue='';
 d.onclose=()=>{
  if(d.returnValue==='ok'){
   const data=Object.fromEntries(new FormData(d.querySelector('form')));
   if(col==='racks'&&!(+data.units>=1&&+data.units<=60))return alert('La altura debe estar entre 1 y 60 U');
   if(col==='links'&&(!data.a||data.a===data.b))return alert('Elige dos equipos distintos');
   Object.assign(v,data);if(!item&&list)list.push({...v,id:v.id??C.id()});
  }else if(d.returnValue==='del'&&confirm('¿Eliminar?')){
   list.splice(list.indexOf(item),1);
   if(col==='racks')P().devices.forEach(x=>{if(x.rackId===item.id)delete x.rackId});
   if(col==='devices')P().links=P().links.filter(l=>l.a!==item.id&&l.b!==item.id);
  }else return;
  save();render();
 };
 d.showModal();
}
const btn=(a,t,x='')=>`<button data-a="${a}" data-x="${x}">${t}</button>`;
const card=(col,x,title,sub,extra='')=>`<article><b>${h(title)}</b><small>${h(sub)}</small><div>${btn('edit','Editar',col+':'+x.id)}${extra}</div></article>`;
const many=(col,title,fn)=>`<h2>${title} ${btn('new','Añadir',col)}</h2>`+((col==='catalog'?S.catalog:P()[col]).map(fn).join('')||'<p>Aún no hay nada. Pulsa Añadir.</p>');
const VIEWS={
Rack(){
 const p=P(),s=C.stats(p),loose=p.devices.filter(d=>!d.rackId);
 return`<h2>Racks ${btn('new','Crear rack','racks')}</h2><p>Toca un equipo y después la U inferior donde colocarlo.</p><div class="chips">${loose.map(d=>`<button data-a="sel" data-x="${d.id}" aria-pressed="${sel===d.id}">${h(d.name)}</button>`).join('')}</div>`+s.racks.map(({r,used,free,kg})=>{
  const ds=p.devices.filter(d=>d.rackId===r.id),warn=ds.flatMap(d=>{const c=C.check(p,d,r,d.u_pos);return[...c.errors,...c.warnings].map(m=>d.name+': '+m)});
  if(+r.maxKg&&kg>+r.maxKg)warn.unshift('Carga máxima superada');
  let rows='';for(let u=+r.units;u>0;u--){const at=ds.filter(d=>d.u_pos<=u&&u<d.u_pos+C.height(d));rows+=`<div class="u"><button data-a="place" data-x="${r.id}:${u}" aria-label="Colocar en U${u}">${u}</button><span>${at.map(d=>`<button class="dev" data-a="sel" data-x="${d.id}" aria-pressed="${sel===d.id}">${h(d.name)}</button>`).join('')}</span></div>`}
  return`<article><b>${h(r.name)}</b><small>${h(r.width)}, ${used} U ocupadas, ${free} libres, ${kg} kg conocidos</small><div>${btn('edit','Personalizar','racks:'+r.id)}${btn('3d','Ver en 3D',r.id)}</div><div class="rack" style="--c:${h(r.color)}">${rows}</div>${warn.map(w=>`<small class="warn">${h(w)}</small>`).join('')}</article>`;
 }).join('')+(sel?`<div class="bar">${btn('remove','Retirar del rack')}${btn('edit','Ficha','devices:'+sel)}</div>`:'');
},
'Catálogo':()=>many('catalog','Catálogo',x=>card('catalog',x,x.name,x.cat,btn('add','Añadir al inventario',x.id))),
Inventario:()=>many('devices','Inventario',x=>card('devices',x,x.name,[x.cat,x.state,'datos: '+x.verif,x.ip].filter(Boolean).join(', '))),
Red(){
 const p=P(),pos=(d,i)=>[d.x??90+(i%2)*180,d.y??45+Math.floor(i/2)*90],at=Object.fromEntries(p.devices.map((d,i)=>[d.id,pos(d,i)])),H=Math.max(300,...Object.values(at).map(a=>a[1]+50));
 return`<svg id="net" viewBox="0 0 360 ${H}">${p.links.map(l=>at[l.a]&&at[l.b]?`<line x1="${at[l.a][0]}" y1="${at[l.a][1]}" x2="${at[l.b][0]}" y2="${at[l.b][1]}" class="${h(l.status)}"><title>${h(l.cable)} ${h(l.speed)}</title></line>`:'').join('')}${p.devices.map(d=>`<g data-id="${d.id}" transform="translate(${at[d.id]})"><rect x="-75" y="-22" width="150" height="44" rx="6"/><text y="-2">${h(d.name.slice(0,22))}</text><text y="14">${h(d.ip||'')}</text></g>`).join('')}</svg><p>Arrastra para reorganizar. Línea discontinua: pendiente.</p>`+
 many('links','Conexiones',l=>card('links',l,devs().filter(x=>x[0]===l.a||x[0]===l.b).map(x=>x[1]).join(' y '),`${l.ap||'?'} / ${l.bp||'?'}, ${l.cable}, ${l.mode}, VLAN ${l.vlan||'?'}, ${l.status}`))+many('vlans','VLAN',x=>card('vlans',x,`${x.vid} ${x.name}`,x.notes))+many('subnets','Subredes',x=>card('subnets',x,x.name,`${x.cidr}, gateway ${x.gw||'pendiente'}`));
},
'Cálculos'(){
 const s=C.stats(P());
 return`<h2>Consumo estimado ${btn('meta','Tarifa')}</h2><pre>${h(C.report(P(),6).split('\n').slice(4).join('\n'))}</pre><article><b>Presupuesto previsto: ${s.budget} €</b><small>Equipo actual registrado: ${s.value} €</small></article>`+many('temps','Temperaturas',x=>card('temps',x,`${x.place}: ${x.c} °C`,x.date));
},
Proyectos:()=>`<h2>Proyectos ${btn('meta','Editar actual')}</h2>`+S.projects.map(p=>`<article><b>${h(p.name)}${p.id===S.active?' (activo)':''}</b><div>${btn('open','Abrir',p.id)}${btn('dup','Duplicar',p.id)}${btn('drop','Eliminar',p.id)}</div></article>`).join(''),
Docs:()=>`<h2>Documentación</h2><label>Sección<select id="sec"><option value="">Informe completo</option>${C.SECTIONS.map((s,i)=>`<option value="${i}">${s}</option>`).join('')}</select></label>${btn('md','Generar informe Markdown')}<h2>Copias de seguridad</h2>${btn('mdx','Markdown reimportable')}${btn('json','Proyecto en JSON')}${btn('all','Todos los proyectos')}<label>Importar JSON o Markdown reimportable<input type="file" id="imp" accept=".json,.md,application/json,text/markdown"></label><p id="off">${navigator.serviceWorker?.controller?'Lista para usar sin conexión.':'Aún no está guardada para usar sin conexión.'}</p>`
};
function render(){
 const names=Object.keys(VIEWS);
 $('#title').textContent=P().name;
 $('nav').innerHTML=names.map((n,i)=>`<button data-a="tab" data-x="${i}" aria-current="${i===tab}">${n}</button>`).join('');
 $('main').innerHTML=(locked?'<p class="warn">No se pueden leer los datos guardados. No se guardará nada.</p>':'')+VIEWS[names[tab]]();
}
async function share(name,text,type){
 const file=new File([text],name,{type});
 if(navigator.canShare?.({files:[file]})){try{return await navigator.share({files:[file]})}catch(e){if(e.name==='AbortError')return}}
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
const md=p=>C.report(p,$('#sec').value===''?null:+$('#sec').value);
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-a]');if(!b)return;
 const{a,x}=b.dataset,p=P(),d=p.devices.find(q=>q.id===sel);
 if(a==='new')return edit(x);
 if(a==='3d')return show3d($('#dlg'),p,p.racks.find(q=>q.id===x));
 if(a==='meta')return edit('meta',p);
 if(a==='edit'){const[c,i]=x.split(':');return edit(c,(c==='catalog'?S.catalog:p[c]).find(q=>q.id===i))}
 if(a==='tab'){tab=+x;sel=null}
 if(a==='sel')sel=sel===x?null:x;
 if(a==='place'){
  if(!d)return alert('Primero selecciona un equipo');
  const[rid,u]=x.split(':'),r=p.racks.find(q=>q.id===rid),c=C.check(p,d,r,+u);
  if(c.errors.length)return alert(c.errors.join('\n'));
  d.rackId=rid;d.u_pos=+u;sel=null;
 }
 if(a==='remove'&&d){delete d.rackId;sel=null}
 if(a==='add'){p.devices.push({...S.catalog.find(q=>q.id===x),id:C.id()});alert('Añadido al inventario')}
 if(a==='open')S.active=x;
 if(a==='dup'){const c=structuredClone(S.projects.find(q=>q.id===x));c.id=C.id();c.name+=' (copia)';S.projects.push(c);S.active=c.id}
 if(a==='drop'){if(S.projects.length<2)return alert('Debe quedar un proyecto');if(!confirm('¿Eliminar proyecto?'))return;S.projects=S.projects.filter(q=>q.id!==x);if(S.active===x)S.active=S.projects[0].id}
 if(a==='md')return share('homelab.md',md(p),'text/markdown');
 if(a==='mdx')return share('homelab-reimportable.md',C.report(p)+C.embed(p),'text/markdown');
 if(a==='all')return share('homelab-copia.json',JSON.stringify(S),'application/json');
 if(a==='json')return share('homelab.json',JSON.stringify(p,null,1),'application/json');
 save();render();
});
document.addEventListener('change',async e=>{
 if(e.target.id!=='imp'||!e.target.files[0])return;
 try{const list=C.parseFile(await e.target.files[0].text());S.projects.push(...list);S.active=list[0].id;save();render()}catch(err){alert('No se pudo importar: '+err.message)}
});
let drag;
const point=e=>{const s=$('#net'),q=new DOMPoint(e.clientX,e.clientY).matrixTransform(s.getScreenCTM().inverse());return[Math.round(Math.min(285,Math.max(75,q.x))),Math.round(Math.max(22,q.y))]};
document.addEventListener('pointerdown',e=>{const g=e.target.closest('#net g');if(g){drag=g;g.setPointerCapture(e.pointerId)}});
document.addEventListener('pointermove',e=>{if(drag)drag.setAttribute('transform',`translate(${point(e)})`)});
document.addEventListener('pointerup',e=>{if(!drag)return;const d=P().devices.find(q=>q.id===drag.dataset.id);[d.x,d.y]=point(e);drag=null;save();render()});
render();save();
if(globalThis.navigator?.serviceWorker){navigator.serviceWorker.register('sw.js');navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!$('#dlg').open)render()})}
globalThis.navigator?.storage?.persist?.();
