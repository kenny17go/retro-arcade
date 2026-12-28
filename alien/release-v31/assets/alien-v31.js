var fe=Object.defineProperty;var he=(t,i,f)=>i in t?fe(t,i,{enumerable:!0,configurable:!0,writable:!0,value:f}):t[i]=f;var g=(t,i,f)=>he(t,typeof i!="symbol"?i+"":i,f);(function(){const i=document.createElement("link").relList;if(i&&i.supports&&i.supports("modulepreload"))return;for(const o of document.querySelectorAll('link[rel="modulepreload"]'))l(o);new MutationObserver(o=>{for(const h of o)if(h.type==="childList")for(const u of h.addedNodes)u.tagName==="LINK"&&u.rel==="modulepreload"&&l(u)}).observe(document,{childList:!0,subtree:!0});function f(o){const h={};return o.integrity&&(h.integrity=o.integrity),o.referrerPolicy&&(h.referrerPolicy=o.referrerPolicy),o.crossOrigin==="use-credentials"?h.credentials="include":o.crossOrigin==="anonymous"?h.credentials="omit":h.credentials="same-origin",h}function l(o){if(o.ep)return;o.ep=!0;const h=f(o);fetch(o.href,h)}})();const playerHitbox=p=>({x:p.x+4,y:p.y+(p.h<20?2:4),w:p.w-8,h:p.h-(p.h<20?4:8)});const S=(t,i)=>t.x<i.x+i.w&&t.x+t.w>i.x&&t.y<i.y+i.h&&t.y+t.h>i.y,B=(t,i,f)=>Math.max(i,Math.min(f,t));function le(t,i,f,l){l=B(l,0,1/30),t.vx=i.x*(t.h<20?72:t.grounded?185:190),i.x&&(t.facing=Math.sign(i.x)),i.jump&&t.grounded&&(t.vy=-330,t.grounded=!1),t.vy=Math.min(420,t.vy+850*l),t.x+=t.vx*l;for(const o of f)S(t,o)&&(t.vx>0?t.x=o.x-t.w:t.vx<0&&(t.x=o.x+o.w));t.y+=t.vy*l,t.grounded=!1;for(const o of f)S(t,o)&&(t.vy>=0?(t.y=o.y-t.h,t.grounded=!0,t.vy=0):t.y=o.y+o.h,t.vy=0)}function de(t,i){const f=Math.sign(t.x),l=Math.sign(t.y),o=Math.hypot(f,l);return o?{x:f/o,y:l/o}:{x:i,y:0}}function ue(t,i,f){return B(t-i*.35,0,Math.max(0,f-i))}const J=[{x:0,y:235,w:520,h:100},{x:520,y:255,w:350,h:80},{x:870,y:220,w:480,h:115},{x:1350,y:245,w:650,h:90},{x:2e3,y:225,w:800,h:110},{x:330,y:175,w:100,h:12},{x:650,y:190,w:120,h:12},{x:1120,y:155,w:130,h:12}],Z=[{name:"翡翠叢林",sky:"#789b83",ground:"#493c32",grass:"#9bad54",terrain:J},{name:"瀑布峽谷",sky:"#608fa0",ground:"#42545c",grass:"#80c1c7"},{name:"敵軍前哨",sky:"#8a8d85",ground:"#555952",grass:"#a7b0a1"},{name:"地下洞窟",sky:"#45445c",ground:"#3b3547",grass:"#8b779e"},{name:"冰封山脈",sky:"#a0c3d4",ground:"#6a879a",grass:"#d6eef3"},{name:"沙漠要塞",sky:"#c8a77c",ground:"#8d6542",grass:"#e2c184"},{name:"機械工廠",sky:"#666d78",ground:"#424951",grass:"#b2a477"},{name:"能源基地",sky:"#354b68",ground:"#364052",grass:"#56c7cc"},{name:"異星巢穴",sky:"#65516e",ground:"#513a59",grass:"#bc78a1"},{name:"異星核心",sky:"#3f394e",ground:"#3c3548",grass:"#e16d8a"}];function ye(t){if(t===0)return J;const i=[];for(let f=0;f<7;f++){const l=225+Math.round(Math.sin(f*1.6+t)*22);i.push({x:f*400,y:l,w:400,h:350-l}),f>0&&f<6&&i.push({x:f*400+100,y:l-48-t%3*6,w:100+t%3*15,h:12})}return i}const X={N:"#fff2ae",M:"#e6b94c",S:"#ff9354",L:"#65e7ff",F:"#ff6841",R:"#a7d77c"};class Q{constructor(i=1,f=0,l=!1){g(this,"player",{x:50,y:190,w:18,h:32,vx:0,vy:0,grounded:!1,facing:1});g(this,"moving",[]);g(this,"terrain");g(this,"clock",0);g(this,"iceSpeed",0);g(this,"hazards",[]);g(this,"enemies",[]);g(this,"effects",[]);g(this,"weapon","N");g(this,"pickups",[]);g(this,"shots",[]);g(this,"hp",5);g(this,"score",0);g(this,"cool",0);g(this,"immune",0);g(this,"scroll",0);g(this,"state","playing");if(this.difficulty=i,this.stage=f,this.invincible=l,this.terrain=ye(f).map(o=>({...o})),[3,5,7,8,9].includes(f))for(const[o,h]of[720,1160,1640,2110].entries()){const u=this.terrain.find(e=>e.h>=70&&h>=e.x&&h<e.x+e.w);u&&this.hazards.push({x:h,y:u.y-12,w:f===7?18:48,h:12,phase:o*.7})}if(f===1||f===6)for(const[o,h]of this.terrain.filter(u=>u.h===12).entries())this.moving.push({rect:h,origin:f===1?h.y:h.x,axis:f===1?"y":"x",phase:o*.8});this.player.y=this.terrain[0].y-32,this.enemies=Array.from({length:10+f},(o,h)=>{const u=300+h*(2200/(10+f))+(f>=2&&h>0?(h%3===1?12:h%3===2?-12:0):0),e=this.terrain.find(s=>s.h>=70&&u>=s.x&&u<s.x+s.w)||this.terrain[0];return{x:u,y:e.y-30,w:20,h:30,hp:3,cool:1+h%3,boss:!1}}),this.hp=[8,5,4,3][i]??5;this.immune=0.8;this.fireGate=0;this.jumpHeld=false;this.jumpBuffer=0;this.fx={hit:0,kill:0,boss:0,pickup:0};for(const[o,h]of this.enemies.entries()){h.hp=[2,3,4,5][i]??3;const u=["rifle","runner","heavy","turret","drone"];h.kind=u[o%Math.min(5,2+f)],h.kind==="heavy"&&(h.hp+=3),h.kind==="turret"&&(h.y+=12,h.h=18,h.hp+=1),h.kind==="drone"&&(h.y-=65,h.h=18,h.baseY=h.y)}this.enemies.push({x:2540,y:this.terrain.find(o=>o.h>=70&&2540>=o.x&&2540<o.x+o.w).y-70,w:90,h:70,hp:[30,45,60,75][i]??45,cool:1,boss:!0})}step(i,f,l=480){if(this.state!=="playing")return;f=B(f,0,1/30);const o=this.player,h=i.y>0&&o.grounded&&!i.jump?12:32;if(h!==o.h){const e={...o,y:o.y+o.h-h,h};this.terrain.some(s=>S(e,s))||(o.y=e.y,o.h=h)}this.clock+=f;for(const e of this.enemies){e.flash=Math.max(0,(e.flash||0)-f);e.muzzle=Math.max(0,(e.muzzle||0)-f);e.animMove=false}o.flash=Math.max(0,(o.flash||0)-f);for(const e of this.moving){const s=e.rect,n=s[e.axis],c=o.grounded&&Math.abs(o.y+o.h-s.y)<2&&o.x+o.w>s.x&&o.x<s.x+s.w;s[e.axis]=e.origin+Math.sin(this.clock*1.2+e.phase)*(e.axis==="y"?14:35),c&&(o[e.axis]+=s[e.axis]-n)}this.jumpBuffer=Math.max(0,this.jumpBuffer-f);if(i.jump&&!this.jumpHeld)this.jumpBuffer=.13;this.jumpHeld=i.jump;let u={...i,jump:this.jumpBuffer>0&&o.grounded};if(u.jump)this.jumpBuffer=0;this.fireGate=Math.max(0,this.fireGate-f);this.stage===4&&(this.iceSpeed+=(i.x-this.iceSpeed)*Math.min(1,f*(i.x?9:2.5)),u={...u,x:this.iceSpeed}),le(o,u,this.terrain,f);for(const e of this.hazards)this.hazardActive(e.phase)&&S(playerHitbox(o),e)&&this.hit();o.aim=de(o.grounded&&i.y>0?{...i,y:0}:i,o.facing);if(o.x=B(o.x,0,2780),this.scroll=ue(o.x,l,2800),this.effects=this.effects.filter(e=>(e.life-=f)>0),this.cool-=f,this.immune=Math.max(0,this.immune-f),i.fire&&this.cool<=0){const e=o.aim,s=Math.atan2(e.y,e.x),n=this.weapon,c=n==="S"?[-.32,-.16,0,.16,.32]:n==="F"?[-.15,0,.15]:[0],a=n==="L"?620:n==="R"?245:n==="F"?210:360;for(const x of c){const p=Math.cos(s+x),m=Math.sin(s+x);this.shots.push({x:o.x+9+p*11,y:o.y+(o.h<20?5:11)+m*10,w:n==="L"?12:n==="R"?8:5,h:n==="F"?7:4,vx:p*a,vy:m*a,hostile:!1,weapon:n,ttl:n==="F"?.32:2,hits:new Set})}this.cool={N:.12,M:.075,S:.23,L:.25,F:.12,R:.55}[n];o.flash=.07}this.pickups=this.pickups.filter(e=>S(o,e)?(this.weapon=e.weapon,this.fx.pickup++ ,!1):!0);for(const e of this.enemies)if(e.x+e.w<this.scroll+5||e.x>this.scroll+l-12){e.warn=0;e.visibleSince=null;e.cool=Math.max(e.cool,.65)}else{if(e.visibleSince==null){e.visibleSince=this.clock;if(this.stage>=2&&!e.boss&&e.kind==="heavy")e.cool=Math.max(e.cool,.85)}if(e.kind==="drone")e.clock=(e.clock??0)+f,e.y=(e.baseY??e.y)+Math.sin(e.clock*2)*15;else if(!e.boss&&e.kind!=="turret"&&!(e.warn>0)){e.origin??(e.origin=e.x),e.dir??(e.dir=1);const s=Math.abs(e.x-o.x)<145?Math.sign(o.x-e.x):e.dir,n=e.x+s*(e.kind==="runner"?70:e.kind==="heavy"?16:32)*f,c={x:n,y:e.y+e.h,w:e.w,h:3};Math.abs(n-e.origin)<85&&this.terrain.some(a=>S(c,a))&&!this.terrain.some(a=>S({...e,x:n},a))?(e.x=n,e.animMove=true):e.dir=-e.dir}// Visible enemies telegraph a fixed aim before releasing a bounded volley.
const diff=this.difficulty, dist=Math.abs(e.x+e.w/2-o.x-9), limit=[3,5,8,12][diff], warning=[.85,.65,.48,.36][diff];
e.cool-=f;
if(e.warn>0){
 e.warn-=f;
 if(e.warn<=0){
  const phase=e.boss?this.bossPhase(e.hp):1, speed=[58,75,110,145][diff], a=e.aimAngle;
  const base=e.kind==="heavy"?[-.18,0,.18]:phase===3?[-.44,-.22,0,.22,.44]:phase===2?[-.23,0,.23]:[0];
  const pattern=e.boss&&this.stage>0?this.bossPattern(phase,e):base;
  const cap=limit+(e.boss?3:0), active=this.shots.filter(k=>k.hostile).length;
  const angles=[...pattern].sort((a,b)=>Math.abs(a)-Math.abs(b)).slice(0,Math.max(0,cap-active));
  if(angles.length)e.muzzle=.1;for(const k of angles)this.shots.push({x:e.x+e.w/2+Math.cos(a+k)*(e.boss?18:9),y:e.y+(e.boss?29:e.kind==="turret"?6:11),w:4,h:4,vx:Math.cos(a+k)*speed,vy:Math.sin(a+k)*speed,hostile:true,ttl:5});
  e.cool=(e.boss?1.7:e.kind==="runner"?3.2:e.kind==="turret"?2.3:e.kind==="drone"?2.5:e.kind==="heavy"?3.1:2.6)*[1.3,1,.82,.68][diff];
  this.fireGate=[.45,.34,.24,.16][diff];
 }
}else if(e.cool<=0&&dist>(e.boss?65:48)&&this.fireGate<=0&&this.enemies.filter(k=>k.warn>0).length<(diff<2?1:2)&&this.shots.filter(k=>k.hostile).length<limit){
 const sy=e.y+(e.boss?29:e.kind==="turret"?6:11);
 const targetY=o.y+(o.h<20?5:11);
 e.aimAngle=!e.boss&&e.kind!=="drone"&&Math.abs(targetY-sy)<23? (o.x<e.x?Math.PI:0):Math.atan2(targetY-sy,o.x+9-e.x-e.w/2);
 e.warn=warning+(e.boss?.15:0);this.fireGate=.12;
}
S(o,e)&&this.hit()}if(this.shots=this.shots.filter(e=>{var s;if(e.x+=e.vx*f,e.y+=e.vy*f,e.ttl!==void 0&&(e.ttl-=f)<=0||e.x<0||e.x>2800||e.y<0||e.y>340||this.terrain.some(n=>S(e,n)))return!1;if(e.hostile){if(S(e,playerHitbox(o)))return this.hit(),!1}else{const n=this.enemies.find(c=>{var a;return c.hp>0&&!((a=e.hits)!=null&&a.has(c))&&S(e,c)});if(n){if(this.effects.push({x:e.x,y:e.y,life:.18,max:.18,kind:"spark",weapon:e.weapon}),n.flash=.085,this.fx.hit++,(s=e.hits)==null||s.add(n),n.hp-=e.weapon==="R"?5:e.weapon==="L"||e.weapon==="F"?2:1,n.hp<=0){if(this.effects.push({x:n.x+n.w/2,y:n.y+n.h/2,life:n.boss?1.05:.5,max:n.boss?1.05:.5,kind:n.boss?"boss":"burst"}),this.fx.kill++,n.boss&&this.fx.boss++,this.score+=n.boss?2e3:100,n.boss)this.state="won";else if(this.score%200===0){const c=["M","S","L","F","R"],a=this.terrain.find(x=>x.h>=70&&n.x>=x.x&&n.x<x.x+x.w);this.pickups.push({x:n.x,y:n.kind==="drone"&&a?a.y-14:n.y+n.h-14,w:14,h:14,weapon:c[(this.score/200-1)%c.length]})}}if(e.weapon==="R"){for(const c of this.enemies)c!==n&&c.hp>0&&Math.hypot(c.x-n.x,c.y-n.y)<48&&(c.hp=Math.max(1,c.hp-2));this.effects.push({x:e.x,y:e.y,life:.4,max:.4,kind:"burst"})}return e.weapon==="L"}}return!0}),this.enemies=this.enemies.filter(e=>e.hp>0),o.y>340)if(this.invincible){const e=this.terrain.find(s=>s.h>=70&&o.x>=s.x&&o.x<s.x+s.w)||this.terrain[0];o.x=Math.max(e.x+2,Math.min(o.x,e.x+e.w-o.w-2)),o.y=e.y-o.h,o.vy=0}else this.state="lost"}hazardActive(i){return(this.clock+i)%3>=1.4}bossPattern(i,f){f.clock=(f.clock??0)+1;const l=f.clock;switch(this.stage){case 1:return[Math.sin(l*.8)*.55,Math.sin(l*.8)*.55+.16];case 2:return Array.from({length:i+2},(o,h)=>(h-(i+1)/2)*.22);case 3:return l%2?[0,.35,-.35]:[.65,-.65];case 4:return[-.5,-.25,0,.25,.5].slice(0,i+2);case 5:return l%3===0?[-.5,0,.5]:[0];case 6:return[Math.sin(l)*.7,Math.sin(l)*.7+.25,Math.sin(l)*.7-.25];case 7:return Array.from({length:i+3},(o,h)=>(h-(i+2)/2)*.28);case 8:return l%2?[-.65,-.3,.3,.65]:[0];case 9:return l%3===0?Array.from({length:8},(o,h)=>h*Math.PI/4):Array.from({length:i+3},(o,h)=>(h-(i+2)/2)*.22);default:return[0]}}bossPhase(i){const f=i/([30,45,60,75][this.difficulty]??45);return f>2/3?1:f>1/3?2:3}hit(){this.immune>0||(this.immune=1.8,!this.invincible&&(this.weapon="N",--this.hp<=0&&(this.state="lost")))}}class pe{constructor(){g(this,"ctx");g(this,"enabled",!0);g(this,"music",!0);g(this,"next",0);g(this,"beat",0)}async unlock(){try{this.ctx??(this.ctx=new AudioContext),await this.ctx.resume(),this.next=this.ctx.currentTime}catch{}}tone(i,f,l,o="square",h=i,u){const e=this.ctx;if(!e||!this.enabled||e.state!=="running")return;const s=u??e.currentTime,n=e.createOscillator(),c=e.createGain();n.type=o,n.frequency.setValueAtTime(i,s),n.frequency.exponentialRampToValueAtTime(Math.max(20,h),s+f),c.gain.setValueAtTime(l,s),c.gain.exponentialRampToValueAtTime(1e-4,s+f),n.connect(c),c.connect(e.destination),n.start(s),n.stop(s+f)}tick(){const i=this.ctx;if(!i||!this.enabled||!this.music||i.state!=="running")return;this.next<i.currentTime-.2&&(this.next=i.currentTime);const f=[64,67,69,64,62,67,71,67,60,64,67,72,62,65,69,71];for(;this.next<i.currentTime+.06;){const l=this.beat++%16;if(this.tone(440*2**((f[l]-69)/12),.12,.018,"triangle",440*2**((f[l]-69)/12),this.next),l%2===0){const o=[110,98,130.81,146.83][Math.floor(l/4)];this.tone(o,.16,.025,"triangle",o,this.next)}this.next+=.16}}shot(w){const a={N:[260,.055,85],M:[420,.035,120],S:[190,.09,55],L:[750,.1,180],F:[150,.065,60],R:[105,.16,45]}[w]||[260,.055,85];this.tone(a[0],a[1],.032,w==="L"?"sine":"square",a[2]);if(w==="S"||w==="R")this.noise(.09,.022)}noise(duration,volume){const c=this.ctx;if(!c||!this.enabled||c.state!=="running")return;try{const buf=c.createBuffer(1,Math.ceil(c.sampleRate*duration),c.sampleRate),a=buf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*(1-i/a.length)**2;const src=c.createBufferSource(),gain=c.createGain(),filter=c.createBiquadFilter();src.buffer=buf;gain.gain.value=volume;filter.type="lowpass";filter.frequency.value=2400;src.connect(filter);filter.connect(gain);gain.connect(c.destination);src.start()}catch{}}impact(){this.tone(620,.035,.016,"triangle",185)}pickup(){this.tone(660,.12,.024,"triangle",1120)}hit(){this.tone(110,.18,.06,"sawtooth",35)}boom(boss=false){this.noise(boss?.48:.22,boss?.055:.045);this.tone(75,boss?.42:.24,.04,"triangle",25)}jump(){this.tone(160,.09,.025,"triangle",380)}}const b=t=>document.getElementById(t),P=b("board"),y=P.getContext("2d"),j=new pe;let d=new Q,E=!1,O=!1,Y=0;const A=new Set;let z=0,q=0,G=!1,K=!1;const activePointers={pad:null,fire:null,jump:null};function D(){A.clear();z=q=0;G=K=false;for(const id of Object.keys(activePointers)){const pointer=activePointers[id];activePointers[id]=null;const el=b(id);el?.classList.remove("pressed");if(pointer!==null&&el?.hasPointerCapture?.(pointer)){try{el.releasePointerCapture(pointer)}catch{}}}}const $={best:0,unlocked:[0,0,0,0],wins:0,difficulty:1,mode:"free",sound:!0,music:!0};let v={...$};try{v={...$,...JSON.parse(localStorage.getItem("alien-strike-save")||"{}")}}catch{}const T=t=>b(t),F=t=>b(t);const controlSizes=["standard","large","xl"];let controlSize="large";try{const value=localStorage.getItem("alien-strike-control-size");if(controlSizes.includes(value))controlSize=value}catch{}function setControlSize(value){controlSize=controlSizes.includes(value)?value:"large";b("game").dataset.controlSize=controlSize;for(const id of ["controlSize","pauseControlSize"])b(id).value=controlSize;try{localStorage.setItem("alien-strike-control-size",controlSize)}catch{}}setControlSize(controlSize);for(const id of ["controlSize","pauseControlSize"])b(id).addEventListener("change",e=>{setControlSize(e.target.value);D()});function ee(){try{localStorage.setItem("alien-strike-save",JSON.stringify(v))}catch{}}function _(){var i;const t=v.unlocked[Number(T("difficulty").value)]||0;for(const f of Array.from(T("stage").options))f.disabled=T("mode").value==="career"&&!F("invincible").checked&&Number(f.value)>t;(i=T("stage").selectedOptions[0])!=null&&i.disabled&&(T("stage").value=String(t)),b("best").textContent="BEST "+String(v.best).padStart(6,"0"),b("records").textContent="正式過關次數 "+v.wins+" · 生涯已解鎖第 "+(t+1)+" 關"}T("difficulty").value=String(v.difficulty);T("mode").value=v.mode;F("sound").checked=v.sound;F("music").checked=v.music;for(const t of["difficulty","mode","invincible","sound","music"])b(t).addEventListener("change",()=>{v.difficulty=Number(T("difficulty").value),v.mode=T("mode").value,v.sound=F("sound").checked,v.music=F("music").checked,ee(),_()});_();function xe(){d.invincible||(v.best=Math.max(v.best,d.score),d.state==="won"&&(v.wins++,T("mode").value==="career"&&(v.unlocked[d.difficulty]=Math.max(v.unlocked[d.difficulty]||0,Math.min(9,d.stage+1)))),ee(),_())}function V(t=Number(b("stage").value)){j.enabled=b("sound").checked,j.music=b("music").checked,j.unlock(),d=new Q(Number(b("difficulty").value),t,b("invincible").checked),E=!0,O=!1,D(),b("home").hidden=!0,b("game").hidden=!1,b("result").hidden=!0,b("pauseSizeRow").hidden=!0}function te(){d.state==="playing"&&(b("retry").textContent="繼續",O=!0,D(),b("message").textContent="暫停",b("pauseSizeRow").hidden=!1,b("result").hidden=!1)}b("go").onclick=()=>V();b("pause").onclick=te;b("retry").onclick=()=>{d.state==="playing"?(O=!1,b("result").hidden=!0):d.state==="won"&&d.stage<9?V(d.stage+1):d.state==="won"&&d.stage===9?(E=!1,b("game").hidden=!0,b("home").hidden=!1):V(d.stage)};b("back").onclick=()=>{E=!1,D(),b("game").hidden=!0,b("home").hidden=!1};addEventListener("keydown",t=>{E&&["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","KeyZ","KeyX","Space"].includes(t.code)&&(t.preventDefault(),A.add(t.code))});addEventListener("keyup",t=>A.delete(t.code));addEventListener("blur",D);document.addEventListener("visibilitychange",()=>{document.hidden&&E&&te()});// Independent pointer capture per control. Releasing one finger never releases another.
const L=b("pad");function ne(t){const i=L.getBoundingClientRect(),f=(t.clientX-i.left-i.width/2)/(i.width/2),l=(t.clientY-i.top-i.height/2)/(i.height/2);if(Math.hypot(f,l)<.20){z=q=0;return}const a=Math.round(Math.atan2(l,f)/(Math.PI/4))*Math.PI/4;z=Math.round(Math.cos(a));q=Math.round(Math.sin(a))}
function releaseControl(id,pointer){if(activePointers[id]!==pointer)return;activePointers[id]=null;if(id==="pad"){z=q=0}else if(id==="fire"){G=false}else{K=false}b(id).classList.remove("pressed")}
for(const id of Object.keys(activePointers)){const el=b(id);
 el.addEventListener("pointerdown",event=>{if(!E||O||event.button!==0||activePointers[id]!==null)return;event.preventDefault();activePointers[id]=event.pointerId;try{el.setPointerCapture(event.pointerId)}catch{}if(id==="pad")ne(event);else if(id==="fire")G=true;else K=true;el.classList.add("pressed")});
 el.addEventListener("pointermove",event=>{if(activePointers[id]!==event.pointerId)return;if(event.pointerType==="mouse"&&!event.buttons){releaseControl(id,event.pointerId);return}if(id==="pad")ne(event)});
 el.addEventListener("lostpointercapture",event=>releaseControl(id,event.pointerId));
}
function releasePointer(event){for(const id of Object.keys(activePointers))releaseControl(id,event.pointerId)}
window.addEventListener("pointerup",releasePointer,true);window.addEventListener("pointercancel",releasePointer,true);window.addEventListener("pagehide",D);
const orientationQuery=matchMedia("(orientation: landscape)");if(orientationQuery.addEventListener)orientationQuery.addEventListener("change",D);else orientationQuery.addListener(D);
window.addEventListener("orientationchange",D);
b("game").addEventListener("contextmenu",t=>t.preventDefault());function r(t,i,f,l,o){y.fillStyle=o,y.fillRect(Math.round(t),Math.round(i),f,l)}function me(){const t=b("game").getBoundingClientRect();if(t.height>0){const i=t.width<t.height?480:Math.round(270*t.width/t.height);P.width!==i&&(P.width=i)}}// Original pixel-art combat sprites for Alien Strike. No external character sprites.
function pixelLine(x1,y1,x2,y2,w,color){const steps=Math.max(1,Math.ceil(Math.max(Math.abs(x2-x1),Math.abs(y2-y1))));for(let i=0;i<=steps;i++){const k=i/steps;r(x1+(x2-x1)*k-w/2,y1+(y2-y1)*k-w/2,w,w,color)}}
function drawTrooper(x,top,height,face,kind,move,aim,flash,clock,air){
 const enemy=kind!=="hero",heavy=kind==="heavy",alien=kind==="alien",runner=kind==="runner";
 const ink="#142025",shadow=alien?"#343053":enemy?"#60362c":"#283e4c",main=alien?"#9557a1":enemy?(heavy?"#7b6751":runner?"#bc7b37":"#a75240"):"#72947b",light=alien?"#d29abf":enemy?"#dfab73":"#c6cf9f",skin=alien?"#b58db7":enemy?"#d7a17c":"#e6bb8e",visor=enemy?"#ff784b":"#70e4e5";
 const prone=height<20, feet=top+height, cx=x+9, phase=Math.floor(clock*13)%8;
 y.save();y.translate(Math.round(cx),Math.round(feet));y.scale(face,1);
 const box=(a,b,c,e,col)=>r(a,b,c,e,col);
 const limb=(a,b,c,e,g,h,col)=>{pixelLine(a,b,c,e,5,ink);pixelLine(c,e,g,h,5,ink);pixelLine(a,b,c,e,3,col);pixelLine(c,e,g,h,3,col)};
 const gun=(gx,gy,ax,ay)=>{let magnitude=Math.hypot(ax,ay)||1;ax/=magnitude;ay/=magnitude;
  pixelLine(gx-3*ax,gy-3*ay,gx+11*ax,gy+11*ay,4,ink);
  pixelLine(gx,gy,gx+7*ax,gy+7*ay,3,"#52666a");
  pixelLine(gx+3*ax,gy+3*ay,gx+10*ax,gy+10*ay,1,"#a5b6b5");pixelLine(gx+10*ax,gy+10*ay,gx+13*ax,gy+13*ay,2,"#394b50");
  box(gx-2,gy+1,4,3,shadow);
  if(flash){const mx=gx+15*ax,my=gy+15*ay;box(mx-3,my-3,7,7,"#f18e3c");pixelLine(mx-ay*5,my+ax*5,mx+ay*5,my-ax*5,1,"#eeb45d");pixelLine(mx,my,mx+ax*7,my+ay*7,2,"#fff6b5");box(mx-2,my-2,4,4,"#fff6b5")}
 };
 if(prone){
  box(-14,-7,27,6,ink);box(-13,-6,12,4,shadow);box(-4,-10,12,8,main);box(-3,-10,9,2,light);
  box(5,-12,6,2,ink);box(3,-10,10,5,ink);box(4,-11,7,4,main);box(5,-11,5,1,light);box(8,-7,5,3,skin);box(11,-7,1,1,ink);
  box(-15,-5,6,5,ink);box(-13,-4,5,2,"#718177");gun(8,-6,1,0);
 }else{
  const stride=move&&!air?[-6,-4,0,4,6,4,0,-4][phase]:0, lift=air?5:move?Math.max(0,Math.round(Math.sin(phase*Math.PI/4)*3)):0, bob=move&&!air?phase%4===0?1:0:0;
  limb(-3,-13,-5-stride*.6,-7-lift,-4-stride,-2-lift,shadow);
  limb(3,-13,5+stride*.6,-7-(air?1:0),3+stride,-2-(air?2:0),enemy?main:"#4c6670");box(4+stride*.6,-8-(air?1:0),3,2,light);
  box(-7-stride,-3-lift,7,3,ink);box(1+stride,-3-(air?2:0),8,3,ink);
  box(-6-stride,-3-lift,4,1,light);box(2+stride,-3-(air?2:0),4,1,light);box(-4-stride,-5-lift,2,2,shadow);box(4+stride,-5-(air?2:0),2,2,shadow);
  box(-7,-24+bob,14,13,ink);box(-6,-23+bob,12,10,main);box(-5,-23+bob,9,2,light);
  box(-5,-19+bob,4,5,shadow);box(0,-19+bob,5,4,light);box(-1,-20+bob,1,5,ink);box(1,-17+bob,2,2,shadow);box(-4,-16+bob,3,2,light);
  box(-8,-22+bob,4,9,shadow);box(-8,-22+bob,3,2,light);box(-5,-13+bob,11,3,ink);box(1,-13+bob,3,2,"#c3aa76");
  if(heavy){box(-10,-23,5,8,ink);box(-9,-22,4,5,light);box(4,-23,6,7,ink);box(5,-22,4,4,light)}
  if(alien){box(-5,-32+bob,11,10,ink);box(-4,-31+bob,9,7,main);box(-3,-31+bob,6,2,light);box(1,-28+bob,5,3,visor);box(1,-25+bob,4,2,skin)}
  else{
   const hb=-32+bob;
   // Stepped helmet, exposed face, nose and chin; distinct from the alien silhouette.
   box(-4,hb,7,2,ink);box(-6,hb+2,11,5,ink);box(-5,hb+1,8,4,enemy?"#765943":"#526859");box(-4,hb+1,5,1,light);
   box(-4,hb+4,9,2,main);box(-2,hb+5,6,4,skin);box(-3,hb+6,2,2,"#bb855c");
   box(0,hb+5,4,1,"#9b6a53");box(2,hb+6,2,1,ink);box(4,hb+7,2,1,skin);box(1,hb+8,4,1,"#b57d60");box(-1,hb+9,4,2,skin);box(-5,hb+6,2,3,shadow);
   box(-5,hb+4,2,1,visor);
  }
  if(alien){box(-8,-31,4,4,light);box(4,-34,3,5,light);box(-4,-24,2,4,skin)}
  let ax=(aim?.x??face)*face,ay=aim?.y??0;if(Math.abs(ax)+Math.abs(ay)<.1)ax=1;
  pixelLine(2,-21+bob,4+ax*5,-20+bob+ay*5,5,ink);pixelLine(2,-21+bob,4+ax*5,-20+bob+ay*5,3,skin);box(1,-22+bob,4,3,main);box(3+ax*5,-21+bob+ay*5,3,3,shadow);
  gun(3+ax*5-(flash?ax*2:0),-20+bob+ay*5-(flash?ay*2:0),ax,ay);
 }y.restore()
}
function drawDrone(x,top,face,alien,clock){y.save();y.translate(Math.round(x+10),Math.round(top+9));y.scale(face,1);const p=(a,b,c,e,col)=>r(a,b,c,e,col);p(-14,-3,28,7,"#19252b");p(-9,-7,18,14,"#26383d");p(-7,-6,14,11,alien?"#8d679c":"#718a8a");p(-5,-6,10,2,alien?"#d5a1c2":"#b0c8ba");p(3,-2,7,4,"#f69552");p(6,-1,3,2,"#fff5b6");p(-16,-4,7,3,"#9dbbb1");p(10,-4,7,3,"#9dbbb1");p(-4,6,8,2,Math.floor(clock*14)%2?"#ffbd63":"#e67e45");y.restore()}


