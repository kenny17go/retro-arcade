// Unified pointer input; coordinates and hit tolerance use CSS pixels.
const GardenInput = (() => {
  function make(game, canvas, refresh) {
    const pointers=new Map();
    const rect=()=>canvas.getBoundingClientRect();
    function point(x,y,r=rect()){
      if(r.width<=0||r.height<=0)return null;
      return {x:(x-r.left)*CFG.W/r.width,y:CFG.TOP_OFFSET+(y-r.top)*(CFG.H-CFG.TOP_OFFSET)/r.height};
    }
    function cellAt(x,y){const p=point(x,y);return p&&Grid.pick(p.x,p.y)}
    function sunAt(x,y,from=null){
      const r=rect(),sx=r.width/CFG.W,sy=r.height/(CFG.H-CFG.TOP_OFFSET);
      if(!sx||!sy)return null;
      const rx=Math.max(22,32*sx),ry=Math.max(22,32*sy);
      let best=null,dist=Infinity;
      // Collection path in normalized ellipse coordinates; nearest candidate wins tap.
      for(let i=game.suns.length-1;i>=0;i--){
        const s=game.suns[i];if(s.dead||s.collected)continue;
        const cx=r.left+s.x*sx,cy=r.top+(s.y-CFG.TOP_OFFSET)*sy;
        const bx=(x-cx)/rx,by=(y-cy)/ry;
        let d=bx*bx+by*by;
        if(from){const ax=(from.x-cx)/rx,ay=(from.y-cy)/ry,dx=bx-ax,dy=by-ay;
          const t=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/(dx*dx+dy*dy||1)));
          d=(ax+t*dx)**2+(ay+t*dy)**2;}
        if(d<=1&&d<dist){best=s;dist=d;}
      }
      return best;
    }
    function collect(x,y,from=null){
      let s=sunAt(x,y,from),n=0;
      while(s){if(!game.collectSun(s))break;n++;if(!from)break;s=sunAt(x,y,from)}
      if(n)refresh();return n;
    }
    function act(cell,id,shovel=false){
      if(!cell||game.state!==STATE.PLAYING)return false;
      const result=shovel?game.tryShovel(cell.col,cell.row):id?game.tryPlant(cell.col,cell.row,id):false;
      refresh();return !!result;
    }
    function capture(e){try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}}
    function down(e,card=null){
      if(game.state!==STATE.PLAYING||e.button>0||pointers.has(e.pointerId))return;
      e.preventDefault();Sound.unlock();
      const x=e.clientX,y=e.clientY;
      const p={x,y,prev:{x,y},level:game.levelIndex,kind:'sweep',id:null,moved:false};
      if(card){
        p.kind='card';p.id=card;
        // A selected ready card can still be dragged; tap toggles it on release.
        p.wasSelected=game.selected===card;
        p.ready=game.selectPlant(card,false);
        if(!p.ready)p.kind='blocked';
      }else{
        const cell=cellAt(x,y);
        game.hover=cell;
        if(collect(x,y)){p.kind='sweep'}
        else if(cell&&(game.shovelMode||game.selected)){
          p.kind='placed';act(cell,game.selected,game.shovelMode);
        }
      }
      pointers.set(e.pointerId,p);capture(e);refresh();
    }
    function move(e){
      const p=pointers.get(e.pointerId),x=e.clientX,y=e.clientY;
      if(!p){if(e.pointerType==='mouse')game.hover=cellAt(x,y);return}
      if(game.state!==STATE.PLAYING||p.level!==game.levelIndex){pointers.delete(e.pointerId);return}
      if(Math.hypot(x-p.x,y-p.y)>8)p.moved=true;
      if(p.kind==='card'&&p.moved){game.hover=cellAt(x,y);}
      if(p.kind==='sweep')collect(x,y,p.prev);
      p.prev={x,y};
    }
    function finish(e,cancel=false){
      const p=pointers.get(e.pointerId);if(!p)return;
      pointers.delete(e.pointerId);
      if(!cancel&&game.state===STATE.PLAYING&&p.level===game.levelIndex){
        const x=e.clientX,y=e.clientY;
        if(p.kind==='card'&&p.ready){
          if(p.moved||Math.hypot(x-p.x,y-p.y)>8)act(cellAt(x,y),p.id);
          else if(p.wasSelected&&game.selected===p.id){game.selected=null;refresh();}
        }else if(p.kind==='sweep'&&p.moved)collect(x,y,p.prev);
      }
      if(p.kind==='card'||p.kind==='placed')game.hover=null;
      refresh();
    }
    function reset(){pointers.clear();game.hover=null;refresh();}
    return {down,move,finish,reset,point,cellAt,sunAt,collect};
  }
  return {make};
})();
