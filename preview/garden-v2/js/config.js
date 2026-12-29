/* ===========================================================
   config.js — 全局配置：網格、UI 布局、植物、殭屍、關卡
   =========================================================== */

const GameClock = { ms: 0, reset(){this.ms=0}, advance(dt){this.ms+=dt*1000}, now(){return this.ms} };
const CFG = {
  COLS: 9,
  ROWS: 5,
  CELL_W: 96,
  CELL_H: 100,
  HUD_W: 108,          // 左側房屋区宽度
  TOP_OFFSET: 96,      // 頂部種子槽高度
  BOTTOM_H: 64,        // 底部進度条区域

  get W() { return this.HUD_W + this.COLS * this.CELL_W; },   // 972
  get H() { return this.TOP_OFFSET + this.ROWS * this.CELL_H + this.BOTTOM_H; }, // 660

  SUN_START: 50,
  SUNBANK_MAX: 9990,

  SKY_SUN_MIN: 6000,
  SKY_SUN_MAX: 10000,

  BITE_DPS: 100,
};

/* ---------------- UI 布局（畫布内 HUD） ---------------- */
const UI = {
  panel:   { x: 4, y: 4, w: 964, h: 86 },      // 頂部木质面板
  sunBox:  { x: 12, y: 8, w: 92, h: 78 },      // 陽光计数器
  seedStart: 112,                              // 種子卡起始 x
  seedMaxW: 78,                                // 種子卡最大宽度
  seedGap: 4,
  seedH: 78,
  seedY: 8,
  shovel:  { w: 54, h: 78 },                   // 鏟子（紧跟種子卡）
  pause:   { w: 42, h: 36 },                   // 暫停按鈕
  progress:{ x: 210, y: 612, w: 700, h: 22 },  // 底部進度条
};

/** 依据本關植物列表计算種子卡矩形（同時供绘制與點擊命中使用） */
function seedRects(plantIds) {
  const n = plantIds.length;
  if (!n) return [];
  const right = CFG.W - 12 - UI.pause.w - 8 - UI.shovel.w - 8;   // 給鏟子和暫停留位
  const avail = right - UI.seedStart;
  const w = Math.min(UI.seedMaxW, Math.floor((avail - UI.seedGap * (n - 1)) / n));
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push({
      id: plantIds[i],
      x: UI.seedStart + i * (w + UI.seedGap),
      y: UI.seedY, w, h: UI.seedH,
    });
  }
  return out;
}

/** 鏟子 / 暫停按鈕矩形 */
function shovelRect(plantIds) {
  const rects = seedRects(plantIds);
  const last = rects.length ? rects[rects.length - 1] : { x: UI.seedStart, w: 0 };
  return { x: last.x + last.w + 10, y: UI.seedY, w: UI.shovel.w, h: UI.shovel.h };
}
function pauseRect() {
  return { x: CFG.W - 12 - UI.pause.w, y: UI.seedY, w: UI.pause.w, h: UI.pause.h };
}
const hitRect = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

/* ---------------- 植物定义 ---------------- */
const PLANTS = {
  sunflower: {
    id: 'sunflower', name: '向日葵', cost: 50, cd: 5000, hp: 300,
    produce: 7000, tags: ['producer'],
    desc: '持續產出陽光，經濟核心',
  },
  peashooter: {
    id: 'peashooter', name: '豌豆射手', cost: 100, cd: 5000, hp: 300,
    damage: 20, rate: 1400, projectile: 'pea', tags: ['shooter'],
    desc: '向本行前方發射豌豆',
  },
  wallnut: {
    id: 'wallnut', name: '堅果牆', cost: 50, cd: 18000, hp: 1600,
    tags: ['blocker'],
    desc: '高血量，用來擋住殭屍',
  },
  snowpea: {
    id: 'snowpea', name: '寒冰射手', cost: 175, cd: 5000, hp: 300,
    damage: 20, rate: 1400, projectile: 'snow', tags: ['shooter', 'slower'],
    desc: '豌豆附帶減速效果',
  },
  repeater: {
    id: 'repeater', name: '雙發射手', cost: 200, cd: 5000, hp: 300,
    damage: 20, rate: 1400, shots: 2, projectile: 'pea', tags: ['shooter'],
    desc: '一次發射兩顆豌豆',
  },
  cherrybomb: {
    id: 'cherrybomb', name: '櫻桃炸彈', cost: 150, cd: 20000, hp: 9999,
    tags: ['instant', 'explode'], blastRadius: 1.6, blastDamage: 1800,
    desc: '引爆 3×3 範圍，秒殺小殭屍',
  },
  jalapeno: {
    id: 'jalapeno', name: '火爆辣椒', cost: 125, cd: 20000, hp: 9999,
    tags: ['instant', 'laneBurn'], burnDamage: 1800,
    desc: '燒盡一整行的殭屍',
  },
  potatomine: {
    id: 'potatomine', name: '馬鈴薯地雷', cost: 25, cd: 18000, hp: 300,
    armTime: 10000, blastDamage: 1800, tags: ['mine'],
    desc: '埋雷 10 秒後引爆碰到的殭屍',
  },
  chomper: {
    id: 'chomper', name: '大嘴花', cost: 150, cd: 8000, hp: 300,
    chewTime: 12000, tags: ['chomper'],
    desc: '吞掉一隻殭屍，咀嚼期間無防備',
  },
};