/* Original stage scenery: cached low-resolution tiles, three independent parallax layers.
   Decorative geometry never participates in gameplay collision. */
const stageArt=[
 {sky:["#243844","#536961","#9da58a"],far:"#536b64",mid:"#3d5849",near:"#273e31",hi:"#748461",name:"翡翠叢林"},
 {sky:["#243c51","#557c87","#9fbfc2"],far:"#526d77",mid:"#394e5c",near:"#293e4b",hi:"#7299a5",name:"瀑布峽谷"},
 {sky:["#323943","#626a69","#b3a48b"],far:"#5a6563",mid:"#444f50",near:"#303d42",hi:"#778178",name:"敵軍前哨"},
 {sky:["#161828","#303044","#5f526b"],far:"#3e354b",mid:"#383046",near:"#211f30",hi:"#65526e",name:"地下洞窟"},
 {sky:["#3c536a","#86a8b9","#d1d9d6"],far:"#829cae",mid:"#607b92",near:"#3d596e",hi:"#acc2cb",name:"冰封山脈"},
 {sky:["#4a4147","#9c7861","#d2af78"],far:"#9a795e",mid:"#785b4d",near:"#594a3f",hi:"#b49a72",name:"沙漠要塞"},
 {sky:["#202a38","#454c57","#7d7670"],far:"#4c535b",mid:"#38434d",near:"#222e38",hi:"#7f7c70",name:"機械工廠"},
 {sky:["#141f36","#294764","#577783"],far:"#334c65",mid:"#283b54",near:"#16283b",hi:"#65929d",name:"能源基地"},
 {sky:["#211b35","#4c3b54","#7c586d"],far:"#62485d",mid:"#4a354c",near:"#30263d",hi:"#98687e",name:"異星巢穴"},
 {sky:["#171729","#352b49","#674452"],far:"#504052",mid:"#3c2c42",near:"#252234",hi:"#9e6374",name:"異星核心"}
];
const sceneryCache=new Map(), tileW=640,tileH=270;
function seeded(n){return ((Math.sin(n*127.1+311.7)*43758.5453)%1+1)%1}
function buildScenery(stage,layer){
 const p=stageArt[stage],cv=document.createElement("canvas");cv.width=tileW;cv.height=tileH;const c=cv.getContext("2d");c.imageSmoothingEnabled=false;
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
 const poly=(coords,col)=>{c.fillStyle=col;c.beginPath();c.moveTo(coords[0],coords[1]);for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);c.closePath();c.fill()};
 const hash=n=>seeded(stage*503+layer*67+n);
 const col=[p.far,p.mid,p.near][layer], step=[160,128,80][layer];
 for(let j=-2;j<tileW/step+2;j++){
  const k=((j%Math.round(tileW/step))+Math.round(tileW/step))%Math.round(tileW/step),x=j*step, n=hash(k+1),m=hash(k+19),h=40+Math.floor(n*68),base=layer===0?207:layer===1?224:270;
  if(stage===0){
    if(layer===0){poly([x-85,base,x-24,base-h*.8,x+18,base-h-36,x+62,base-h*.45,x+128,base],col);poly([x+18,base-h-36,x+30,base-h-15,x+54,base-h*.45,x+15,base-h*.6],p.hi)}
    else{let y=24+h*.55;rect(x+18,y,layer===2?12:8,base-y,col);rect(x+20,y+4,2,base-y-4,p.mid);for(let z=0;z<12;z++){let a=x-26+hash(k*20+z)*102,b=y-16+hash(k*31+z)*40;rect(a,b,12+hash(z+k)*24,9+hash(z+3)*12,col);if(z%4===0)rect(a+3,b-2,14,2,p.hi)}if(layer===2){for(let a=0;a<4;a++)rect(x-8+a*11,y+14,2,23+hash(k+a)*29,p.mid);poly([x-10,235,x+4,212,x+16,239,x+29,216,x+43,239,x+43,270,x-10,270],col)}}
  }else if(stage===1){
    let top=35+h*.45;poly([x-45,base,x-45,top+45,x-8,top+22,x+9,top,x+48,top+8,x+70,top+46,x+115,top+57,x+115,base],col);
    for(let z=0;z<7;z++)rect(x-20+z*14,top+25+hash(k*17+z)*100,23,3,p.mid);
    if(layer===1&&k%2===0){rect(x+35,top+20,28,base-top-20,"#638b9b");for(let z=0;z<7;z++)rect(x+36+z*4,top+25,1+(z%2),base-top-26,"#a4c3c7");rect(x+29,base-9,45,5,"#9db6af")}
  }else if(stage===2||stage===6||stage===7){
    let top=base-h-35;rect(x+8,top,step-16,base-top,col);rect(x+5,top-4,step-10,5,p.mid);
    if(stage===2){rect(x+12,top-24,7,26,col);rect(x+10,top-28,31,4,col);for(let z=0;z<4;z++)rect(x+15+z*23,top+18,14,8,p.hi);if(layer===2){rect(x+35,top+43,31,49,p.far);rect(x+39,top+48,23,35,p.mid)}}
    if(stage===6){rect(x+19,top-50,15,53,col);rect(x+16,top-53,21,5,p.hi);rect(x+55,top-21,8,24,col);for(let z=0;z<5;z++){rect(x+14+z*17,top+18,8,27,p.far);rect(x+15+z*17,top+20,2,23,p.hi)}rect(x,top+51,step,7,p.near);for(let z=0;z<step;z+=16)rect(x+z,top+51,6,3,p.hi)}
    if(stage===7){rect(x+16,top-38,12,38,col);rect(x+24,top-42,32,5,p.mid);for(let z=0;z<4;z++){rect(x+17+z*18,top+13,10,49,p.far);rect(x+20+z*18,top+15,3,45,p.hi);rect(x+17+z*18,top+66,10,3,"#457578")}rect(x+6,top+86,step-12,3,p.hi)}
  }else if(stage===3||stage===8||stage===9){
    let top=22+h*.47;poly([x-30,0,x+step+25,0,x+step+10,top,x+step*.72,top-8,x+step*.45,top+24,x+step*.2,top-14,x-30,top],col);
    poly([x-20,270,x-20,base-40,x+11,base-70,x+33,base-43,x+58,base-85,x+step,base-28,x+step,270],col);
    if(stage===3){for(let z=0;z<5;z++){const a=x+hash(k*16+z)*step,b=top+12+hash(z+k)*24;poly([a-4,b-8,a+5,b-7,a+1,b+10],p.hi)}if(layer===2){poly([x+12,217,x+19,194,x+25,217,x+33,203,x+41,224],p.hi)}}
    else{for(let z=0;z<5;z++){const a=x+9+z*13,b=top+12+hash(k+z)*22;rect(a,b,3,14,p.hi);rect(a+2,b+9,11,3,p.mid)}if(stage===8){rect(x+19,191,22,32,p.mid);rect(x+22,188,16,34,p.hi);rect(x+25,193,10,23,p.far)}else{rect(x+17,top+49,36,43,p.mid);rect(x+23,top+55,24,30,p.far);rect(x+30,top+61,11,18,p.hi);rect(x+34,top+64,3,12,"#b38b91")}}
  }else if(stage===4||stage===5){
    const peak=base-h-(stage===4?57:15);
    poly([x-70,base,x-23,base-h*.3,x+12,peak+15,x+32,peak,x+72,base-h*.3,x+150,base],col);
    if(stage===4){poly([x+32,peak,x+13,peak+25,x+27,peak+20,x+39,peak+30,x+48,peak+20,x+64,peak+43,x+72,base-h*.3],p.hi);poly([x+34,peak+10,x+48,peak+25,x+60,base-h*.3,x+42,base-h*.4],p.mid)}
    else{for(let z=0;z<4;z++){let a=x-23+z*25,b=base-9-z*5;rect(a,b,42,2,p.hi)}if(layer===2&&k%3===1){rect(x+22,base-75,22,75,col);rect(x+18,base-80,30,6,col);rect(x+26,base-84,14,5,col);rect(x+30,base-64,6,10,p.hi)}}
  }
 }
 return cv
}
function drawStageArt(stage,scroll,width,time){
 const p=stageArt[stage];for(let a=0;a<270;a+=3){const k=a/270,idx=k<.48?0:1,frac=(k-(idx? .48:0))/(idx?.52:.48),rgb=hex=>[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)],v=rgb(p.sky[idx]),w=rgb(p.sky[idx+1]);r(0,a,width,3,"rgb("+v.map((n,j)=>Math.round(n+(w[j]-n)*frac)).join(",")+")")}
 if(!sceneryCache.has(stage))sceneryCache.set(stage,[0,1,2].map(n=>buildScenery(stage,n)));
 const layers=sceneryCache.get(stage);for(let n=0;n<3;n++){const shift=((Math.floor(scroll*[.12,.32,.61][n])%tileW)+tileW)%tileW;for(let x=-shift;x<width;x+=tileW)y.drawImage(layers[n],x,0)}
 // Sparing atmospheric pixels, behind the combat actors.
 y.save();y.globalAlpha=.42;for(let z=0;z<Math.min(32,Math.ceil(width/15));z++){const x=((z*101+Math.floor(time*(stage===4?14:5))-Math.floor(scroll*.13))%(width+24)+width+24)%(width+24)-12,v=25+Math.floor(seeded(z+stage*40)*176);if(stage===4)r(x,(v+time*14)%206,2,2,"#e5f5ff");else if(stage===1)r(x,(v+time*35)%220,1,7,"#badad9");else if(stage===5)r(x,v,7,1,p.hi);else if(stage===7||stage===9)r(x,v,2,2,p.hi);else r(x,v+Math.sin(time+z)*4,2,1,p.hi)}y.restore()
}

