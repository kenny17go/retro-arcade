import {move,aim,camera,overlap,clamp} from './engine';
import {terrainFor} from './stages';
import type {Actor,Input,Rect} from './engine';
export type EnemyKind='rifle'|'runner'|'heavy'|'turret'|'drone';
type Enemy=Rect & {hp:number;cool:number;boss:boolean;kind?:EnemyKind;baseY?:number;clock?:number;origin?:number;dir?:number};
export type Weapon='N'|'M'|'S'|'L'|'F'|'R';
export const weaponColors:Record<Weapon,string>={N:'#fff2ae',M:'#e6b94c',S:'#ff9354',L:'#65e7ff',F:'#ff6841',R:'#a7d77c'};
type Shot=Rect & {vx:number;vy:number;hostile:boolean;weapon?:Weapon;ttl?:number;hits?:Set<Enemy>};
export class Battle {
 player:Actor={x:50,y:190,w:18,h:32,vx:0,vy:0,grounded:false,facing:1};
 moving:{rect:Rect;origin:number;axis:'x'|'y';phase:number}[]=[]; terrain:Rect[]; clock=0; iceSpeed=0; hazards:(Rect & {phase:number})[]=[]; enemies:Enemy[]=[];
 effects:{x:number;y:number;life:number;max:number}[]=[];
 weapon:Weapon='N'; pickups:(Rect & {weapon:Weapon})[]=[];
 shots:Shot[]=[];hp=5;score=0;cool=0;immune=0;scroll=0;state:'playing'|'won'|'lost'='playing';
 constructor(public difficulty=1,public stage=0,public invincible=false){this.terrain=terrainFor(stage).map(t=>({...t}));if([3,5,7,8,9].includes(stage)){for(const [i,x] of [720,1160,1640,2110].entries()){const f=this.terrain.find(t=>t.h>=70&&x>=t.x&&x<t.x+t.w);if(f)this.hazards.push({x,y:f.y-12,w:stage===7?18:48,h:12,phase:i*.7});}}if(stage===1||stage===6){for(const [i,t] of this.terrain.filter(t=>t.h===12).entries()){this.moving.push({rect:t,origin:stage===1?t.y:t.x,axis:stage===1?'y':'x',phase:i*.8});}}this.player.y=this.terrain[0].y-32;this.enemies=Array.from({length:12+stage},(_,i)=>{const x=300+i*(2200/(12+stage));const floor=this.terrain.find(p=>p.h>=70&&x>=p.x&&x<p.x+p.w)||this.terrain[0];return {x,y:floor.y-30,w:20,h:30,hp:3,cool:1+i%3,boss:false};});this.hp=[8,5,4,3][difficulty]??5;for(const [i,e] of this.enemies.entries()){e.hp=[2,3,4,5][difficulty]??3;const kinds:EnemyKind[]=['rifle','runner','heavy','turret','drone'];e.kind=kinds[i%Math.min(5,stage+1)];if(e.kind==='heavy')e.hp+=3;if(e.kind==='turret'){e.y+=12;e.h=18;e.hp+=1;}if(e.kind==='drone'){e.y-=65;e.h=18;e.baseY=e.y;}}this.enemies.push({x:2540,y:this.terrain.find(p=>p.h>=70&&2540>=p.x&&2540<p.x+p.w)!.y-70,w:90,h:70,hp:[30,45,60,75][difficulty]??45,cool:1,boss:true});}
 step(input:Input,dt:number,width=480){
 if(this.state!=='playing')return;
 dt=clamp(dt,0,1/30);const p=this.player;
 const h=input.y>0&&p.grounded?16:32;
 if(h!==p.h){const r={...p,y:p.y+p.h-h,h};if(!this.terrain.some(t=>overlap(r,t))){p.y=r.y;p.h=h;}}
 this.clock+=dt;for(const m of this.moving){const t=m.rect,old=t[m.axis],riding=p.grounded&&Math.abs(p.y+p.h-t.y)<2&&p.x+p.w>t.x&&p.x<t.x+t.w;t[m.axis]=m.origin+Math.sin(this.clock*1.2+m.phase)*(m.axis==='y'?14:35);if(riding)p[m.axis]+=t[m.axis]-old;}let motion=input;if(this.stage===4){this.iceSpeed+=(input.x-this.iceSpeed)*Math.min(1,dt*(input.x?9:2.5));motion={...input,x:this.iceSpeed};}move(p,motion,this.terrain,dt);for(const h of this.hazards)if(this.hazardActive(h.phase)&&overlap(p,h))this.hit();p.x=clamp(p.x,0,2780);this.scroll=camera(p.x,width,2800);
 this.effects=this.effects.filter(e=>(e.life-=dt)>0);this.cool-=dt;this.immune=Math.max(0,this.immune-dt);
 if(input.fire&&this.cool<=0){
 const d=aim(p.grounded&&input.y>0&&!input.x?{...input,y:0}:input,p.facing),angle=Math.atan2(d.y,d.x),weapon=this.weapon;
 const offsets=weapon==='S'?[-.32,-.16,0,.16,.32]:weapon==='F'?[-.15,0,.15]:[0];
 const speed=weapon==='L'?620:weapon==='R'?245:weapon==='F'?210:360;
 for(const o of offsets){const x=Math.cos(angle+o),y=Math.sin(angle+o);this.shots.push({x:p.x+9+x*12,y:p.y+p.h/2+y*8,w:weapon==='L'?12:weapon==='R'?8:5,h:weapon==='F'?7:4,vx:x*speed,vy:y*speed,hostile:false,weapon,ttl:weapon==='F'?.32:2,hits:new Set()});}
 this.cool=({N:.14,M:.075,S:.23,L:.25,F:.12,R:.55})[weapon];
 }
 this.pickups=this.pickups.filter(q=>{if(overlap(p,q)){this.weapon=q.weapon;return false;}return true;});
 for(const e of this.enemies){if(Math.abs(e.x-p.x)>width)continue;if(e.kind==='drone'){e.clock=(e.clock??0)+dt;e.y=(e.baseY??e.y)+Math.sin(e.clock*2)*15;}else if(!e.boss&&e.kind!=='turret'){e.origin??=e.x;e.dir??=1;const dir=Math.abs(e.x-p.x)<145?Math.sign(p.x-e.x):e.dir;const nx=e.x+dir*(e.kind==='runner'?70:e.kind==='heavy'?16:32)*dt;const foot={x:nx,y:e.y+e.h,w:e.w,h:3};if(Math.abs(nx-e.origin)<85&&this.terrain.some(t=>overlap(foot,t))&&!this.terrain.some(t=>overlap({...e,x:nx},t)))e.x=nx;else e.dir=-e.dir;}e.cool-=dt;if(e.cool<=0){const dx=p.x-e.x,dy=p.y-e.y,n=Math.hypot(dx,dy)||1;const phase=e.boss?this.bossPhase(e.hp):1;
 const angle=Math.atan2(dy,dx),speed=[85,110,145,175][this.difficulty];
 const spread=e.kind==='heavy'?[-.18,0,.18]:phase===3?[-.44,-.22,0,.22,.44]:phase===2?[-.23,0,.23]:[0];
 const pattern=e.boss&&this.stage>0?this.bossPattern(phase,e):spread;
 for(const o of pattern)this.shots.push({x:e.x+e.w/2,y:e.y+8,w:5,h:5,vx:Math.cos(angle+o)*speed,vy:Math.sin(angle+o)*speed,hostile:true});
 e.cool=(e.boss?[.85,1.05,.8][phase-1]:e.kind==='runner'?2.6:e.kind==='turret'?1.15:e.kind==='drone'?2.1:e.kind==='heavy'?2.4:1.8)*[1.4,1,.8,.65][this.difficulty];}if(overlap(p,e))this.hit();}
 this.shots=this.shots.filter(s=>{s.x+=s.vx*dt;s.y+=s.vy*dt;if(s.ttl!==undefined&&(s.ttl-=dt)<=0)return false;if(s.x<0||s.x>2800||s.y<0||s.y>340||this.terrain.some(t=>overlap(s,t)))return false;if(s.hostile){if(overlap(s,p)){this.hit();return false;}}else{const e=this.enemies.find(e=>e.hp>0&&!s.hits?.has(e)&&overlap(s,e));if(e){this.effects.push({x:s.x,y:s.y,life:.15,max:.15});s.hits?.add(e);e.hp-=s.weapon==='R'?5:s.weapon==='L'||s.weapon==='F'?2:1;if(e.hp<=0){this.effects.push({x:e.x+e.w/2,y:e.y+e.h/2,life:e.boss?.8:.4,max:e.boss?.8:.4});this.score+=e.boss?2000:100;if(e.boss)this.state='won';else if(this.score%200===0){const types:Weapon[]=['M','S','L','F','R'];const floor=this.terrain.find(t=>t.h>=70&&e.x>=t.x&&e.x<t.x+t.w);this.pickups.push({x:e.x,y:e.kind==='drone'&&floor?floor.y-14:e.y+e.h-14,w:14,h:14,weapon:types[(this.score/200-1)%types.length]});}}if(s.weapon==='R'){for(const other of this.enemies){if(other!==e&&other.hp>0&&Math.hypot(other.x-e.x,other.y-e.y)<48){other.hp=Math.max(1,other.hp-2);}}this.effects.push({x:s.x,y:s.y,life:.4,max:.4});}return s.weapon==='L';}}return true;});
 this.enemies=this.enemies.filter(e=>e.hp>0);if(p.y>340){if(this.invincible){const floor=this.terrain.find(t=>t.h>=70&&p.x>=t.x&&p.x<t.x+t.w)||this.terrain[0];p.x=Math.max(floor.x+2,Math.min(p.x,floor.x+floor.w-p.w-2));p.y=floor.y-p.h;p.vy=0;}else this.state='lost';}
 }
 hazardActive(phase:number){return (this.clock+phase)%3>=1.4;}
 bossPattern(phase:number,e:Enemy):number[]{e.clock=(e.clock??0)+1;const k=e.clock;switch(this.stage){
 case 1:return [Math.sin(k*.8)*.55,Math.sin(k*.8)*.55+.16];
 case 2:return Array.from({length:phase+2},(_,i)=>(i-(phase+1)/2)*.22);
 case 3:return k%2?[0,.35,-.35]:[.65,-.65];
 case 4:return [-.5,-.25,0,.25,.5].slice(0,phase+2);
 case 5:return k%3===0?[-.5,0,.5]:[0];
 case 6:return [Math.sin(k)*.7,Math.sin(k)*.7+.25,Math.sin(k)*.7-.25];
 case 7:return Array.from({length:phase+3},(_,i)=>(i-(phase+2)/2)*.28);
 case 8:return k%2?[-.65,-.3,.3,.65]:[0];
 case 9:return k%3===0?Array.from({length:8},(_,i)=>i*Math.PI/4):Array.from({length:phase+3},(_,i)=>(i-(phase+2)/2)*.22);
 default:return [0];}}
 bossPhase(hp:number){const ratio=hp/([30,45,60,75][this.difficulty]??45);return ratio>2/3?1:ratio>1/3?2:3;}
 hit(){if(this.immune>0)return;this.immune=1.2;if(this.invincible)return;this.weapon='N';if(--this.hp<=0)this.state='lost';}
}
