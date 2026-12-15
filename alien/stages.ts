import {jungle} from './engine';
import type {Rect} from './engine';
export const stages=[
 {name:'翡翠叢林',sky:'#789b83',ground:'#493c32',grass:'#9bad54',terrain:jungle},
 {name:'瀑布峽谷',sky:'#608fa0',ground:'#42545c',grass:'#80c1c7'},
 {name:'敵軍前哨',sky:'#8a8d85',ground:'#555952',grass:'#a7b0a1'},
 {name:'地下洞窟',sky:'#45445c',ground:'#3b3547',grass:'#8b779e'},
 {name:'冰封山脈',sky:'#a0c3d4',ground:'#6a879a',grass:'#d6eef3'},
 {name:'沙漠要塞',sky:'#c8a77c',ground:'#8d6542',grass:'#e2c184'},
 {name:'機械工廠',sky:'#666d78',ground:'#424951',grass:'#b2a477'},
 {name:'能源基地',sky:'#354b68',ground:'#364052',grass:'#56c7cc'},
 {name:'異星巢穴',sky:'#65516e',ground:'#513a59',grass:'#bc78a1'},
 {name:'異星核心',sky:'#3f394e',ground:'#3c3548',grass:'#e16d8a'}
];
export function terrainFor(index:number):Rect[]{if(index===0)return jungle;const out:Rect[]=[];for(let i=0;i<7;i++){const y=225+Math.round(Math.sin(i*1.6+index)*22);out.push({x:i*400,y,w:400,h:350-y});if(i>0&&i<6)out.push({x:i*400+100,y:y-48-(index%3)*6,w:100+(index%3)*15,h:12});}return out;}