/* Boss silhouettes share the original 90×70 collision bounds and attack origins. */
function drawBoss(stage,x,top,phase,time,warn,flash,aim){
 const p=stageArt[stage],ink="#192029",edge=flash?"#ffdfaf":p.hi,steel=p.mid,dark=p.near,core=["#ffcf73","#ff945f","#ff5269"][phase-1],heat=warn>0?Math.floor(time*12)%2:0;
 y.save();y.translate(Math.round(x),Math.round(top));
 const b=(a,c,w,h,col)=>r(a,c,w,h,col);
 const plate=(a,c,w,h)=>{b(a,c,w,h,ink);b(a+2,c+2,w-4,h-4,steel);b(a+3,c+3,w-6,2,edge);b(a+3,c+h-5,w-6,2,dark)};
 const pod=(a,c,w,h)=>{plate(a,c,w,h);b(a+4,c+5,w-8,h-10,dark);b(a+6,c+7,w-12,h-14,heat?"#ffe1a3":core)};
 const tread=(a,c,w)=>{b(a,c,w,17,ink);for(let j=3;j<w-5;j+=10){b(a+j,c+3,8,11,edge);b(a+j+2,c+5,4,7,dark)}b(a+3,c+1,w-6,2,steel)};
 switch(stage){
 case 0: // tracked siege crawler
  tread(1,53,88);plate(10,22,72,34);plate(28,3,44,25);plate(18,30,55,20);pod(34,17,21,19);b(3,27,29,10,ink);b(4,29,27,3,edge);b(5,35,12,2,dark);break;
 case 1: // amphibious twin-turbine
  plate(6,19,79,36);pod(13,6,27,29);pod(50,6,27,29);for(let j=0;j<4;j++){plate(7+j*20,51,16,17);b(11+j*20,65,8,4,core)}b(33,37,24,11,dark);break;
 case 2: // armored fortress
  plate(2,12,86,53);for(let j=0;j<3;j++){plate(5+j*28,2,24,24);pod(9+j*28,7,16,13)}plate(7,43,76,17);for(let j=0;j<6;j++)b(10+j*12,48,8,4,dark);break;
 case 3: // excavator
  tread(19,53,65);plate(22,13,61,42);pod(47,4,27,22);b(1,31,28,24,ink);for(let j=0;j<5;j++){b(3+j*4,28-j*2,4,31+j*2,edge);b(3+j*4,30-j*2,2,27,steel)}break;
 case 4: // arctic armored walker
  plate(15,9,60,38);pod(29,2,32,18);for(let j=0;j<4;j++){let a=5+j*22;plate(a,42,14,22);b(a-3,63,21,6,ink);b(a,63,13,2,edge)}b(20,26,50,7,"#617d96");break;
 case 5: // desert drilling tank
  tread(1,53,88);plate(7,23,76,32);plate(49,3,26,23);b(1,23,38,13,ink);for(let j=0;j<5;j++)b(2+j*6,25,4,9,j%2?edge:steel);pod(34,13,18,20);break;
 case 6: // factory assembly walker
  plate(16,12,58,40);pod(27,3,34,24);for(let j=0;j<3;j++){let a=7+j*29;plate(a,47,19,19);b(a-2,65,23,4,edge)}plate(1,24,17,23);plate(72,24,17,23);break;
 case 7: // energy reactor
  plate(5,11,80,51);for(let j=0;j<5;j++){let a=9+j*15;plate(a,6,10,55);b(a+3,12,4,39,heat?core:"#6b9e9d");b(a+3,15+(Math.floor(time*23+j*8)%32),4,4,"#c9f8ed")}plate(0,58,90,10);break;
 case 8: // alien hive guardian
  for(let j=0;j<5;j++){let a=6+j*17;b(a,8+(j%2)*4,13,53,ink);b(a+2,7+(j%2)*4,9,49,steel);b(a+3,9+(j%2)*4,4,7,edge);b(a+2,55,9,12,dark)}b(13,22,64,29,ink);b(16,25,58,23,steel);b(23,29,44,14,dark);for(let j=0;j<3;j++)b(27+j*13,32,9,6,core);break;
 case 9: // living core
  plate(10,5,70,61);for(let j=0;j<4;j++){let a=8+j*22;pod(a,1,14,18);pod(a,51,14,18)}b(21,15,48,40,ink);b(25,19,40,32,steel);b(29,22,32,26,dark);b(34,25,22,20,heat?"#fff1aa":core);b(38,29,14,12,"#ffd0b2");break;
 }
 // Every boss retains the shared visible cannon and attack origin.
 b(36,24,18,13,ink);b(39,27,12,7,heat?"#fff0c0":core);
 const ax=aim.x,ay=aim.y;pixelLine(45,29,45+ax*22,29+ay*22,7,ink);pixelLine(45,29,45+ax*22,29+ay*22,3,edge);
 if(heat){b(43+ax*22,27+ay*22,5,5,"#fff0c0")}
 y.restore()
}
function drawImpact(e,scroll){const s=1-e.life/e.max,x=e.x-scroll,k=e.y,large=e.kind==="boss",burst=large||e.kind==="burst"||e.max>.2,count=large?36:burst?18:10,rad=(large?48:burst?25:14)*s; y.save();y.globalAlpha=Math.max(0,1-s);
 if(burst){const size=Math.max(2,(1-s)*(large?22:14));for(let j=0;j<(large?5:3);j++){let a=j*2.4,dist=s*(large?23:10);r(x+Math.cos(a)*dist-size/2,k+Math.sin(a)*dist-size/2,size,size,"#e16838");r(x+Math.cos(a)*dist-size/4,k+Math.sin(a)*dist-size/4,size/2,size/2,"#ffe9a2")}}
 for(let j=0;j<count;j++){const a=j*2.399963,rr=rad*(.4+seeded(j+e.x)*.65),sz=burst?(j%3===0?3:2):1;r(x+Math.cos(a)*rr,k+Math.sin(a)*rr+s*s*(burst?12:2),sz,sz,["#fff4bd","#ffb65a","#d76b43","#b7a9a0"][j%4])}
 y.restore()
}
function Se(){const f=d.clock,t=d.scroll+Math.round(Math.sin(f*43)*(d.shake||0)),i=P.width,l=Z[d.stage];drawStageArt(d.stage,t,i,f);for(const e of d.terrain){if(e.x+e.w<t||e.x>t+i)continue;const s=e.x-t,n=e.y,c=[2,6,7,9].includes(d.stage),a=d.stage===4,x=d.stage===5,p=d.stage===8;if(y.save(),y.beginPath(),y.rect(s,n,e.w,e.h),y.clip(),r(s,n,e.w,e.h,c?"#293641":a?"#577b98":x?"#a47845":p?"#47304c":l.ground),c){r(s,n,e.w,4,"#b0b9b5"),r(s,n+4,e.w,3,"#576e79"),r(s,n+7,e.w,3,"#17252e");for(let m=0;m<e.w;m+=32)if(r(s+m+1,n+12,29,Math.max(1,e.h-15),"#394b55"),r(s+m+2,n+13,27,2,"#63747b"),r(s+m+29,n+12,2,e.h,"#17252e"),r(s+m+4,n+16,2,2,"#a9b1a8"),r(s+m+25,n+16,2,2,"#a9b1a8"),m%96===0)for(let k=0;k<24;k+=8)r(s+m+k,n+5,4,3,"#d4a34a")}else{r(s,n,e.w,3,a?"#e4f5ff":x?"#e5bf7a":p?"#ba75b5":l.grass),r(s,n+3,e.w,4,a?"#a1d0e8":x?"#bc9255":p?"#79456e":"#526d39");for(let m=0;m<e.w;m+=12){const k=Math.abs(Math.sin((e.x+m)*12.13)),w=n+9+Math.floor(k*5);r(s+m,w,8,3,a?"#83a9c0":x?"#c89c60":p?"#805078":"#705641"),r(s+m+2,w+3,6,5,a?"#41627f":x?"#805c39":p?"#30243c":"#40362c"),e.h>28&&r(s+m+4,n+23+Math.floor(k*5),7,3,a?"#759cb5":x?"#ba8a4c":p?"#694363":"#85654a")}}if(y.restore(),!c&&!a&&!x&&!p)for(let m=4;m<e.w-4;m+=18)Math.sin((e.x+m)*7)>.2&&(r(s+m,n-4,2,4,"#73934e"),r(s+m-2,n-5,3,2,"#a6b85c"))}for(const e of d.hazards){const s=e.x-t,n=d.hazardActive(e.phase);r(s,e.y+e.h-3,e.w,3,"#28333b");for(let c=0;c<e.w;c+=8)r(s+c,e.y+(n?0:8),5,n?10:2,n?l.grass:"#e6b94c");n&&r(s,e.y+2,e.w,2,"#fff0ae")}for(const e of d.enemies){const x=e.x-t;if(x+e.w<-40||x>i+40)continue;const face=e.x>d.player.x?-1:1,aim={x:Math.cos(e.aimAngle??(face===1?0:Math.PI)),y:Math.sin(e.aimAngle??(face===1?0:Math.PI))};
if(e.boss){drawBoss(d.stage,x,e.y,d.bossPhase(e.hp),f,e.warn,e.flash,aim);r(x,e.y-9,e.w,4,"#25332e");r(x,e.y-9,e.w*e.hp/[30,45,60,75][d.difficulty],4,"#e66b48");y.fillStyle="#fff0bd";y.font="bold 8px monospace";y.fillText(["IRON GUARD","CASCADE","BASTION","CAVERN","FROST","DUNE","FORGE","VOLT","HIVE","CORE"][d.stage]+" · P"+d.bossPhase(e.hp),x,e.y-17)}
else if(e.kind==="drone")drawDrone(x,e.y,face,d.stage>=8,f);
else if(e.kind==="turret"){r(x-2,e.y+14,24,4,"#17242a");r(x+2,e.y+5,16,10,"#52686b");r(x+4,e.y+3,12,6,"#9caea0");pixelLine(x+10,e.y+8,x+10+aim.x*15,e.y+8+aim.y*15,5,"#17242a");pixelLine(x+10,e.y+8,x+10+aim.x*15,e.y+8+aim.y*15,2,"#c6c4a2")}
else drawTrooper(x,e.y,e.h,face,d.stage>=8&&e.kind==="runner"?"alien":e.kind,e.animMove,e.warn>0?aim:{x:face,y:0},e.muzzle>0,f,false);if(e.flash>0){y.save();y.globalAlpha=.65;pixelLine(x+3,e.y+3,x+e.w-3,e.y+3,1,"#fff5c6");r(x+e.w/2-1,e.y+e.h*.43,3,3,"#fff5c6");y.restore()}
if(e.visibleSince!=null&&d.clock-e.visibleSince<.4&&!e.boss){const a=1-(d.clock-e.visibleSince)/.4;y.save();y.globalAlpha=a;r(x+e.w/2-3,e.y-6,6,1,"#edbf7c");r(x+e.w/2-1,e.y-4,2,2,"#edbf7c");y.restore()}if(e.warn>0){const cx=x+e.w/2,cy=e.y-5;r(cx-4,cy-9,8,9,"#20262a");r(cx-1,cy-8,2,5,"#ffca60");r(cx-1,cy-2,2,2,"#fff9cd");const sy=e.y+(e.boss?29:e.kind==="turret"?6:11);for(let k=1;k<=5;k++)r(cx+aim.x*k*5,sy+aim.y*k*5,2,2,"#ffb767")}
}
const u=d.player;if(!d.immune||Math.floor(d.immune*12)%2||d.clock<1)drawTrooper(u.x-t,u.y,u.h,u.facing,"hero",Math.abs(u.vx)>1,u.aim,u.flash>0,f,!u.grounded);
for(const e of d.shots){if(e.x-t < -30||e.x-t>i+30)continue;if(e.weapon==="R"){const s=Math.hypot(e.vx,e.vy)||1;for(let n=1;n<4;n++)r(e.x-t-e.vx/s*n*4,e.y-e.vy/s*n*4,4-n*.5,4-n*.5,n%2?"#ff843d":"#ffd47a")}e.weapon==="L"&&r(e.x-t-4,e.y-2,e.w+8,e.h+4,"#276b83"),e.hostile?(r(e.x-t-1,e.y-1,e.w+2,e.h+2,"#751d43"),r(e.x-t,e.y,e.w,e.h,"#ff5269"),r(e.x-t+1,e.y+1,2,2,"#fffbd4")):(r(e.x-t-2,e.y+1,e.w+3,2,"#e9a743"),r(e.x-t,e.y,e.w,e.h,X[e.weapon||"N"]))}for(const e of d.pickups)r(e.x-t,e.y,e.w,e.h,"#26332d"),r(e.x-t+1,e.y+1,e.w-2,e.h-2,X[e.weapon]),y.fillStyle="#172923",y.font="bold 10px monospace",y.fillText(e.weapon,e.x-t+4,e.y+11);for(const e of d.effects)if(e.x-t>-55&&e.x-t<i+55)drawImpact(e,t);if(d.clock<2.3){const name=stageArt[d.stage].name;y.save();y.globalAlpha=Math.min(1,Math.max(0,(2.3-d.clock)*2));y.fillStyle="#10222dcc";y.fillRect(Math.floor(i/2-65),25,130,24);y.textAlign="center";y.fillStyle="#f6d5a0";y.font="bold 11px sans-serif";y.fillText("STAGE "+String(d.stage+1).padStart(2,"0")+" · "+name,i/2,40);y.restore()}b("hud").textContent="♥ "+d.hp+"　SCORE "+d.score+"　STAGE "+String(d.stage+1).padStart(2,"0")+" · v3.1 · "+d.weapon+(d.invincible?" · 無敵":"")}function ce(t){
 const i=Math.max(0,Math.min((t-Y)/1e3,1/30));Y=t;
 if(E&&!O){
 me();
 if(d.state==="playing"){
  const hp=d.hp,score=d.score,cool=d.cool,ground=d.player.grounded,hit=d.fx.hit,pick=d.fx.pickup,boss=d.fx.boss;
  j.tick();d.step({x:z||Number(A.has("ArrowRight"))-Number(A.has("ArrowLeft")),y:q||Number(A.has("ArrowDown"))-Number(A.has("ArrowUp")),fire:G||A.has("KeyZ"),jump:K||A.has("KeyX")||A.has("Space")},i,P.width);
  if(d.cool>cool)j.shot(d.weapon);if(d.hp<hp){j.hit();if(!matchMedia("(prefers-reduced-motion: reduce)").matches)d.shake=2}if(d.fx.hit>hit)j.impact();if(d.fx.pickup>pick)j.pickup();if(d.score>score){j.boom(d.fx.boss>boss);if(!matchMedia("(prefers-reduced-motion: reduce)").matches)d.shake=d.fx.boss>boss?2.8:1.3}if(ground&&!d.player.grounded&&d.player.vy<0)j.jump();
  if(d.state!=="playing"){d.finishDelay=d.state==="won"?.9:0;D()}
 }else if(d.finishDelay>0){d.finishDelay-=i;d.clock+=i;d.effects=d.effects.filter(e=>(e.life-=i)>0)}
 d.shake=Math.max(0,(d.shake||0)-i*12);Se();
 if(d.state!=="playing"&&!(d.finishDelay>0)){xe();O=true;b("pauseSizeRow").hidden=true;b("message").textContent=d.state==="won"?"任務完成！":"任務失敗";b("retry").textContent=d.state==="won"&&d.stage<9?"下一關":d.state==="won"?"返回首頁":"重試";b("result").hidden=false}
 }
 requestAnimationFrame(ce)
}
requestAnimationFrame(ce);for(const t of["touchstart","touchmove","touchend","gesturestart","gesturechange","gestureend","dblclick"])document.addEventListener(t,i=>{E&&i.cancelable&&!(i.target instanceof Element&&i.target.closest("#result button,#result select,#pause"))&&i.preventDefault()},{passive:!1});for(const[t,i]of[["helpToggle","helpPanel"],["settingsToggle","settingsPanel"]])b(t).onclick=()=>{b(i).hidden=!b(i).hidden};"serviceWorker"in navigator?navigator.serviceWorker.register("./sw.js",{scope:"./",updateViaCache:"none"}).then(async registration=>{const worker=registration.installing||registration.waiting||registration.active;if(!worker)throw Error("worker unavailable");if(worker.state!=="activated")await new Promise((resolve,reject)=>{const check=()=>{if(worker.state==="activated")resolve();else if(worker.state==="redundant")reject(Error("offline cache install failed"))};worker.addEventListener("statechange",check);check()})}).then(()=>{b("offlineStatus").textContent="● 已離線遊玩",b("offlineStatus").style.color="#74e0bf"}).catch(()=>{b("offlineStatus").textContent="● 離線準備失敗，請重新連線"}):b("offlineStatus").textContent="● 此瀏覽器不支援離線快取";