/* ---------------- 殭屍定义 ---------------- */
const ZOMBIES = {
  basic: {
    id: 'basic', name: '普通殭屍', hp: 200, speed: 14.5,
    damage: 100, attackRate: 800, score: 10,
  },
  cone: {
    id: 'cone', name: '路障殭屍', hp: 560, speed: 14.5,
    damage: 100, attackRate: 800, score: 20, helmet: true,
  },
  bucket: {
    id: 'bucket', name: '鐵桶殭屍', hp: 1300, speed: 14.0,
    damage: 100, attackRate: 800, score: 35, helmet: true,
  },
  pole: {
    id: 'pole', name: '撐竿殭屍', hp: 340, speed: 28,
    damage: 100, attackRate: 800, score: 30, canVault: true,
  },
  newspaper: {
    id: 'newspaper', name: '報紙殭屍', hp: 400, speed: 12,
    damage: 100, attackRate: 800, score: 25, enrage: 2.6,
  },
  screen: {
    id: 'screen', name: '鐵門殭屍', hp: 1100, speed: 12.5,
    damage: 100, attackRate: 800, score: 40, helmet: true,
  },
  football: {
    id: 'football', name: '橄欖球殭屍', hp: 1600, speed: 26,
    damage: 100, attackRate: 700, score: 60, helmet: true,
  },
  dancer: {
    id: 'dancer', name: '舞王殭屍', hp: 500, speed: 17,
    damage: 100, attackRate: 800, score: 45, summon: true,
  },
  gargantuar: {
    id: 'gargantuar', name: '巨人殭屍', hp: 3000, speed: 10,
    damage: 100, attackRate: 900, score: 120, smash: true,
  },
};

