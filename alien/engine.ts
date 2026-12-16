export type Input = {x:number;y:number;jump:boolean;fire:boolean};
export type Rect = {x:number;y:number;w:number;h:number};
export type Actor = Rect & {vx:number;vy:number;grounded:boolean;facing:number};
export const overlap=(a:Rect,b:Rect)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
export const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export function move(a:Actor,i:Input,terrain:Rect[],dt:number){
 dt=clamp(dt,0,1/30);
 a.vx=i.x*155;
 if(i.x)a.facing=Math.sign(i.x);
 if(i.jump&&a.grounded){a.vy=-310;a.grounded=false;}
 a.vy=Math.min(420,a.vy+850*dt);
 a.x+=a.vx*dt;
 for(const p of terrain)if(overlap(a,p)){if(a.vx>0)a.x=p.x-a.w;else if(a.vx<0)a.x=p.x+p.w;}
 a.y+=a.vy*dt;a.grounded=false;
 for(const p of terrain)if(overlap(a,p)){if(a.vy>=0){a.y=p.y-a.h;a.grounded=true;a.vy=0;}else a.y=p.y+p.h;a.vy=0;}
}
export function aim(i:Input,facing:number){const x=Math.sign(i.x),y=Math.sign(i.y);const n=Math.hypot(x,y);return n?{x:x/n,y:y/n}:{x:facing,y:0};}
export function camera(x:number,width:number,world:number){return clamp(x-width*.35,0,Math.max(0,world-width));}
export const jungle:Rect[]=[{x:0,y:235,w:520,h:100},{x:520,y:255,w:350,h:80},{x:870,y:220,w:480,h:115},{x:1350,y:245,w:650,h:90},{x:2000,y:225,w:800,h:110},{x:330,y:175,w:100,h:12},{x:650,y:190,w:120,h:12},{x:1120,y:155,w:130,h:12}];
