const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync('index.html','utf8');
const source=html.match(/<script>(const \$=[\s\S]+?)<\/script>/)[1].split('cv.onpointerdown=')[0];
const els=new Map(),ctx=vm.createContext({console,assert,document:{getElementById(id){if(!els.has(id))els.set(id,{style:{},getContext:()=>({}),value:'free'});return els.get(id)}},localStorage:{getItem:()=>null,setItem(){}}});
vm.runInContext(source,ctx);
vm.runInContext(`
const setup=(items,n=16)=>{stage=n;grid=new Map(items);offset=score=shots=miss=0;particles=[];bag=[];paused=over=won=false;ball=null;revision++;traceCache=null;};
function eq(a,b){assert.strictEqual(JSON.stringify(a),JSON.stringify(b))}
setup([['0,0',10],['0,2',0],['0,3',1],['1,0',0],['1,1',2]]);
assert.equal(resolve('1,0'),4);eq([...grid],[['0,3',1]]);
setup([['0,0',0],['0,1',0],['0,2',6],['0,3',1],['1,0',0]]);
assert.equal(resolve('1,0'),4);eq([...grid],[['0,3',1]]);
setup([['0,0',0],['0,1',0],['1,0',0],['2,0',6],['3,0',2],['0,5',1]]);
assert.equal(resolve('1,0'),5);eq([...grid],[['0,5',1]]);
setup([['0,0',6],['0,5',0],['0,6',0],['1,5',0]]);
assert.equal(resolve('1,5'),4);assert.equal(grid.size,0);
setup([['0,0',6],['0,1',12],['0,2',4]]);let results=[];for(let i=0;i<20;i++)results.push(pick());assert(results.every(c=>c===2||c===4));assert(results.includes(2)&&results.includes(4));
setup([['0,0',6],['0,1',1],['1,0',0]]);assert.equal(resolve('1,0'),0);assert.equal(grid.size,3);
// Real preview and frame-by-frame flight: test a bank shot on every board.
for(let n=1;n<=LIMIT;n++){stage=n;diff=1;init();let chosen=null;for(let i=0;i<=300;i++){let a=MINANGLE+(MAXANGLE-MINANGLE)*i/300,p=traceShot(a);if(p.k&&p.bounces>0){chosen={a,p};break}}assert(chosen);angle=chosen.a;let p=preview();assert.equal(p.k,chosen.p.k);fire();assert.equal(ball.path.k,p.k);let steps=0;while(ball&&steps++<2000){moveBall(.004)}assert(!ball);assert(steps<2000);assert.equal(shots,1);for(const [k,c] of grid){assert(valid(...parse(k)));assert(Number.isInteger(c));}assert(activeColors().every(c=>c>=0&&c<6));}
console.log('PASS: star global color, adjacent stone, hanging drop, leftover stones, ammo filtering, no false pop, 30 bank shot flight replays');
`,ctx);