/* ---------------- 關卡定义 ---------------- */
/* Original authored scenarios: each wave explicitly specifies enemy type and lane (1–5). */
const ALL_PLANTS = ['sunflower','peashooter','wallnut','snowpea','repeater','cherrybomb','jalapeno','potatomine','chomper'];
const worlds = ['陽光庭院','月光花園','荒野防線','迷霧森林','終極花園'];
const enemyCodes={b:'basic',c:'cone',k:'bucket',p:'pole',n:'newspaper',s:'screen',f:'football',d:'dancer',g:'gargantuar'};
const authored = [
// name, tactical advice, starting sun, first wave seconds, spacing seconds, explicit waves, options
['初芽','先種向日葵，再在來敵路線種射手。',150,28,27,'b2 / b1 / b3 / b2 b3',{rows:[0,1,2],cards:[0,1,2,7]}],
['三路交會','輪流照顧三條戰線，地雷需要預先埋設。',150,25,24,'b1 / b3 b2 / c1 / b2 c3 / c2 b1 b3',{rows:[0,1,2],cards:[0,1,2,7]}],
['寒流','寒冰射手能延長攻擊時間。',175,25,24,'b2 b4 / c2 / c4 b3 / c3 c2 / c4 c3 b2',{rows:[1,2,3],cards:[0,1,2,3,7]}],
['爆裂防線','累積陽光，炸彈可一次清除相鄰路線。',200,26,23,'b1 b4 / c2 b5 / c3 c4 / c2 c3 c4 / k3 b1 b5',{cards:[0,1,2,3,5,7]}],
['雙發試煉','在重裝敵人路線疊加火力。',200,27,25,'b1 b5 / c3 b2 / k3 / c2 c4 / k1 c5 / k3 c2 c4',{cards:[0,1,2,3,4,5,7]}],
['跨欄來客','撐竿敵人會跳過第一株，留第二層防守。',225,25,23,'p2 / b1 c4 / p4 p5 / c3 p2 / k2 p1 p4 / p3 c5',{cards:[0,1,2,3,4,5,7]}],
['怒氣測試','報紙破損後敵人會加速，減速或爆炸較有效。',225,25,22,'b3 n2 / n4 / c1 n5 / n2 n3 / k4 n4 / n1 n5 c3',{cards:[0,1,2,3,4,5,7]}],
['吞食守衛','大嘴花適合單體重裝敵人，咀嚼時需支援。',275,30,25,'c2 / c4 / p1 c5 / k2 c3 / k4 c5 / k3 p1 c2',{cards:[0,1,2,3,4,5,7,8]}],
['火線清掃','火爆辣椒可處理集中在同一行的敵群。',300,30,25,'b1 b2 / c3 c3 / p5 / k2 c2 b2 / c4 c4 c4 / k3 c3 p5',{cards:[0,1,2,3,4,5,6,7,8]}],
['晨光決戰','五路混合攻勢，保留一張緊急清場卡。',275,27,23,'c1 c5 / p2 n4 / k3 c2 / s1 c5 / d4 b2 / f2 k5 / k3 n3 p1'],
['月下農場','無天空陽光，先建立自己的生產線。',250,36,25,'b2 / b4 / c3 / c2 c4 / k3 b2',{rows:[1,2,3],sky:false}],
['星光節約','無天空陽光，用地雷節省前期成本。',250,33,24,'b1 b4 / c2 / p5 / c3 p2 / k4 c1',{sky:false}],
['暗夜快攻','快速敵人由外側突入，優先防守兩翼。',350,35,25,'p1 / b3 p5 / n1 n5 / c2 c4 / k3 p5 / p1 c4',{sky:false}],
['微光護衛','天空陽光較少，把向日葵藏在防線後。',225,27,24,'c3 / c1 b5 / k2 / n4 p3 / c5 k3 / k1 c4',{sky: [12000,17000]}],
['夜半集結','舞王會呼叫鄰路援軍，別忽略兩側。',300,30,23,'b1 b5 / d3 / c2 c4 / d2 d4 / k3 n5 / d3 k1',{sky:false}],
['月影鐵盾','多層火力及一次性植物對付鐵門。',300,32,25,'c1 c3 / s5 / k2 / s3 p4 / k5 s1 / s2 s4',{sky:false}],
['靜夜伏擊','少量資源下，提前安排地雷及攔截。',275,30,23,'p3 / n2 n4 / c1 c5 / p2 p4 / k3 n3 / s1 c5',{sky:false}],
['午夜雙線','密集攻擊集中於兩條路線，節省其他路線支出。',250,28,22,'c2 c4 / k2 / p4 p4 / s2 c4 / k4 k4 / f2 n4',{rows:[1,3],sky:[10000,15000]}],
['流星時刻','稀疏陽光與短波間隔，預留應急資源。',300,30,17,'b3 / c1 c5 / p2 / n4 / k3 / d3 / f5 c1 / s2 p4',{sky:[10000,15000]}],
['月蝕防守','無天降陽光，最後一波重裝敵人。',350,35,24,'c2 c4 / n1 p5 / s3 / d2 k4 / f5 s1 / g3 c2 c4',{sky:false}],
['碎石小徑','碎石格不能種植，改在鄰近空格設防。',250,28,24,'b1 b5 / c2 / k3 / p4 c1 / k2 c5 / s4 c3',{rocks:'34 56 72'}],
['乾涸水渠','前方石塊限制種植位置，保留後方火力。',275,27,23,'c1 c4 / p2 p5 / n3 / k1 k5 / s2 c4 / f3',{rocks:'51 52 53 54 55'}],
['折線陣地','錯開防線缺口，不要只依賴同一列植物。',275,27,23,'b2 n4 / k1 / p5 c3 / s4 / k2 k5 / d3 p1',{rocks:'21 32 43 54 65'}],
['窄口衝鋒','快速敵人沿中央突擊，前後各設一道防線。',325,30,21,'p3 / p3 p2 / n3 / c4 c3 / f3 / p2 p4 / f3 c3',{rocks:'63 73 83'}],
['偏鋒','上方空地較少，下方部署可救援相鄰敵群。',350,30,25,'c1 p2 / k1 / s2 / n3 c4 / k1 k2 / f1 d3',{rocks:'41 51 61 42 62'}],
['流沙補給','補給較慢，善用低價地雷、堅果。',300,31,25,'c5 / n1 p4 / k2 / d3 / s5 k4 / f1 k3',{rocks:'33 53 73',sky:[12000,17000]}],
['鐵甲走廊','重裝敵人由交錯路線出現，集中雙發火力。',300,29,24,'k2 / s4 / k1 c5 / k3 s2 / s4 k5 / f3 k2 s4',{rocks:'62 64 75'}],
['群舞沙丘','舞王援軍可能由兩側進場，中央防線需多層。',300,28,22,'d2 / d4 / n3 c5 / d3 d3 / k1 d4 / f5 d2',{rocks:'33 43 63'}],
['巨影初現','巨人會一擊摧毀植物，遠程輸出較重要。',325,30,25,'c1 c5 / k3 / s2 s4 / f1 / g3 / k5 p2 g4',{rocks:'73 74 75'}],
['荒原合圍','石陣搭配連續混合重裝波次。',400,32,25,'c1 c5 / p2 n4 / s3 / k1 k5 / d2 d4 / f2 c4 / g3 s1 p5',{rocks:'32 43 54 75 71'}],
['薄霧邊界','遠處敵人較模糊，仍可辨認輪廓。',325,32,25,'b2 c4 / n3 / p1 p5 / c2 / d4 c3 / s3 p5',{fog:.24}],
['霧中突襲','高速敵人進場時先減速，避免貼近防線。',300,26,19,'p1 p5 / n2 / c3 / f4 / p2 p4 / n1 n5 / k3 f2',{fog:.32}],
['樹根障礙','樹根阻止種植，留出路線火力空間。',350,32,25,'c2 c4 / k3 / d2 / s5 / p1 k4 / g3 c2',{fog:.3,rocks:'33 43 52 64'}],
['隱約鼓聲','舞王援軍出現前，先把中央三路佈好。',300,30,23,'d3 / c1 c5 / d2 d4 / k3 / d3 n3 / f2 d4',{fog:.4}],
['迷霧節約','天空陽光較少，厚霧下更需要穩定經濟。',375,35,26,'c2 / n4 / p1 p5 / k3 / s2 d4 / f5 c1',{fog:.38,sky:[12000,17000]}],
['雙翼陰影','重裝從上下兩翼來，中央也有報紙突擊。',325,28,22,'k1 k5 / n3 / p1 p5 / s1 s5 / d3 / f1 f5 n3',{fog:.4}],
['隱林重甲','先判斷哪條路需要額外火力，保持機動。',325,30,23,'s2 / k4 / f1 / k3 s5 / f4 s2 / g3 k1',{fog:.45,rocks:'61 63 65'}],
['霧夜','沒有天空陽光，保護生產植物。',350,35,25,'c1 c5 / p2 / d3 / s4 / k2 f5 / g3 n1',{fog:.35,sky:false}],
['森林裂隙','多處障礙加上密集波次，善用整行攻擊。',350,29,19,'c3 c3 / p2 / s4 / n5 n1 / d3 / f2 / k4 k4 / g3 p5',{fog:.42,rocks:'42 53 64 75'}],
['深林守門','混合敵人與巨人從多路推進。',375,30,22,'c1 c5 / d3 / s2 k4 / f1 p5 / k3 d4 / g2 / g4 f3',{fog:.46,rocks:'52 54 73'}],
['終章序曲','五路均需火力，依敵人類型調整配置。',375,32,25,'c1 c5 / p2 n4 / k3 s1 / d4 / f2 k5 / g3 p1'],
['鐵壁連陣','多組重裝接續出現，避免把炸彈同時用光。',350,30,22,'s1 k5 / k2 s4 / f3 / k1 k5 / s2 s4 / g3 k3 / f1 f5'],
['裂地三線','障礙壓縮種植空間，中央三路最危險。',400,32,23,'p2 p4 / k3 / d3 / s2 s4 / f3 / g2 g4 / k3 p1 p5',{rocks:'42 43 44 62 64 73'}],
['急襲接力','短間隔的快攻，冷卻管理比單次爆發更重要。',400,30,18,'p1 p5 / n3 / p2 p4 / f1 / n5 / f4 / d3 / f2 p5 / g3'],
['暗星能源','無天空陽光的終章考驗，先建立經濟再升級。',400,35,24,'c1 c5 / k3 / d2 / s4 / f1 k5 / g3 / f2 s4',{sky:false}],
['狂舞軍團','舞王相互呼應，援軍威脅鄰路。',350,30,21,'d2 d4 / n3 / d1 d5 / k3 / d3 d3 / f2 f4 / g3 d1'],
['巨人走廊','巨人輪番登場，爆炸可削弱但不一定秒殺。',375,32,25,'k1 k5 / f2 f4 / g3 / s1 s5 / g2 / g4 k3 / g1 g5'],
['斷裂終線','石陣與高壓重裝波次，保留種植空間。',400,31,22,'c1 c5 / d3 / s2 k4 / f1 f5 / g3 / g2 k4 / g4 p2',{rocks:'31 42 53 64 75 71'}],
['黎明前夕','薄霧、低補給、快速與重裝交替。',400,32,21,'p1 p5 / n2 n4 / d3 / s1 s5 / f2 / g4 / g2 k3 / f5 g3',{fog:.32,sky:[10000,15000]}],
['最後花園','五路綜合決戰，逐波調整火力、經濟與清場。',475,35,24,'c1 c5 / p2 n4 / k3 s5 / d2 d4 / f1 f5 / g3 k2 / g1 g5 / f2 g3 f4',{rocks:'42 64 73'}],
];
const LEVELS = authored.map(([name,desc,sunStart,first,spacing,script,o={}],i)=>{
  const rows=o.rows||[0,1,2,3,4];
  const waves=script.split(' / ').map((group,n,all)=>({at:(first+n*spacing)*1000,big:n===all.length-1||n%4===3,spawns:group.split(' ').map(token=>({id:enemyCodes[token[0]],row:Number(token[1])-1}))}));
  return {id:i+1,code:(Math.floor(i/10)+1)+'-'+(i%10+1),name:worlds[Math.floor(i/10)]+' · '+name,desc:desc+'（'+waves.length+' 波'+(i<3?'，首波第 '+(waves[0].spawns[0].row+1)+' 路':'')+'）',sunStart,plants:o.cards?o.cards.map(n=>ALL_PLANTS[n]):ALL_PLANTS,activeRows:rows,blocked:(o.rocks||'').split(' ').filter(Boolean).map(t=>[Number(t[0])-1,Number(t[1])-1]),skySun:o.sky!==false,skyRange:Array.isArray(o.sky)?o.sky:null,fog:o.fog||0,waves};
});
LEVELS.push({id:51,code:'∞',name:'無盡 · 生存挑戰',desc:'波次無限，難度持續攀升，挑戰最高分',plants:ALL_PLANTS,sunStart:200,skySun:true,endless:true,waves:[]});

