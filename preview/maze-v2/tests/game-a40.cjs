const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const el=()=>({getContext:()=>({}),addEventListener(){},setAttribute(){},querySelector:()=>el(),querySelectorAll:()=>[],classList:{toggle(){},remove(){},add(){}},style:{},hidden:false});const els={};const get=id=>els[id]??=(el());const store=new Map();
const context=vm.createContext({console,document:{getElementById:get,addEventListener(){},querySelector:()=>el()},window:{addEventListener(){}},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},setInterval(){},setTimeout(){},requestAnimationFrame(){},Math,performance:{now:()=>0}});
let src=fs.readFileSync(path.join(__dirname,'../game-a40.js'),'utf8').replace('window.PACMAN = {','window.PACMAN = { update, checkCollisions, resetGrid, resetActors, passable, ghostTarget, updateGhost, eatAt, updateModes, makeLayout, returnDirection, ghostDecide, restoreSession, UP, DOWN, LEFT, RIGHT, NONE,');
vm.runInContext(src,context);const m=context.window.PACMAN,g=m.game;
let boards=new Set(),returnChecks=0;
for(const diff of ['easy','normal','hard','expert']){
  m.newGame(diff);
  for(let lvl=1;lvl<=4;lvl++){
    g.level=lvl;m.resetGrid();m.resetActors();
    const grid=m.grid(),seen=new Set(),q=[[13,23]];
    while(q.length){const [x,y]=q.shift(),k=x+','+y;if(seen.has(k)||!grid[y]||!m.passable(x,y,false))continue;seen.add(k);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])q.push([y===14?(x+dx+28)%28:x+dx,y+dy]);}
    boards.add(grid.map(r=>r.join('')).join('\n'));
    let pellets=0;grid.forEach((r,y)=>r.forEach((c,x)=>{if(c==='.'||c==='o'){assert(seen.has(x+','+y));pellets++}}));assert.equal(pellets,m.pellets());if(lvl===1)assert.equal(pellets,244);
    assert(seen.has('13,11'));
    // Every reachable cell has a finite return route to the door.
    for(const k of seen){let [x,y]=k.split(',').map(Number);let n=0;while(x!==13||y!==11){const d=m.returnDirection({col:x,row:y});assert(d!==m.NONE);y+=d.y;x=y===14?(x+d.x+28)%28:x+d.x;assert(++n<100);}returnChecks++;}
    for(const k of ['blinky','pinky','inky','clyde'])assert(g.ghosts.find(v=>v.key===k));
    g.mode='chase';g.pac.col=5;g.pac.row=5;g.pac.dir=m.RIGHT;
    const targets=g.ghosts.map(v=>JSON.stringify(m.ghostTarget(v,g)));assert(new Set(targets).size>=3);
    g.mode='scatter';assert.equal(m.ghostTarget(g.ghosts[0],g),g.ghosts[0].scatter);
    m.eatAt(1,3);assert(g.frightTimer>0);let timer=g.waveTimer;m.updateModes(.25);assert.equal(g.waveTimer,timer);
    g.ghosts.forEach(v=>{v.x=g.pac.x;v.y=g.pac.y;v.state='roam';v.frightened=true});let score=g.score;m.checkCollisions();assert.equal(g.score-score,3000);assert.equal(g.ghostChain,4);
    g.ghosts.forEach(v=>{v.x=13.5*16;v.y=11.5*16;v.col=13;v.row=11;v.dir=m.NONE;v.state='eaten';m.updateGhost(v,1/120);assert.equal(v.state,'revive')});
    // Fruit release and pickup, including original thresholds and higher-level reward.
    m.resetGrid();m.resetActors();g.fruitsShown=0;const cells=m.grid();const total=m.pellets();
    let count=0;for(let y=0;y<cells.length;y++)for(let x=0;x<cells[y].length;x++){if(cells[y][x]==='.'||cells[y][x]==='o'){if(count<Math.round(total*70/244)){m.eatAt(x,y);count++;}}}
    assert(g.fruit);assert.equal(g.fruitsShown,1);g.ghosts.forEach(v=>v.state='house');g.pac.x=g.fruit.col*16;g.pac.y=g.fruit.row*16;let fruitScore=g.score,points=g.fruit.points;m.checkCollisions();assert.equal(g.score-fruitScore,points);assert.equal(g.fruit,null);
    g.state='playing';g.timer=0;m.saveSession();assert(m.restoreSession());assert.equal(g.state,'paused');
  }
}
assert.equal(boards.size,4); console.log('PASS: 16 difficulty/layout combinations, 4 distinct layouts, '+returnChecks+' ghost return paths, targets, phase pause, 200/400/800/1600 chain, save/restore');
