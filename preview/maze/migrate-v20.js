/* Preserve old and preview records. Import the official unfinished run first. */
(()=>{try{
 const s=localStorage,flag='retro.maze.release.migrated-v20';if(s.getItem(flag))return;
 const get=k=>{try{return JSON.parse(s.getItem(k)||'null')}catch{return null}};
 const put=(k,v)=>{if(s.getItem(k)===null&&v!==null&&v!==undefined)s.setItem(k,typeof v==='string'?v:JSON.stringify(v))};
 const score=k=>Math.max(0,Number(s.getItem(k))||0);
 for(const k of ['easy','normal','hard','expert'])put('retro.maze.release.high.'+k,Math.max(score('retro.maze.v2.high.'+k),k==='normal'?score('pacman.high'):0));
 for(const k of ['padSize','difficulty','muted'])put('retro.maze.release.'+k,s.getItem('retro.maze.v2.'+k)??(k==='muted'?s.getItem('retro.maze.muted'):null));
 const valid=d=>d&&d.game&&['ready','playing','paused','dying','levelclear'].includes(d.game.state)&&d.game.timer<1e8&&d.game.pac&&Array.isArray(d.game.ghosts)&&d.game.ghosts.length===4&&Array.isArray(d.grid)&&d.grid.length===31&&d.grid.every(r=>Array.isArray(r)&&r.length===28);
 const old=get('retro.maze.session.v1'),preview=get('retro.maze.session.v2-preview');
 if(valid(old)){old.game.difficulty='normal';old.game.resumeState=old.game.state==='paused'?'playing':old.game.state;put('retro.maze.session.v2-release',old);}
 else if(valid(preview))put('retro.maze.session.v2-release',preview);
 s.setItem(flag,'1');
}catch(e){}})();
