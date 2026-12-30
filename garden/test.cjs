const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const store=new Map([['pvz-web-progress',JSON.stringify({unlocked:12,best:456,stars:{1:3}})]]);
const context=vm.createContext({console,performance:{now:()=>100000},requestAnimationFrame:()=>1,Renderer:{draw(){},dirty:false},Sound:new Proxy({},{get:()=>()=>{}}),localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},document:{getElementById:()=>null},setTimeout,clearTimeout});
for(const f of ['config','entities','game','input'])vm.runInContext(fs.readFileSync(__dirname+'/js/'+f+'.js','utf8'),context);
const result=vm.runInContext(`
let assert=(v,msg)=>{if(!v)throw Error(msg)}, count=0;
const game=new Game(), canvas={getBoundingClientRect:()=>({left:0,top:0,width:972,height:564}),setPointerCapture(){}};
const input=GardenInput.make(game,canvas,()=>{});
const ev=(id,x,y,ty='touch')=>({pointerId:id,clientX:x,clientY:y,pointerType:ty,button:0,currentTarget:canvas,preventDefault(){}});
const reset=(n=0)=>{input.reset();game.startLevel(n);game.sun=999;};
const click=(id,x,y,card=null,ty='touch')=>{let e=ev(id,x,y,ty);input.down(e,card);input.finish(e);};
for(let i=0;i<250;i++){
 reset();click(1,100,-50,'sunflower');let e=ev(1,156,50,i%2?'touch':'mouse');input.down(e);assert(game.plants.length===1,'down immediate');input.finish(e);assert(game.plants.length===1&&game.sun===949,'single debit');count+=2;
 game.spawnSun(252,246,'plant');game.spawnSun(350,246,'plant');let a=ev(1,252,150),b=ev(2,350,150);input.down(a);input.down(b);input.finish(a);input.finish(b);assert(game.stats.sunCollected===50&&game.sun===999,'multi collection');count++;
 reset();let d=ev(1,100,-50);input.down(d,'sunflower');input.move(ev(1,252,150));input.finish(ev(1,252,150));assert(game.grid[1][1]?.defId==='sunflower','drag target');count++;
}
reset();game.selected='sunflower';game.spawnSun(156,146,'plant');click(1,156,50);assert(game.plants.length===0&&game.stats.sunCollected===25&&game.selected==='sunflower','sun priority preserves choice');
reset();game.spawnSun(156,146,'plant');game.spawnSun(350,146,'plant');input.down(ev(1,156,50));input.move(ev(1,400,50));input.finish(ev(1,400,50));assert(game.stats.sunCollected===50,'sweep');assert(game.collectSun(game.suns[0])===false,'no duplicate sun');
reset();input.down(ev(1,100,-50),'sunflower');input.move(ev(1,156,50));input.finish(ev(1,156,50),true);assert(game.plants.length===0,'cancel drag');
reset();click(1,100,-50,'sunflower');click(1,156,50);click(2,252,150);assert(game.plants.length===1&&game.sun===949,'cooldown');assert(game.plantStatus('sunflower',1,1)==='cooldown','preview cooldown');
game.state=STATE.PAUSED;let t=GameClock.now();game.lastFrame=1;game.loop(30001);assert(GameClock.now()===t&&game.waveIndex===0,'paused game clock');game.state=STATE.PLAYING;game.loop(30017);assert(GameClock.now()===16&&game.waveIndex===0,'resume no catchup');
reset(3);game.selected='cherrybomb';game.tryPlant(1,1);assert(game.pendingRemovals.length===1,'instant timer');game.state=STATE.PAUSED;game.loop(60000);assert(game.grid[1][1],'instant pause');game.startLevel(0);assert(game.pendingRemovals.length===0,'restart cancels');
assert(LEVELS.length===51&&LEVELS.filter(x=>!x.endless).length===50,'levels');assert(Object.keys(PLANTS).length===9&&Object.keys(ZOMBIES).length===9,'catalogs');
assert(Game.loadProgress().unlocked===12,'legacy progress readable');game.saveProgress(true,1000);assert(Game.loadProgress().best===1000,'release save');
({inputAssertions:count,scenarios:9,levels:50,plants:9,enemies:9});
`,context);
assert.equal(JSON.parse(store.get('pvz-web-progress')).best,456);
console.log(JSON.stringify(result,null,2));
