export class ArcadeAudio {
 ctx?:AudioContext; enabled=true; music=true; next=0; beat=0;
 async unlock(){try{this.ctx??=new AudioContext();await this.ctx.resume();this.next=this.ctx.currentTime;}catch{}}
 tone(freq:number,duration:number,volume:number,type:OscillatorType='square',end=freq,when?:number){const c=this.ctx;if(!c||!this.enabled||c.state!=='running')return;const t=when??c.currentTime,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+duration);g.gain.setValueAtTime(volume,t);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+duration);}
 tick(){const c=this.ctx;if(!c||!this.enabled||!this.music||c.state!=='running')return;if(this.next<c.currentTime-.2)this.next=c.currentTime;const melody=[64,67,69,64,62,67,71,67,60,64,67,72,62,65,69,71];while(this.next<c.currentTime+.06){const i=this.beat++%16;this.tone(440*2**((melody[i]-69)/12),.12,.018,'triangle',440*2**((melody[i]-69)/12),this.next);if(i%2===0){const f=[110,98,130.81,146.83][Math.floor(i/4)];this.tone(f,.16,.025,'triangle',f,this.next);}this.next+=.16;}}
 shot(){this.tone(260,.07,.035,'square',75);}
 hit(){this.tone(110,.18,.06,'sawtooth',35);}
 boom(){this.tone(75,.28,.065,'triangle',25);}
 jump(){this.tone(160,.09,.025,'triangle',380);}
}
