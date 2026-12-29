const fs=require('fs'),vm=require('vm'),assert=require('assert');
const gradient={addColorStop(){}};
const context2d=new Proxy({}, {get(t,k){return k in t?t[k]:k==='createLinearGradient'||k==='createRadialGradient'?()=>gradient:k==='getImageData'?()=>({data:new Uint8ClampedArray(200*200*4)}):k==='measureText'?()=>({width:100}):()=>{}},set(t,k,v){t[k]=v;return true}});
const canvas=()=>({width:972,height:564,style:{},getContext:()=>context2d});
const field={clientWidth:980,clientHeight:572};
const context=vm.createContext({console,performance:{now:()=>0},requestAnimationFrame:()=>1,window:{devicePixelRatio:1,addEventListener(){}},Sound:new Proxy({},{get:()=>()=>{}}),localStorage:{getItem:()=>null,setItem(){}},document:{getElementById:k=>k==='field'?field:null,createElement:canvas},setTimeout,clearTimeout,testCanvas:canvas()});
for(const f of ['config','sprites','sprites-zombie','entities','renderer-hud','renderer','game'])vm.runInContext(fs.readFileSync(__dirname+'/js/'+f+'.js','utf8'),context,{filename:f+'.js'});
vm.runInContext(`
Renderer.init(testCanvas);
const g=new Game();
for(let i=0;i<51;i++){g.startLevel(i);g.sun=9999;
 const rows=g.level.activeRows||[0,1,2,3,4];
 const row=rows[0];
 g.tryPlant(0,row,'sunflower');g.tryPlant(1,row,'peashooter');
 g.spawnEnemy('newspaper',row,0,700).damage(250);
 g.spawnEnemy('dancer',row,0,650);g.spawnSun(500,Grid.cellCY(row),'plant');
 Renderer.draw(g);GameClock.advance(.05);g.update(.05,GameClock.now());Renderer.draw(g);
}
`,context);
console.log('51 stage render paths, 102 frames with plants, enemies, sun, and terrain: passed');
