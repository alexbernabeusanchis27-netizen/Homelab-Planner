export const id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
export const num=v=>v===''||v==null||isNaN(+v)?null:+v;
export const inner=r=>num(r.innerW)??({'10':222,'19':450}[r.width]??null);
export const height=d=>Math.max(1,Math.round(num(d.u)||1));
const sum=(a,k)=>a.reduce((s,d)=>s+(num(d[k])||0),0);
/** Devuelve {errors,warnings} al poner d en la U inferior u */
export function check(p,d,r,u){
 const errors=[],warnings=[],top=u+height(d)-1,iw=inner(r);
 if(u<1||top>num(r.units))errors.push('No cabe en la altura del rack');
 const same=p.devices.filter(o=>o.id!==d.id&&o.rackId===r.id&&o.u_pos<=top&&o.u_pos+height(o)-1>=u);
 if(same.length){
  const all=[d,...same];
  if(all.every(o=>o.mount==='bandeja'&&num(o.w))&&iw&&sum(all,'w')<=iw)warnings.push('Comparte bandeja: comprueba la sujeción');
  else errors.push('Se solapa con '+same.map(o=>o.name).join(', '));
 }
 if(num(d.w)&&iw&&num(d.w)>iw)errors.push('Más ancho que el interior del rack');
 if(num(d.d)&&num(r.depth)&&num(d.d)>num(r.depth))errors.push('Más profundo que el rack');
 if(num(d.h)&&num(d.h)>height(d)*(num(r.uMm)||44.45))errors.push('La altura en mm supera las U asignadas');
 if(!num(d.w)||!num(d.d)||!num(d.h))warnings.push('Dimensiones pendientes: encaje sin verificar');
 return{errors,warnings};
}
export function stats(p){
 const own=p.devices.filter(d=>d.state!=='previsto'),watts=sum(own,'watts'),kwh=watts*730/1000;
 const racks=p.racks.map(r=>{
  const ds=own.filter(d=>d.rackId===r.id),used=new Set();
  ds.forEach(d=>{for(let i=0;i<height(d);i++)used.add(d.u_pos+i)});
  const low=ds.filter(d=>d.u_pos+(height(d)-1)/2<=num(r.units)/2);
  return{r,used:used.size,free:num(r.units)-used.size,kg:sum(ds,'kg'),lowKg:sum(low,'kg'),noKg:ds.filter(d=>num(d.kg)==null).length};
 });
 const pdu=own.filter(d=>d.cat==='PDU').map(d=>({name:d.name,max:num(d.capW),margin:num(d.capW)==null?null:num(d.capW)-watts}));
 const ups=own.filter(d=>d.cat==='UPS/SAI').map(d=>({name:d.name,max:num(d.capW),wh:num(d.wh),
  min:num(d.wh)&&watts&&(num(d.capW)==null||watts<=num(d.capW))?Math.round(num(d.wh)*0.8/watts*60):null}));
 return{watts,noW:own.filter(d=>num(d.watts)==null).length,kwh,cost:kwh*(num(p.tariff)||0),racks,pdu,ups,
  budget:sum(p.devices.filter(d=>d.state==='previsto'),'price'),value:sum(own,'price')};
}
export const SECTIONS=['Resumen general','Inventario de hardware','Infraestructura de racks','Topología de red','Direccionamiento IP y VLAN','Servicios y servidores','Consumo eléctrico','Presupuesto','Problemas conocidos','Próximas ampliaciones','Información pendiente de verificar'];
const esc=v=>v===''||v==null?'Pendiente':String(v).replace(/\|/g,'\\|').replace(/\n/g,' ');
const table=(h,rows)=>rows.length?`| ${h.join(' | ')} |\n|${h.map(()=>'---').join('|')}|\n`+rows.map(r=>`| ${r.map(esc).join(' | ')} |`).join('\n'):'Sin datos registrados.';
export function report(p,only,now=new Date()){
 const s=stats(p),name=i=>p.devices.find(d=>d.id===i)?.name??'Pendiente';
 const list=(a,box)=>a.length?a.map(x=>(box?'- [ ] ':'- ')+x).join('\n'):'Sin datos registrados.';
 const text=k=>list(p.devices.filter(d=>d[k]).map(d=>`${d.name}: ${esc(d[k])}`),true)+(p[k]?'\n\n'+p[k]:'');
 const pending=[...p.devices.flatMap(d=>{const m=[['maker','fabricante'],['model','modelo'],['w','ancho'],['h','alto'],['d','fondo'],['kg','peso'],['watts','consumo'],['price','precio'],['ports','puertos']].filter(([k])=>d[k]===''||d[k]==null).map(x=>x[1]);if(d.verif!=='verificado')m.push('datos marcados como '+(d.verif||'pendiente'));return m.length?[`${d.name}: ${m.join(', ')}`]:[]}),
  ...p.links.filter(l=>l.status==='pendiente').map(l=>`Conexión ${name(l.a)} - ${name(l.b)}`)];
 const body=[
  ()=>list([`Proyecto: ${p.name}`,`Equipos: ${p.devices.length}`,`Racks: ${p.racks.length}`,`Conexiones: ${p.links.length}`])+(p.notes?'\n\n'+p.notes:''),
  ()=>table(['Nombre','Categoría','Estado','Datos','Fabricante','Modelo','An×Al×Fo mm','U','kg','W','Precio €','Puertos','Velocidades','Interfaces','Especificaciones','Notas'],p.devices.map(d=>[d.name,d.cat,d.state,d.verif,d.maker,d.model,[d.w,d.h,d.d].map(esc).join('×'),d.u,d.kg,d.watts,d.price,d.ports,d.speeds,d.ifaces,d.specs,d.notes])),
  ()=>s.racks.map(({r,used,free,kg,lowKg,noKg})=>`### ${r.name}\n\n`+list([`Anchura: ${r.width==='personalizada'?'personalizada':r.width+'"'} (interior ${inner(r)??'?'} mm, exterior ${esc(r.outerW)} mm)`,`${r.units} U de ${r.uMm} mm; fondo ${esc(r.depth)} mm; entre montantes ${esc(r.posts)} mm`,`${r.type}; color ${esc(r.color)}; material ${esc(r.material)}`,`Raíles: ${esc(r.rails)}; puertas/paneles: ${esc(r.panels)}; accesorios: ${esc(r.acc)}`,`Ocupadas ${used} U, libres ${free} U`,`Peso conocido ${kg} kg (mitad inferior ${lowKg} kg); equipos sin peso: ${noKg}`])+'\n\n'+table(['U','Equipo','Montaje'],p.devices.filter(d=>d.rackId===r.id).sort((a,b)=>b.u_pos-a.u_pos).map(d=>[height(d)>1?`${d.u_pos}-${d.u_pos+height(d)-1}`:d.u_pos,d.name,d.mount]))).join('\n\n')||'Sin datos registrados.',
  ()=>table(['Origen','Puerto','Destino','Puerto','Cable','Velocidad','Modo','VLAN','Estado','Etiquetas y notas'],p.links.map(l=>[name(l.a),l.ap,name(l.b),l.bp,l.cable,l.speed,l.mode,l.vlan,l.status,l.notes])),
  ()=>table(['Equipo','IP','Hostname'],p.devices.filter(d=>d.ip).map(d=>[d.name,d.ip,d.host]))+'\n\n### Subredes\n\n'+table(['Nombre','CIDR','Gateway','Notas'],p.subnets.map(x=>[x.name,x.cidr,x.gw,x.notes]))+'\n\n### VLAN\n\n'+table(['ID','Nombre','Notas'],p.vlans.map(x=>[x.vid,x.name,x.notes])),
  ()=>table(['Equipo','Sistema','Servicios'],p.devices.filter(d=>d.os||d.services).map(d=>[d.name,d.os,d.services]))+'\n\n### Proyectos actuales\n\n'+(p.current||'Sin datos registrados.'),
  ()=>`Estimación, no medición. Uso supuesto de 24 h, 730 h/mes.\n\n`+list([`Potencia registrada: ${s.watts} W (${s.noW} equipos sin dato)`,`Energía: ${s.kwh.toFixed(1)} kWh/mes`,`Coste: ${num(p.tariff)==null?'tarifa pendiente':s.cost.toFixed(2)+' €/mes'}`,...s.pdu.map(x=>`PDU ${x.name}: capacidad ${x.max??'?'} W, margen ${x.margin??'?'} W`),...s.ups.map(x=>`SAI ${x.name}: ${x.max??'?'} W, ${x.wh??'?'} Wh, autonomía orientativa ${x.min??'?'} min`)])+'\n\n### Temperaturas y ventilación (anotadas a mano)\n\n'+table(['Fecha','Lugar','°C','Observaciones'],p.temps.map(t=>[t.date,t.place,t.c,t.notes])),
  ()=>list([`Valor registrado del equipo actual: ${s.value} €`,`Compras previstas: ${s.budget} €`,'Los precios vacíos no se suman.']),
  ()=>text('issues'),()=>list(p.devices.filter(d=>d.state==='previsto').map(d=>d.name),true)+'\n\n'+(p.plans||''),
  ()=>list(pending,true)];
 return`# Estado del Homelab\n\nÚltima actualización: ${now.toLocaleString('es-ES')}\n\n`+SECTIONS.map((t,i)=>only==null||only===i?`## ${i+1}. ${t}\n\n${body[i]()}\n`:'').filter(Boolean).join('\n');
}
export const CATS=['Servidor rack','Servidor torre','SFF','Mini PC','Portátil','Router','Switch gestionable','Switch no gestionable','Firewall','NAS','HDD/SSD','UPS/SAI','PDU','Patch panel','Punto de acceso','Tarjeta de red','HBA','Bandeja/accesorio','Cable/adaptador'];
export const device=o=>({id:id(),name:'Nuevo equipo',cat:'Mini PC',state:'actual',verif:'pendiente',mount:'bandeja',u:1,...o});
export function sample(){
 return{id:id(),name:'Homelab actual',notes:'',current:'',plans:'',tariff:'',racks:[],links:[],vlans:[],subnets:[],temps:[],devices:[
  device({name:'HP 250 G6',cat:'Portátil',maker:'HP',model:'250 G6',os:'Debian Server 13',services:'Destinado a DHCP (Kea) y DNS (BIND9)'}),
  device({name:'HP ProDesk 600 G3 SFF',cat:'SFF',maker:'HP',model:'ProDesk 600 G3 SFF',os:'Ubuntu',services:'Servicios y Minecraft (Crafty)'}),
  device({name:'MikroTik CRS112',cat:'Switch gestionable',maker:'MikroTik',model:'CRS112-8G-4S-IN',os:'RouterOS 6.49.24'}),
  device({name:'TP-Link LS1005G',cat:'Switch no gestionable',maker:'TP-Link',model:'LS1005G',notes:'Gigabit, no gestionable'})]};
}
export function parseImport(t){
 const p=JSON.parse(t);
 if(!p||!['racks','devices','links','vlans','subnets','temps'].every(k=>Array.isArray(p[k])&&p[k].every(x=>x&&/^[a-z0-9]+$/.test(x.id))))throw Error('No es un proyecto de Homelab Planner');
 return{...p,id:id(),name:String(p.name||'Importado')};
}
export const embed=p=>'\n<!--homelab:'+JSON.stringify(p).replace(/>/g,'\\u003e')+'-->\n';
/** Acepta un proyecto, una copia completa o un Markdown reimportable */
export function parseFile(t){
 const m=t.match(/\n<!--homelab:(\{.*\})-->\s*$/);
 if(!m&&!t.trim().startsWith('{'))throw Error('Este Markdown no lleva datos para reimportar');
 const o=JSON.parse(m?m[1]:t);
 return(Array.isArray(o.projects)&&o.projects.length?o.projects:[o]).map(p=>parseImport(JSON.stringify(p)));
}
