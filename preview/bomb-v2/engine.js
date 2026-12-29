(function(root,factory){const api=factory();if(typeof module!=='undefined')module.exports=api;else root.BombEngine=api})(globalThis,function(){
'use strict';
const W=13,H=11,D=[[1,0],[-1,0],[0,1],[0,-1]],STARTS=[[1,1],[11,9],[11,1],[1,9]],DENSITY=[.30,.42,.46,.50,.53,.56],key=(x,y)=>x+','+y,cell=a=>[Math.round(a.x),Math.round(a.y)],same=(a,b)=>a[0]===b[0]&&a[1]===b[1],clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
function rng(seed){let x=seed>>>0;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}}
function baseMap(rand,density){return Array.from({length:H},(_,y)=>Array.from({length:W},(_,x)=>!x||!y||x===W-1||y===H-1||(!(x%2)&&!(y%2))?2:rand()<density?1:0))}
function blastCells(map,x,y,range){let out=[[x,y]];for(const [dx,dy] of D)for(let i=1;i<=range;i++){const nx=x+dx*i,ny=y+dy*i,v=map[ny]?.[nx];if(v===undefined||v===2)break;out.push([nx,ny]);if(v===1)break}return out}
function search(map,start,{blocked=new Set(),goal=()=>false,limit=100,allowCrates=false}={}){const q=[{x:start[0],y:start[1],path:[]}],seen=new Set([key(...start)]);for(let i=0;i<q.length;i++){const a=q[i];if(goal(a.x,a.y,a.path))return a.path;if(a.path.length>=limit)continue;for(const d of D){const x=a.x+d[0],y=a.y+d[1],k=key(x,y),v=map[y]?.[x];if((v===0||(allowCrates&&v===1))&&!blocked.has(k)&&!seen.has(k)){seen.add(k);q.push({x,y,path:[...a.path,d]})}}}return null}
function escapePath(map,x,y,range,blocked=new Set(),hazards=new Set()){const danger=new Set([...hazards,...blastCells(map,x,y,range).map(v=>key(...v))]);return search(map,[x,y],{blocked,goal:(a,b,p)=>p.length>0&&!danger.has(key(a,b)),limit:12})}
function level(seed,stage,mode,arena){
 const rand=rng(seed),adv=mode==='adventure',density=adv?DENSITY[arena]:[.55,.57,.60,.62,.62,.66][arena],map=baseMap(rand,density);
 const clear=(x,y)=>{if(map[y]?.[x]!==2)map[y][x]=0};
 for(const [x,y] of (adv?[STARTS[0]]:STARTS)){for(const d of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])clear(x+d[0],y+d[1])}
 // Guaranteed two turning escape routes at each start, not a copied stage.
 for(const [x,y] of (adv?[STARTS[0]]:STARTS)){const sx=x<6?1:-1,sy=y<5?1:-1;for(const [dx,dy] of [[2*sx,0],[2*sx,sy],[0,2*sy],[sx,2*sy]])clear(x+dx,y+dy)}
 const hidden=new Map;let exit=null,positions=[];
 if(adv){
  // Guaranteed early powerup, reachable path, and a distant hidden exit.
  map[1][4]=1;hidden.set(key(4,1),'bomb');map[4][1]=1;hidden.set(key(1,4),'range');
  // Clear a few open turning pockets far from spawn, distinct enemy routes.
  const candidates=[];for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++)if(map[y][x]!==2&&x+y>=10)candidates.push([x,y]);
  for(let i=candidates.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[candidates[i],candidates[j]]=[candidates[j],candidates[i]]}
  const exCandidates=candidates.filter(([x,y])=>x+y>=16&&x%2&&y%2);exit=exCandidates[0]||[11,9];map[exit[1]][exit[0]]=1;
  const n=Math.min(9,3+Math.floor((stage-1)/4));
  for(const [x,y] of candidates){if(positions.length>=n)break;if(same([x,y],exit)||positions.some(a=>Math.abs(a[0]-x)+Math.abs(a[1]-y)<3))continue;
   const ns=D.filter(([dx,dy])=>map[y+dy]?.[x+dx]!==undefined&&map[y+dy][x+dx]!==2&&!same([x+dx,y+dy],exit));
   if(ns.length<2)continue;clear(x,y);for(const [dx,dy] of ns.slice(0,2))clear(x+dx,y+dy);positions.push([x,y]);
  }
  // Restore guarantees if a neighboring enemy pocket touched them.
  map[exit[1]][exit[0]]=1;map[1][4]=1;map[4][1]=1;
  if(stage>1){const extra=candidates.find(([x,y])=>map[y][x]===1&&!same([x,y],exit)&&!hidden.has(key(x,y)));if(extra)hidden.set(key(...extra),'speed')}
 }else positions=STARTS.slice(1);
 return {map,hidden,exit,positions};
}
function overlapTile(x,y,r,tx,ty){const dx=Math.max(Math.abs(x-tx)-.5,0),dy=Math.max(Math.abs(y-ty)-.5,0);return dx*dx+dy*dy<r*r}
class Game{
 constructor({seed=1,stage=1,mode='adventure',arena=0,difficulty=1,power=null}={}){this.seed=seed;this.stage=stage;this.mode=mode;this.difficulty=clamp(difficulty,0,3);this.arena=mode==='free'?arena:Math.floor((stage-1)/5)%6;this.rand=rng(seed^0xa341316c);Object.assign(this,level(seed,stage,mode,this.arena));this.bombs=[];this.flames=new Map;this.items=new Map;this.events=[];this.time=mode==='adventure'&&stage===1?210:180;this.elapsed=0;this.result=null;this.exitOpen=false;this.player=this.actor(1,1,0,4.7,'player');if(power&&mode==='adventure'){this.player.cap=clamp(power.cap,1,5);this.player.range=clamp(power.range,1,5);this.player.speed=clamp(power.speed,4.7,6.4)}
 this.actors=[this.player,...this.positions.map(([x,y],i)=>{const adv=mode==='adventure',tier=stage>=16&&i%3===0?'heavy':stage>=6&&i%3===1?'hunter':'walker',a=this.actor(x,y,i+1,adv?((stage===1?1.05:tier==='heavy'?1.15:1.45)+Math.min(1.1,(stage-1)*.036)+this.difficulty*.12):(2.6+this.difficulty*.33+Math.min(1.15,(stage-1)*.04)),adv?tier:'rival');a.home=[x,y];if(adv&&stage===1){const horizontal=D.slice(0,2).filter(([dx,dy])=>this.map[y+dy]?.[x+dx]===0).length,vertical=D.slice(2).filter(([dx,dy])=>this.map[y+dy]?.[x+dx]===0).length;a.patrol=horizontal>=vertical?0:1;}a.hp=tier==='heavy'&&adv?2:1;a.range=adv?0:2;a.cap=adv?0:1;return a;})];
 }
 actor(x,y,i,speed,kind){return {x,y,i,speed,kind,alive:true,face:[0,1],dir:null,range:kind==='player'?(this.mode==='adventure'?1:2):2,cap:1,shield:0,inv:0,hp:1,decision:0,target:null}}
 blocked(a,x,y){const r=.27;for(let ty=Math.floor(y-.5-r);ty<=Math.ceil(y+.5+r);ty++)for(let tx=Math.floor(x-.5-r);tx<=Math.ceil(x+.5+r);tx++){if(this.map[ty]?.[tx]!==0&&overlapTile(x,y,r,tx,ty))return true}
 return this.bombs.some(b=>!b.pass.has(a.i)&&overlapTile(x,y,r,b.x,b.y))}
 shift(a,dx,dy){if(!this.blocked(a,a.x+dx,a.y+dy)){a.x+=dx;a.y+=dy;return true}return false}
 move(a,d,dt){if(!d)return;const [dx,dy]=d,axis=dx?'y':'x',offset=Math.round(a[axis])-a[axis],max=a.speed*dt;
 // Align perpendicular position before entering a corridor; no drift after release.
 if(Math.abs(offset)>.0001){const c=Math.sign(offset)*Math.min(Math.abs(offset),max),sx=dx?0:c,sy=dx?c:0;if(Math.abs(offset)<=.24||!this.blocked(a,a.x+sx,a.y+sy)){if(this.shift(a,sx,sy)){if(Math.abs(offset)>max)return;const left=Math.max(0,max-Math.abs(offset));this.shift(a,dx*left,dy*left);a.face=d;return}}}
 this.shift(a,dx*max,dy*max);a.face=d;
 }
 plant(a=this.player){if(this.result||!a.alive||a.cap===0||this.bombs.filter(b=>b.owner===a.i).length>=a.cap)return false;const [x,y]=cell(a);if(this.map[y]?.[x]!==0||this.bombs.some(b=>b.x===x&&b.y===y)||this.flames.has(key(x,y)))return false;
 const pass=new Set(this.actors.filter(v=>v.alive&&overlapTile(v.x,v.y,.27,x,y)).map(v=>v.i));this.bombs.push({x,y,owner:a.i,range:a.range,t:3,pass});this.events.push({type:'plant',x,y});return true}
 danger(){return new Set([...this.flames.keys(),...this.bombs.flatMap(b=>blastCells(this.map,b.x,b.y,b.range).map(v=>key(...v)))])}
 explode(initial){const map=this.map.map(r=>r.slice()),queue=[...initial],seen=new Set,broken=new Set;while(queue.length){const b=queue.shift();if(seen.has(b)||!this.bombs.includes(b))continue;seen.add(b);this.events.push({type:'blast',x:b.x,y:b.y});for(const [x,y] of blastCells(map,b.x,b.y,b.range)){const k=key(x,y);this.flames.set(k,.45);if(map[y][x]===1)broken.add(k);for(const n of this.bombs)if(n.x===x&&n.y===y&&!seen.has(n))queue.push(n)}}this.bombs=this.bombs.filter(b=>!seen.has(b));
 for(const k of broken){const [x,y]=k.split(',').map(Number);this.map[y][x]=0;this.events.push({type:'break',x,y});if(this.exit&&same([x,y],this.exit)){this.exitOpen=true;continue}const v=this.hidden.get(k);if(v){this.items.set(k,v);this.hidden.delete(k)}else if(this.rand()<.32)this.items.set(k,['bomb','range','speed','shield'][Math.floor(this.rand()*4)])}}
 hit(a){if(a.inv>0||!a.alive)return;if(a.shield){a.shield=0;a.inv=.65;this.events.push({type:'shield'});return}if(--a.hp>0){a.inv=.65;return}a.alive=false;this.events.push({type:a.i===0?'death':'enemy',x:a.x,y:a.y});}
 hazard(a){for(const [k] of this.flames){const [x,y]=k.split(',').map(Number);if(overlapTile(a.x,a.y,.18,x,y))return true}return false}
 take(a){const [x,y]=cell(a),k=key(x,y);if(Math.hypot(a.x-x,a.y-y)>.32||this.flames.has(k))return;const v=this.items.get(k);if(!v)return;this.items.delete(k);if(v==='bomb')a.cap=Math.min(5,a.cap+1);if(v==='range')a.range=Math.min(6,a.range+1);if(v==='speed')a.speed=Math.min(6.4,a.speed+.35);if(v==='shield')a.shield=1;this.events.push({type:'item',x,y});}
 choose(a){const [x,y]=cell(a),blocked=new Set(this.bombs.map(b=>key(b.x,b.y))),opts=D.filter(d=>this.map[y+d[1]]?.[x+d[0]]===0&&!blocked.has(key(x+d[0],y+d[1])));if(!opts.length)return null;
 if(a.kind==='rival'){
 const bad=this.danger();if(bad.has(key(x,y))){const p=search(this.map,[x,y],{blocked,goal:(u,v,p)=>p.length>0&&!bad.has(key(u,v)),limit:12});if(p?.length)return p[0]}
 if(this.elapsed>1.25&&a.decision<=0){a.decision=.36+this.rand()*.4;const near=D.some(([dx,dy])=>this.map[y+dy]?.[x+dx]===1)||this.actors.some(v=>v.alive&&v.i!==a.i&&blastCells(this.map,x,y,a.range).some(c=>same(c,cell(v))));const exit=escapePath(this.map,x,y,a.range,blocked,bad);if(near&&exit?.length&&this.rand()<.35+this.difficulty*.15&&this.plant(a))return exit[0]}
 const safe=opts.filter(([dx,dy])=>!bad.has(key(x+dx,y+dy)));if(safe.length){safe.sort((d,e)=>Math.abs(x+d[0]-this.player.x)+Math.abs(y+d[1]-this.player.y)-Math.abs(x+e[0]-this.player.x)-Math.abs(y+e[1]-this.player.y));return this.rand()<.45?safe[0]:safe[Math.floor(this.rand()*safe.length)]}return opts[0]
 }
 if(a.patrol!==undefined){const lane=opts.filter(d=>d[1-a.patrol]===0&&Math.abs((a.patrol===0?x:y)+d[a.patrol]-a.home[a.patrol])<=2);if(!lane.length)return null;return lane.find(d=>a.dir&&same(d,a.dir))||lane[0]}
 const forward=opts.filter(d=>!a.dir||d[0]!==-a.dir[0]||d[1]!==-a.dir[1]);const moves=forward.length?forward:opts;
 if(a.kind==='hunter'&&this.rand()<.45){moves.sort((d,e)=>Math.abs(x+d[0]-this.player.x)+Math.abs(y+d[1]-this.player.y)-Math.abs(x+e[0]-this.player.x)-Math.abs(y+e[1]-this.player.y));return moves[0]}
 return moves[Math.floor(this.rand()*moves.length)]
 }
 enemyStep(a,dt){a.decision-=dt;if(!a.target){const d=this.choose(a);if(!d)return;const [x,y]=cell(a);a.dir=d;a.target=[x+d[0],y+d[1]]}
 const [tx,ty]=a.target,dx=tx-a.x,dy=ty-a.y,dist=Math.hypot(dx,dy),n=Math.min(dist,a.speed*dt);
 if(dist<.0001){a.x=tx;a.y=ty;a.target=null;return}
 if(!this.shift(a,dx/dist*n,dy/dist*n)){a.target=null;const [x,y]=cell(a);if(!this.blocked(a,x,y)){a.x=x;a.y=y}return}a.face=a.dir;if(dist<=n+.0001){a.x=tx;a.y=ty;a.target=null}}
 step(dt,input=null){if(this.result)return;dt=clamp(dt,0,.05);this.elapsed+=dt;this.time-=dt;for(const [k,t] of this.flames){if(t<=dt)this.flames.delete(k);else this.flames.set(k,t-dt)}
 for(const b of this.bombs)b.t-=dt;const burning=this.bombs.filter(b=>b.t<=1e-7);if(burning.length)this.explode(burning);
 for(const a of this.actors){if(!a.alive)continue;a.inv=Math.max(0,a.inv-dt);if(this.hazard(a))this.hit(a);if(!a.alive)continue;
 if(a.i===0)this.move(a,input,dt);else this.enemyStep(a,dt);if(a.i===0||a.kind==='rival')this.take(a);if(this.hazard(a))this.hit(a);
 for(const b of this.bombs)if(b.pass.has(a.i)&&!overlapTile(a.x,a.y,.27,b.x,b.y))b.pass.delete(a.i)}
 if(this.mode==='adventure'&&this.player.alive){for(const e of this.actors.slice(1))if(e.alive&&Math.hypot(e.x-this.player.x,e.y-this.player.y)<.48){this.hit(this.player);break}}
 if(!this.player.alive)this.result='lost';else if(this.mode==='adventure'&&this.exitOpen&&this.actors.slice(1).every(e=>!e.alive)&&Math.hypot(this.player.x-this.exit[0],this.player.y-this.exit[1])<.33)this.result='won';else if(this.mode!=='adventure'&&this.actors.slice(1).every(e=>!e.alive))this.result='won';else if(this.time<=0)this.result='timeout';
 }
}
return {W,H,D,STARTS,key,cell,rng,level,blastCells,search,escapePath,Game};
});
