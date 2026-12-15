import {move,aim,camera,jungle,overlap,clamp} from './engine';
import type {Actor,Input,Rect} from './engine';
type Enemy=Rect & {hp:number;cool:number;boss:boolean;origin?:number;dir?:number};
type Shot=Rect & {vx:number;vy:number;hostile:boolean};
export class Battle {
 player:Actor={x:50,y:190,w:18,h:32,vx:0,vy:0,grounded:false,facing:1};
 enemies:Enemy[]=Array.from({length:12},(_,i)=>{const x=300+i*175;const floor=jungle.find(p=>p.h>=80&&x>=p.x&&x<p.x+p.w)||jungle[1];return {x,y:floor.y-30,w:20,h:30,hp:3,cool:1+i%3,boss:false};});
 effects:{x:number;y:number;life:number;max:number}[]=[];
 shots:Shot[]=[];hp=5;score=0;cool=0;immune=0;scroll=0;state:'playing'|'won'|'lost'='playing';
 constructor(){this.enemies.push({x:2540,y:155,w:90,h:70,hp:45,cool:1,boss:true});}
 step(input:Input,dt:number,width=480){
 if(this.state!=='playing')return;
 dt=clamp(dt,0,1/30);const p=this.player;
 const h=input.y>0&&p.grounded?16:32;
 if(h!==p.h){const r={...p,y:p.y+p.h-h,h};if(!jungle.some(t=>overlap(r,t))){p.y=r.y;p.h=h;}}
 move(p,input,jungle,dt);p.x=clamp(p.x,0,2780);this.scroll=camera(p.x,width,2800);
 this.effects=this.effects.filter(e=>(e.life-=dt)>0);this.cool-=dt;this.immune=Math.max(0,this.immune-dt);
 if(input.fire&&this.cool<=0){const d=aim(p.grounded&&input.y>0&&!input.x?{...input,y:0}:input,p.facing);this.shots.push({x:p.x+9+d.x*12,y:p.y+p.h/2+d.y*8,w:5,h:4,vx:d.x*360,vy:d.y*360,hostile:false});this.cool=.14;}
 for(const e of this.enemies){if(Math.abs(e.x-p.x)>width)continue;if(!e.boss){e.origin??=e.x;e.dir??=1;const dir=Math.abs(e.x-p.x)<145?Math.sign(p.x-e.x):e.dir;const nx=e.x+dir*32*dt;const foot={x:nx,y:e.y+e.h,w:e.w,h:3};if(Math.abs(nx-e.origin)<85&&jungle.some(t=>overlap(foot,t))&&!jungle.some(t=>overlap({...e,x:nx},t)))e.x=nx;else e.dir=-e.dir;}e.cool-=dt;if(e.cool<=0){const dx=p.x-e.x,dy=p.y-e.y,n=Math.hypot(dx,dy)||1;this.shots.push({x:e.x+e.w/2,y:e.y+8,w:5,h:5,vx:dx/n*110,vy:dy/n*110,hostile:true});e.cool=e.boss?.45:1.8;}if(overlap(p,e))this.hit();}
 this.shots=this.shots.filter(s=>{s.x+=s.vx*dt;s.y+=s.vy*dt;if(s.x<0||s.x>2800||s.y<0||s.y>340||jungle.some(t=>overlap(s,t)))return false;if(s.hostile){if(overlap(s,p)){this.hit();return false;}}else{const e=this.enemies.find(e=>e.hp>0&&overlap(s,e));if(e){this.effects.push({x:s.x,y:s.y,life:.15,max:.15});if(--e.hp===0){this.effects.push({x:e.x+e.w/2,y:e.y+e.h/2,life:e.boss?.8:.4,max:e.boss?.8:.4});this.score+=e.boss?2000:100;if(e.boss)this.state='won';}return false;}}return true;});
 this.enemies=this.enemies.filter(e=>e.hp>0);if(p.y>340)this.state='lost';
 }
 hit(){if(this.immune>0)return;this.immune=1.2;if(--this.hp<=0)this.state='lost';}
}
