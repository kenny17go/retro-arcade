const fs=require('fs'),vm=require('vm'),assert=require('assert');
const source=fs.readFileSync('index.html','utf8').match(/<script>(const \$=[\s\S]+?)<\/script>/)[1].split('cv.onpointerdown=')[0];
const els=new Map(),ctx=vm.createContext({console,document:{getElementById(id){if(!els.has(id))els.set(id,{style:{},getContext:()=>({}),value:'free'});return els.get(id)}},localStorage:{getItem:()=>null,setItem(){}}});
vm.runInContext(source,ctx);
vm.runInContext(`
let seed=1; rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function options(){const m=new Map();for(let i=0;i<=90;i++){let a=MINANGLE+(MAXANGLE-MINANGLE)*i/90,t=traceShot(a);if(t.k){let old=m.get(t.k);if(!old||old.bounces>t.bounces)m.set(t.k,{...t,a})}}return [...m.values()]}
function evaluate(k,color){let group=flood([k],n=>grid.get(n)===color);if(group.size<3)return {pop:0,fall:0,value:group.size*5-parse(k)[0]*.7};let attached=flood([...grid.keys()].filter(n=>parse(n)[0]===0&&!group.has(n)),n=>grid.has(n)&&!group.has(n));let fall=grid.size-(group.size-1)-attached.size;return {pop:group.size,fall,value:group.size*12+fall*30}}
function solve(n,d,s){seed=s;stage=n;diff=d;init();let banks=0,swaps=0,maxFall=0,replay=[];while(!over&&shots<120){let best=null;for(let t of options()){for(let c of new Set([current,next])){let e=evaluate(t.k,c),score=e.value-(c!==current?.1:0)-t.bounces*.07;if(!best||score>best.score)best={...t,c,score,...e}}}if(!best)break;let swap=best.c!==current;if(swap){[current,next]=[next,current];swaps++}angle=best.a;fire();if(!ball||ball.path.k!==best.k)throw Error('preview mismatch');replay.push([angle,swap]);moveBall(10);if(ball)throw Error('flight incomplete');if(best.bounces)banks++;maxFall=Math.max(maxFall,best.fall);particles=[]}
return {n,d,s,won,shots,remaining:grid.size,banks,swaps,maxFall,replay}}
let shape=new Set(),checks=0;
for(let n=1;n<=LIMIT;n++){grid=level(n,1);offset=0;let attached=flood([...grid.keys()].filter(k=>parse(k)[0]===0),k=>grid.has(k));if(attached.size!==grid.size)throw Error('floating '+n+' '+[...grid.keys()].filter(k=>!attached.has(k)));shape.add([...grid.keys()].sort().join(';'));for(let i=0;i<=300;i++){let t=traceShot(MINANGLE+(MAXANGLE-MINANGLE)*i/300);if(!t.k||grid.has(t.k)||!t.hit||!Number.isFinite(t.total))throw Error('invalid trace '+n+' '+i);checks++}console.log('LEVEL',n,grid.size,new Set(grid.values()).size)}
console.log('SHAPES',shape.size,'PATHS',checks);
for(let d=0;d<4;d++)for(let n=1;n<=LIMIT;n++){let wins=0,total=0,max=0,banks=0,failed=[],witness=[];for(let i=0;i<100;i++){let r=solve(n,d,900000+n*1000+i);wins+=r.won;total+=r.shots;max=Math.max(max,r.shots);banks+=r.banks;if(!r.won)failed.push(r.s);else witness.push({seed:r.s,replay:r.replay});}console.log(JSON.stringify({n,d,wins,mean:total/100,max,banks,failed,witness}));}
`,ctx);
