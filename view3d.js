// Visor 3D en canvas, sin dependencias
import{inner,height,num}from'./core.js';
export function show3d(dlg,p,r){
 const uh=num(r.uMm)||44.45,iw=inner(r)||400,W=num(r.outerW)||iw+33,D=num(r.depth)||300,H=num(r.units)*uh;
 const boxes=[],used={};
 for(const d of p.devices.filter(d=>d.rackId===r.id)){
  const w=num(d.w)||iw,dp=num(d.d)||D*0.7,x=used[d.u_pos]||0;used[d.u_pos]=x+w;
  boxes.push({x:-iw/2+x,y:(d.u_pos-1)*uh-H/2,z:D/2-dp,w,h:num(d.h)||height(d)*uh-3,d:dp,name:d.name,guess:!(num(d.w)&&num(d.d)&&num(d.h))});
 }
 dlg.onclose=null;
 dlg.innerHTML=`<form method="dialog"><b></b><canvas style="width:100%;aspect-ratio:3/4;touch-action:none;background:#0c141c"></canvas><label>Zoom<input type="range" min="0.5" max="2.5" step="0.05" value="1"></label><small>Arrastra para girar. Borde discontinuo: medidas pendientes, tamaño aproximado.</small><menu><button>Cerrar</button></menu></form>`;
 dlg.querySelector('b').textContent=r.name;
 dlg.showModal();
 const cv=dlg.querySelector('canvas'),g=cv.getContext('2d'),zoom=dlg.querySelector('input');
 cv.width=720;cv.height=960;
 let ay=-0.6,ax=0.3,last;
 const rot=([x,y,z])=>{const X=x*Math.cos(ay)+z*Math.sin(ay),Z=z*Math.cos(ay)-x*Math.sin(ay);return[X,y*Math.cos(ax)-Z*Math.sin(ax),Z*Math.cos(ax)+y*Math.sin(ax)]};
 const proj=v=>{const[x,y,z]=rot(v),size=Math.max(W,H,D),k=480/size*+zoom.value*(size*3/(size*3-z));return[360+x*k,480-y*k,z]};
 const path=pts=>{g.beginPath();pts.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath()};
 const corners=b=>[0,1,2,3,4,5,6,7].map(i=>proj([b.x+(i&1?b.w:0),b.y+(i&2?b.h:0),b.z+(i&4?b.d:0)]));
 const FACES=[[4,5,7,6,'#4f86a3'],[1,0,2,3,'#2c4d61'],[0,4,6,2,'#35607a'],[5,1,3,7,'#35607a'],[6,7,3,2,'#69a3bf'],[0,1,5,4,'#24404f']];
 function draw(){
  g.clearRect(0,0,720,960);
  const c=corners({x:-W/2,y:-H/2,z:-D/2,w:W,h:H,d:D});
  g.setLineDash([]);g.strokeStyle=r.color||'#8aa';g.lineWidth=8;
  for(const[a,b]of[[0,2],[1,3],[4,6],[5,7]]){path([c[a],c[b]]);g.stroke()}
  g.lineWidth=3;
  for(const f of[[0,1,5,4],[2,3,7,6]]){path(f.map(i=>c[i]));g.stroke()}
  const faces=[];
  for(const b of boxes){const q=corners(b);for(const f of FACES){const pts=f.slice(0,4).map(i=>q[i]);faces.push({pts,color:f[4],b,front:f===FACES[0],z:pts.reduce((s,v)=>s+v[2],0)/4})}}
  for(const f of faces.sort((a,b)=>a.z-b.z)){
   path(f.pts);g.fillStyle=f.color;g.fill();g.setLineDash(f.b.guess?[10,8]:[]);g.strokeStyle='#eaf1f5';g.lineWidth=1.5;g.stroke();
   if(f.front&&Math.cos(ay)>0){const x=f.pts.reduce((s,v)=>s+v[0],0)/4,y=f.pts.reduce((s,v)=>s+v[1],0)/4;g.fillStyle='#fff';g.font='22px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(f.b.name,x,y,Math.abs(f.pts[1][0]-f.pts[0][0])-8)}
  }
 }
 cv.onpointerdown=e=>{last=e;cv.setPointerCapture(e.pointerId)};
 cv.onpointermove=e=>{if(!last)return;ay+=(e.clientX-last.clientX)/100;ax=Math.max(-1.2,Math.min(1.2,ax+(e.clientY-last.clientY)/150));last=e;draw()};
 cv.onpointerup=cv.onpointercancel=()=>last=null;
 zoom.oninput=draw;draw();
}