/* 無盡模式波次生成器 */
function endlessWave(n) {
  const budget = 3 + n * 1.7;
  const pool = [
    { id: 'basic',     cost: 1 },
    { id: 'cone',      cost: 2 },
    { id: 'newspaper', cost: 2.2, from: 3 },
    { id: 'pole',      cost: 2.4, from: 4 },
    { id: 'bucket',    cost: 3.5, from: 5 },
    { id: 'screen',    cost: 3.6, from: 6 },
    { id: 'dancer',    cost: 3.5, from: 7 },
    { id: 'football',  cost: 5,   from: 9 },
    { id: 'gargantuar',cost: 9,   from: 13 },
  ].filter(z => !z.from || n >= z.from);

  const counts = {};
  let left = budget, guard = 0;
  while (left > 1 && guard++ < 200) {
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick.cost > left) continue;
    counts[pick.id] = (counts[pick.id] || 0) + 1;
    left -= pick.cost;
  }
  const parts = Object.entries(counts).map(([k, v]) => `${k}*${v}`);
  return {
    types: parts.join(',') || 'basic*1',
    big: n % 5 === 0,
    interval: Math.max(12000, 30000 - n * 1000),
  };
}

/* 解析 "basic*3,cone*2" → ['basic','basic','basic','cone','cone'] */
function parseTypes(expr) {
  if (!expr) return [];
  const out = [];
  expr.split(',').forEach(part => {
    const [rawId, rawN] = part.split('*');
    const id = rawId.trim();
    if (!ZOMBIES[id]) return;
    const n = Math.max(1, parseInt(rawN || '1', 10) || 1);
    for (let i = 0; i < n; i++) out.push(id);
  });
  return out;
}

