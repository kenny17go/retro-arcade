/* SkyFlow original arcade simulation. All distances are fictional game units. */
(function(root){
'use strict';
const W=1000,H=620,TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const BAY=[{id:'A',entry:{x:325,y:220},end:{x:785,y:220},approach:{x:215,y:220},heading:0,color:'#f9c875'},{id:'B',entry:{x:675,y:425},end:{x:215,y:425},approach:{x:785,y:425},heading:Math.PI,color:'#e9a5cb'}];
const RUNWAYS=BAY.slice();
const TYPES=[{name:'JET',speed:53,turn:1.7,radius:11,color:'#f9c875',runways:[0]},{name:'REG',speed:43,turn:2.15,radius:10,color:'#85d9e8',runways:[0,1]},{name:'PROP',speed:32,turn:2.6,radius:9,color:'#e9a5cb',runways:[1]},{name:'HELI',speed:25,turn:3.4,radius:10,color:'#9be7a2',runways:[2]},{name:'FLOAT',speed:29,turn:2.4,radius:10,color:'#79d8ff',runways:[]},{name:'NAVY',speed:68,turn:2.0,radius:10,color:'#ffab82',runways:[]},{name:'CARGO',speed:38,turn:1.25,radius:14,color:'#c7b0ee',runways:[]},{name:'LIGHT',speed:35,turn:3.1,radius:8,color:'#f4e58c',runways:[]},{name:'MID',speed:48,turn:1.95,radius:11,color:'#e9b08d',runways:[]},{name:'HEAVY',speed:20,turn:2.7,radius:13,color:'#8dc8ad',runways:[]}];
const lane=(id,x,y,heading,color)=>({id,entry:{x,y},end:{x:x+Math.cos(heading)*460,y:y+Math.sin(heading)*460},heading,color});
const pad=(x,y,id='H')=>({id,entry:{x,y},end:{x,y},heading:0,color:'#9be7a2',helipad:true});
const AIRPORTS={
 bay:{name:'海灣機場',english:'BAY AIRFIELD',lanes:[...BAY,pad(815,105)],permissions:[[0],[0,1],[1],[2]],terrain:'coast'},
 island:{name:'珊瑚島機場',english:'CORAL ISLAND',lanes:[lane('A',265,310,0,'#f9c875'),pad(750,160)],permissions:[[0],[0],[0],[1]],terrain:'island'},
 ridge:{name:'山脊機場',english:'RIDGE AIRFIELD',lanes:[lane('A',280,165,.30,'#f9c875'),lane('B',750,485,Math.PI+.27,'#e9a5cb'),pad(180,460)],permissions:[[0],[0,1],[1],[2]],terrain:'ridge'},
 beach:{name:'海濱度假機場',english:'BEACH RESORT',lanes:[lane('A',260,185,0,'#f9c875'),pad(155,340,'H1'),pad(835,320,'H2'),{...lane('W',730,505,Math.PI,'#79d8ff'),water:true}],permissions:[[0],[0],[0],[1,2],[3]],terrain:'beach'},
 carrier:{name:'航空母艦',english:'CARRIER DECK',lanes:[lane('A',275,240,.12,'#f9c875'),lane('C',720,390,Math.PI+.18,'#ffab82'),pad(805,205)],permissions:[[0],[0],[0],[2],[],[1]],terrain:'carrier'},
 desert:{name:'沙漠機場',english:'DESERT FIELD',lanes:[lane('A',190,190,0,'#f9c875'),{...lane('B',780,425,Math.PI,'#e9a5cb'),end:{x:430,y:425}},pad(175,460)],permissions:[[0],[0,1],[1],[2],[],[],[0],[]],terrain:'desert'},
 snow:{name:'雪國機場',english:'SNOW FIELD',lanes:[lane('A',285,140,.65,'#f9c875'),lane('B',705,155,2.25,'#e9a5cb'),pad(820,475)],permissions:[[0],[0,1],[1],[2],[],[],[],[1]],terrain:'snow'},
 metro:{name:'都會機場',english:'METRO AIRFIELD',lanes:[lane('A',220,145,0,'#f9c875'),lane('B',780,310,Math.PI,'#e9a5cb'),lane('C',260,470,0,'#e9b08d'),pad(850,110)],permissions:[[0],[0,1,2],[1],[3],[],[],[],[],[2],[]],terrain:'metro'},
 monsoon:{name:'季風機場',english:'MONSOON FIELD',lanes:[lane('A',240,200,0,'#f9c875'),lane('B',760,390,Math.PI,'#e9a5cb'),pad(820,490),pad(160,110,'H2')],permissions:[[0],[0,1],[1],[2,3],[],[],[],[],[],[3]],terrain:'monsoon'}
};
const DIFFICULTIES={easy:{name:'休閒',factor:1.30},standard:{name:'經典',factor:1},hard:{name:'專家',factor:.76}};
let airportId='bay';
function configureAirport(id){airportId=AIRPORTS[id]?id:'bay';const a=AIRPORTS[airportId];RUNWAYS.splice(0,RUNWAYS.length,...a.lanes);TYPES.forEach((t,i)=>t.runways=(a.permissions[i]||[]).slice());return a}
configureAirport('bay');
// Pixel-based magnet with separate acquire/release thresholds. The caller
// freezes hand-drawn waypoints while locked so small finger motion cannot
// create extra loops. Invalid runways never capture a compatible plane.
function magnetState(q,scale,type,previous=-1,pointerType='touch'){
 const enter=pointerType==='mouse'?38:43,exit=pointerType==='mouse'?55:62;
 const d=i=>dist(q,RUNWAYS[i].entry)*scale;
 if(previous>=0&&type.runways.includes(previous)&&d(previous)<=exit)return {lane:previous,blocked:-1};
 const near=RUNWAYS.map((_,i)=>({i,d:d(i)})).filter(x=>x.d<=enter).sort((a,b)=>a.d-b.d)[0];
 return !near?{lane:-1,blocked:-1}:type.runways.includes(near.i)?{lane:near.i,blocked:-1}:{lane:-1,blocked:near.i};
}
function touchPoint(u,v,portrait){return portrait?{x:clamp(v*W,12,W-12),y:clamp((1-u)*H,12,H-12)}:{x:clamp(u*W,12,W-12),y:clamp(v*H,12,H-12)}}
function updateGesture(d,q,scale,type){
 const next=magnetState(q,scale,type,d.snap,d.pointerType),old=d.snap;
 d.rawTip=q;d.snap=next.lane;d.blocked=next.blocked;d.revision++;
 d.tip=d.snap>=0?{...RUNWAYS[d.snap].entry}:q;
 // Do not sample finger jitter around a target, or insert a gate on unsnap.
 if(d.snap<0&&dist(q,d.points.at(-1))>7&&d.points.length<395)d.points.push(q);
 d.moved=d.moved||dist(q,d.points[0])*scale>=6;
 return {acquired:d.snap>=0&&d.snap!==old,released:old>=0&&d.snap!==old};
}
function smooth(points){let a=points;for(let k=0;k<2;k++){let b=[a[0]];for(let i=1;i<a.length;i++){const p=a[i-1],q=a[i];b.push({x:.75*p.x+.25*q.x,y:.75*p.y+.25*q.y},{x:.25*p.x+.75*q.x,y:.25*p.y+.75*q.y})}b.push(a.at(-1));a=b}let out=[a[0]];for(let p of a.slice(1))if(dist(p,out.at(-1))>=5)out.push(p);if(dist(out.at(-1),a.at(-1))>.01)out.push(a.at(-1));return out}
// The player owns the route: snap only the endpoint, never insert approach fixes.
function routeFor(p,points,lane=null){
 const a=[{x:p.x,y:p.y},...points.filter(q=>Number.isFinite(q.x)&&Number.isFinite(q.y)).map(q=>({x:clamp(q.x,18,W-18),y:clamp(q.y,18,H-18)}))];
 if(lane!==null){const r=RUNWAYS[lane];if(!r||!p.type.runways.includes(lane))return null;a[a.length-1]={...r.entry}}
 return smooth(a).slice(1)
}
const captureRadius=p=>Math.max(15,p.speed/p.type.turn*1.28+4);
function landingCurve(p,r){
 if(r.helipad)return [{...r.entry}];
 // An arcade capture uses the aircraft's current tangent and local turn-radius
 // scale. The runway alignment occurs within the landing zone, not in the air.
 const d={x:Math.cos(r.heading),y:Math.sin(r.heading)},a={x:p.x,y:p.y},
 R=p.speed/p.type.turn,h={x:Math.cos(p.a),y:Math.sin(p.a)},
 grip=Math.max(12,Math.min(30,R*.9)),
 e={x:r.entry.x+d.x*100,y:r.entry.y+d.y*100},pts=[];
 const bez=(a,b,c,e,n)=>{for(let i=1;i<=n;i++){const t=i/n,u=1-t;pts.push({x:u*u*u*a.x+3*u*u*t*b.x+3*u*t*t*c.x+t*t*t*e.x,y:u*u*u*a.y+3*u*u*t*b.y+3*u*t*t*c.y+t*t*t*e.y})}};
 if(Math.abs(wrap(p.a-r.heading))>2.25){
  // Avoid a collinear cusp when arriving head-on against the runway direction.
  const nx=-d.y,ny=d.x,side=Math.sign((p.x-r.entry.x)*nx+(p.y-r.entry.y)*ny)||Math.sign(h.x*nx+h.y*ny)||1;
  const m={x:r.entry.x+d.x*24+nx*side*Math.max(21,R),y:r.entry.y+d.y*24+ny*side*Math.max(21,R)};
  bez(a,{x:a.x+h.x*grip,y:a.y+h.y*grip},{x:m.x-d.x*grip,y:m.y},m,20);
  bez(m,{x:m.x+d.x*grip,y:m.y},{x:e.x-d.x*34,y:e.y},e,20);
 }else bez(a,{x:a.x+h.x*grip,y:a.y+h.y*grip},{x:e.x-d.x*34,y:e.y},e,40);
 pts.push({x:r.entry.x+d.x*315,y:r.entry.y+d.y*315});return pts
}
function followLanding(p,dt){
 let budget=p.speed*dt;
 while(p.route.length&&budget>0){const q=p.route[0],d=dist(p,q);if(d<.001){p.route.shift();continue}const a=angle(p,q),step=Math.min(d,budget);p.a=a;p.x+=Math.cos(a)*step;p.y+=Math.sin(a)*step;budget-=step;if(step>=d-.001)p.route.shift()}
 p.remaining=p.route.length?1:0
}
function advance(p,dt){
 if(p.state==='landing'){followLanding(p,dt);return}
 let target=p.route[0];while(target&&dist(p,target)<Math.max(14,p.speed/p.type.turn*1.35)&&p.route.length>1){p.route.shift();target=p.route[0]}
 if(target&&p.route.length===1&&p.lane===null&&dist(p,target)<captureRadius(p)){p.route.shift();target=null}
 let desired=p.a;
 if(target){let look=target;for(let i=1;i<p.route.length&&dist(p,look)<Math.max(20,p.speed*.45);i++)look=p.route[i];desired=angle(p,look)}else{
 // Unassigned aircraft continue forward, turning gently back before reaching the boundary.
 const m=65+p.speed*.4;if((p.x<m&&Math.cos(p.a)<0)||(p.x>W-m&&Math.cos(p.a)>0)||(p.y<m&&Math.sin(p.a)<0)||(p.y>H-m&&Math.sin(p.a)>0))desired=angle(p,{x:W/2,y:H/2});
 }
 p.a=wrap(p.a+clamp(wrap(desired-p.a),-p.type.turn*dt,p.type.turn*dt));p.x+=Math.cos(p.a)*p.speed*dt;p.y+=Math.sin(p.a)*p.speed*dt;
 // Edge guard keeps planes in the visible airspace instead of teleporting.
 if(p.x<12||p.x>W-12||p.y<12||p.y>H-12){p.x=clamp(p.x,12,W-12);p.y=clamp(p.y,12,H-12);if(!target)p.a=angle(p,{x:W/2,y:H/2})}
}
function arrival(p){if(p.lane===null||p.route.length>1)return false;const r=RUNWAYS[p.lane];return dist(p,r.entry)<=captureRadius(p)}
function copy(p){return {...p,route:p.route.slice()}}
function previewPath(p,route=p.route,lane=p.lane){
 const sim={...p,route:route.slice(),lane},out=[{x:p.x,y:p.y}];
 for(let n=0;n<4500&&sim.route.length;n++){
  if(arrival(sim)){
   // The visible route stops at the gate. Landing alignment is simulation-only.
   if(dist(out.at(-1),sim)>.001)out.push({x:sim.x,y:sim.y});
   out.captureIndex=out.length-1;
   const entry=RUNWAYS[lane].entry;
   if(dist(out.at(-1),entry)>.001)out.push({...entry});
   else out[out.length-1]={...entry};
   break
  }
  advance(sim,1/60);if(n%8===0||!sim.route.length)out.push({x:sim.x,y:sim.y});
 }
 return out
}
// Remove the stale first segment of a cached preview as the aircraft moves.
function visibleTrace(p,path){
 if(path.length<2)return [];
 let best=0,nearest=Infinity;
 for(let i=0;i<Math.min(path.length-1,6);i++){
  const a=path[i],b=path[i+1],dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;
  const u=len?clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/len,0,1):0;
  const d=Math.hypot(p.x-a.x-u*dx,p.y-a.y-u*dy);
  if(d<nearest-1e-6){nearest=d;best=i}
 }
 return [{x:p.x,y:p.y},...path.slice(best+1)];
}
// Label coordinates are screen-oriented even when the world rotates.
function labelBox(x,y,w,h,portrait,pad=3){
 const sw=portrait?H:W,sh=portrait?W:H;
 const cx=clamp(x,w/2+pad,sw-w/2-pad),cy=clamp(y,h/2+pad,sh-h/2-pad);
 return {x:cx,y:cy,left:cx-w/2-pad,right:cx+w/2+pad,top:cy-h/2-pad,bottom:cy+h/2+pad};
}
function forecast(planes,seconds=4,runways=RUNWAYS.map(()=>0)){
 const busy=runways.slice(),sim=planes.filter(p=>p.state==='air').map(copy),risks=new Map(),dt=1/60;
 for(let n=0;n<=Math.ceil(seconds/dt);n++){
  const t=n*dt,airborne=sim.filter(p=>!p.predLanded);
  if(n%6===0)for(let i=0;i<airborne.length;i++)for(let j=i+1;j<airborne.length;j++){const a=airborne[i],b=airborne[j];if(dist(a,b)<a.type.radius+b.type.radius+11){const level=t<=1.2?3:t<=2.6?2:1;risks.set(a.id,Math.max(risks.get(a.id)||0,level));risks.set(b.id,Math.max(risks.get(b.id)||0,level));}}
  for(let i=0;i<busy.length;i++)busy[i]=Math.max(0,busy[i]-dt);
  for(const p of airborne){advance(p,dt);if(arrival(p)){if(busy[p.lane]>0){p.route=[];p.lane=null}else{busy[p.lane]=RUNWAYS[p.lane].helipad?3:5;p.predLanded=true}}}
 }return risks
}
class Game{
 constructor(random=Math.random){this.random=random;this.difficulty='standard';this.reset()}
 reset(){configureAirport(airportId);this.windPhase=0;this.planes=[];this.time=0;this.score=0;this.next=0;this.id=0;this.runway=RUNWAYS.map(()=>0);this.ended=false;this.events=[];this.level=1}
 interval(){const base=Math.max(2.9,8.2-this.time*.037);const wave=1+.15*Math.sin(this.time/12);return base*wave*(DIFFICULTIES[this.difficulty]||DIFFICULTIES.standard).factor}
 spawn(){const available=TYPES.filter(t=>t.runways.length);const type=TYPES[this.id===0?0:this.id===1?2:this.id===2?3:this.id===3?1:this.id===4&&airportId==='beach'?4:this.id===4&&airportId==='carrier'?5:this.id===4&&airportId==='desert'?6:this.id===4&&airportId==='snow'?7:this.id===4&&airportId==='metro'?8:this.id===4&&airportId==='monsoon'?9:TYPES.indexOf(available[Math.floor(this.random()*available.length)])];for(let k=0;k<16;k++){const edge=this.id===0?0:Math.floor(this.random()*4),s=.17+this.random()*.66;const pos=this.id===0?{x:48,y:RUNWAYS[0].entry.y}:edge===0?{x:38,y:H*s}:edge===1?{x:W-38,y:H*s}:edge===2?{x:W*s,y:38}:{x:W*s,y:H-38};if(this.planes.some(p=>dist(p,pos)<105))continue;const a=this.id===0?angle(pos,RUNWAYS[0].entry):angle(pos,{x:W*(.36+.28*this.random()),y:H*(.32+.36*this.random())});this.planes.push({...pos,a,speed:type.speed,type,id:++this.id,route:[],lane:null,state:'air'});this.events.push('spawn');return true}return false}
 assign(id,points,lane=null){const p=this.planes.find(p=>p.id===id&&p.state==='air');if(!p||points.length<1||points.length>400||lane!==null&&!RUNWAYS[lane])return false;const route=routeFor(p,points,lane);if(!route||route.length<1)return false;p.route=route;p.lane=lane;this.events.push('route');return true}
 step(dt){if(this.ended)return;this.time+=dt;if(airportId==='monsoon'){const phase=Math.floor(this.time/45)%2;if(phase!==this.windPhase){this.windPhase=phase;TYPES[1].runways=[phase?1:0];this.events.push('wind')}else if(this.time<45)TYPES[1].runways=[0];}this.level=Math.min(9,1+Math.floor(this.time/30));for(let i=0;i<this.runway.length;i++)this.runway[i]=Math.max(0,this.runway[i]-dt);
 if(this.time>=this.next){if(this.spawn())this.next=this.time+this.interval();else this.next=this.time+.8}
 for(const p of this.planes){advance(p,dt);if(p.state==='air'&&arrival(p)){const r=RUNWAYS[p.lane];if(this.runway[p.lane]>0){p.route=[];p.lane=null;this.events.push('goaround')}else{this.runway[p.lane]=r.helipad?3:5;p.state='landing';p.remaining=1;p.route=landingCurve(p,r);p.speed=r.helipad?28:88;this.events.push('touchdown')}}}
 const air=this.planes.filter(p=>p.state==='air');for(let i=0;i<air.length;i++)for(let j=i+1;j<air.length;j++)if(dist(air[i],air[j])<air[i].type.radius+air[j].type.radius){this.ended=true;this.crash=[air[i].id,air[j].id];this.events.push('crash');return}
 this.planes=this.planes.filter(p=>{if(p.state==='landing'&&p.remaining<=0){this.score++;this.events.push('landed');return false}return true});
 }
}
const API={W,H,RUNWAYS,TYPES,AIRPORTS,DIFFICULTIES,configureAirport,Game,dist,angle,wrap,clamp,smooth,magnetState,touchPoint,updateGesture,routeFor,previewPath,visibleTrace,labelBox,landingCurve,captureRadius,forecast,advance,arrival};if(typeof module!=='undefined')module.exports=API;else root.Sky=API;
})(typeof window!=='undefined'?window:globalThis);
