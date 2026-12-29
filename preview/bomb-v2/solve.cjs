const {Game,cell,key,D,search,escapePath,blastCells}=require('./engine.js');
const DT=1/120;
function solve(seed,verbose=false,difficulty=1){
 const g=new Game({seed,stage:1,difficulty});let plants=0;let history=[];
 const advance=(seconds,d=null)=>{while(seconds>1e-8&&!g.result){let dt=Math.min(DT,seconds);g.step(dt,d);seconds-=dt}};
 const walk=d=>advance(1/g.player.speed,d);
 const reachable=(start,blocked=new Set())=>{let q=[{x:start[0],y:start[1],path:[]}],seen=new Set([key(...start)]);for(let i=0;i<q.length;i++){const a=q[i];for(const d of D){const x=a.x+d[0],y=a.y+d[1],k=key(x,y);if(g.map[y]?.[x]===0&&!blocked.has(k)&&!seen.has(k)){seen.add(k);q.push({x,y,path:[...a.path,d]})}}}return q};
 const ed=(x,y)=>Math.min(99,...g.actors.slice(1).filter(e=>e.alive).map(e=>Math.abs(e.x-x)+Math.abs(e.y-y)));
 const dirs=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);
 for(let cycle=0;cycle<1000&&!g.result;cycle++){
  const start=cell(g.player),danger=g.danger(),blocked=new Set(g.bombs.map(b=>key(b.x,b.y))),enemies=g.actors.slice(1).filter(a=>a.alive);
  const near=new Set(enemies.flatMap(e=>{const [x,y]=cell(e);return [[x,y],...D.map(d=>[x+d[0],y+d[1]])].map(v=>key(...v))}));
  const safeBlock=new Set([...blocked,...near]);
  if(g.bombs.length||g.flames.size){
   if(danger.has(key(...start))||ed(...start)<2.1){let routes=reachable(start,safeBlock).filter(a=>!danger.has(key(a.x,a.y))&&a.path.length);routes.sort((a,b)=>(a.path.length+(ed(a.x,a.y)<2?5:0))-(b.path.length+(ed(b.x,b.y)<2?5:0)));if(routes[0])walk(routes[0].path[0]);else advance(.08)}else advance(.10);continue;
  }
  if(g.exitOpen&&!enemies.length){let p=search(g.map,start,{goal:(x,y)=>x===g.exit[0]&&y===g.exit[1]});if(p?.length){walk(p[0]);continue}if(p&&p.length===0){advance(.02);continue}}
  // Route and bomb choice depend only on visible board state; no hidden door or item knowledge.
  const nodes=reachable(start,safeBlock);let best=null,score=-Infinity;
  for(const a of nodes){
   const esc=escapePath(g.map,a.x,a.y,g.player.range,new Set(),near);if(!esc?.length||esc.length/g.player.speed>2.2)continue;
   const rays=blastCells(g.map,a.x,a.y,g.player.range);let bricks=rays.filter(([x,y])=>g.map[y][x]===1).length;
   const hit=enemies.filter(e=>rays.some(c=>dirs(c,cell(e))<=1)).length;
   const dist=ed(a.x,a.y);let v=bricks*2.4+hit*5+(enemies.length?Math.max(0,6-dist)*.9:0)-a.path.length*.75;
   if(ed(a.x,a.y)<1.6)v-=10;
   if(g.items.has(key(a.x,a.y)))v+=3;
   if(bricks===0&&hit===0)v-=5;
   if(v>score){score=v;best={...a,esc,bricks,hit}}
  }
  if(!best||score<-4){const options=nodes.filter(a=>a.path.length);options.sort((a,b)=>ed(a.x,a.y)-ed(b.x,b.y));if(options[0])walk(options[0].path[0]);else advance(.1);continue}
  if(best.path.length){walk(best.path[0]);continue}
  if(g.plant()){plants++;history.push({t:+g.elapsed.toFixed(2),x:start[0],y:start[1],bricks:best.bricks,hit:best.hit,enemies:enemies.length});for(const d of best.esc){if(g.result)break;walk(d)}}else advance(.10)
 }
 return {seed,result:g.result,seconds:+g.elapsed.toFixed(2),plants,enemies:g.actors.slice(1).filter(a=>a.alive).length,exit:g.exitOpen,...(verbose?{history}:{} )};
}
for(let d=0;d<4;d++){let r=solve(19,false,d);console.log(JSON.stringify({difficulty:d,...r}));if(d===1&&r.result!=='won')process.exitCode=1;}
