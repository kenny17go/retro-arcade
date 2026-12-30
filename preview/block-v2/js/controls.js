// Unified, deterministic keyboard and touch input, with game-clock repeat.
class Controls {
  constructor(game) {
    this.game=game;this.held=new Map();this.serial=0;this.lastHorizontal=null;
    this.profile='standard';
  }
  timings(){return {standard:[165,55,45],fast:[115,32,30],relaxed:[220,80,65]}[this.profile]||[165,55,45];}
  action(a){
    const g=this.game;
    if(a==='pause'){g.togglePause();return;}
    if(!g.canControl())return;
    if(a==='left')g.move(-1);
    if(a==='right')g.move(1);
    if(a==='down')g.softDrop(true);
    if(a==='rotate-left')g.rotate(-1);
    if(a==='rotate-right')g.rotate(1);
    if(a==='drop')g.hardDrop();
    if(a==='hold')g.hold();
    if(a==='restart')g.restart();
  }
  press(id,action){
    if(this.held.has(id))return;
    if(action!=='pause'&&!this.game.canControl())return;
    const [das,,soft]=this.timings();
    const horizontal=action==='left'||action==='right';
    if(horizontal){this.lastHorizontal=id;}
    this.held.set(id,{action,order:++this.serial,remaining:horizontal?das:soft});
    this.action(action);
  }
  release(id){
    this.held.delete(id);
    if(this.lastHorizontal===id){
      const next=[...this.held].filter(([,v])=>v.action==='left'||v.action==='right').sort((a,b)=>b[1].order-a[1].order)[0];
      this.lastHorizontal=next?.[0]??null;
      if(next){next[1].remaining=this.timings()[0];this.action(next[1].action);}
    }
  }
  clear(){this.held.clear();this.lastHorizontal=null;}
  update(delta){
    if(!this.game.canControl()){this.clear();return;}
    const [,arr,soft]=this.timings();
    const downs=[...this.held].filter(([,v])=>v.action==='down').sort((a,b)=>b[1].order-a[1].order);
    for(const id of [this.lastHorizontal,downs[0]?.[0]]){
      const h=this.held.get(id);if(!h)continue;
      h.remaining-=delta;
      for(let i=0;h.remaining<=0&&i<6;i++){this.action(h.action);h.remaining+=h.action==='down'?soft:arr;if(!this.game.canControl())break;}
    }
  }
  bind(){
    const keys={arrowleft:'left',arrowright:'right',arrowdown:'down',arrowup:'rotate-right',x:'rotate-right',z:'rotate-left',' ':'drop',c:'hold',shift:'hold',p:'pause',escape:'pause',r:'restart'};
    window.addEventListener('keydown',e=>{
      const k=e.key.toLowerCase(),a=keys[k];
      if(!a||document.body.classList.contains('home-open')||['INPUT','TEXTAREA','SELECT','BUTTON'].includes(e.target?.tagName))return;
      e.preventDefault();if(!e.repeat)this.press('key:'+k,a);
    });
    window.addEventListener('keyup',e=>this.release('key:'+e.key.toLowerCase()));
    window.addEventListener('blur',()=>this.clear());
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.clear();});
  }
}
