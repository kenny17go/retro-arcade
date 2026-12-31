/* One-way import; old and preview keys are left untouched. */
(()=>{try{
 const s=localStorage,flag='retro.block.release.migrated-v20';if(s.getItem(flag))return;
 const get=k=>{try{return JSON.parse(s.getItem(k)||'null')}catch{return null}};
 const put=(k,v)=>{if(s.getItem(k)===null&&v!==null&&v!==undefined)s.setItem(k,typeof v==='string'?v:JSON.stringify(v))};
 const score=k=>Math.max(0,Number(s.getItem(k))||0);
 put('retro_block_v2_release_high_score',Math.max(score('tetris_web_high_score'),score('retro_block_v2_preview_high_score')));
 const a=get('tetris_web_mode_records')||{},b=get('retro_block_v2_preview_mode_records')||{},out={};
 for(const mode of ['marathon','sprint','ultra']){
  out[mode]={bestScore:Math.max(0,Number(a[mode]?.bestScore)||0,Number(b[mode]?.bestScore)||0)};
  if(mode==='sprint'){const ts=[a[mode]?.bestTimeMs,b[mode]?.bestTimeMs].filter(x=>Number.isFinite(x)&&x>0);out[mode].bestTimeMs=ts.length?Math.min(...ts):null;}
 }
 put('retro_block_v2_release_mode_records',out);
 put('retro_block_v2_release_settings',get('retro_block_v2_preview_settings')||get('tetris_web_settings'));
 for(const k of ['layout','size','input'])put('retro.block.release.'+k,s.getItem('retro.block.v2.'+k));
 const valid=d=>d&&Array.isArray(d.grid)&&d.grid.length===20&&d.grid.every(r=>Array.isArray(r)&&r.length===10)&&d.currentPiece&&'IJLOSTZ'.includes(d.currentPiece.name)&&Array.isArray(d.queue)&&d.queue.every(n=>typeof n==='string'&&n.length===1&&'IJLOSTZ'.includes(n));
 const old=get('retro.block.session.v1'),preview=get('retro.block.session.v2-preview');
 put('retro.block.session.v2-release',valid(old)?old:valid(preview)?preview:null);
 s.setItem(flag,'1');
}catch(e){}})();
