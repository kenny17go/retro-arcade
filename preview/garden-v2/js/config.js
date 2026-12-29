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
const ALL_PLANTS = ['sunflower','peashooter','wallnut','snowpea','repeater','cherrybomb','jalapeno','potatomine','chomper'];

const LEVELS = [
  {
    id: 1, code: '1-1', name: '白天 · 前院',
    desc: '教學關：用向日葵累積陽光，豌豆射手清理殭屍',
    plants: ['sunflower','peashooter','wallnut','potatomine'],
    sunStart: 75, skySun: true,
    waves: [
      { at: 22000, types: 'basic*1' },
      { at: 44000, types: 'basic*2' },
      { at: 66000, types: 'basic*2,cone*1' },
      { at: 90000, types: 'basic*2,cone*1', big: true },
      { at: 116000, types: 'basic*3,cone*1' },
    ],
  },
  {
    id: 2, code: '1-2', name: '白天 · 強化',
    desc: '路障殭屍登場，用寒冰射手減速牠們',
    plants: ['sunflower','peashooter','wallnut','snowpea','potatomine','cherrybomb'],
    sunStart: 100, skySun: true,
    waves: [
      { at: 20000, types: 'basic*2' },
      { at: 40000, types: 'cone*2,basic*1' },
      { at: 60000, types: 'cone*2,basic*2' },
      { at: 82000, types: 'cone*2,basic*2', big: true },
      { at: 106000, types: 'cone*3,basic*2' },
      { at: 132000, types: 'cone*2,pole*2,basic*2', big: true },
    ],
  },
  {
    id: 3, code: '1-3', name: '白天 · 鐵桶來襲',
    desc: '鐵桶殭屍血量極高，需要雙重火力',
    plants: ['sunflower','peashooter','wallnut','snowpea','repeater','cherrybomb','jalapeno','potatomine'],
    sunStart: 125, skySun: true,
    waves: [
      { at: 20000, types: 'basic*2,cone*1' },
      { at: 40000, types: 'cone*3' },
      { at: 60000, types: 'bucket*1,cone*2' },
      { at: 82000, types: 'bucket*1,cone*2,basic*2', big: true },
      { at: 106000, types: 'bucket*1,pole*2,cone*2' },
      { at: 130000, types: 'bucket*2,cone*2', big: true },
      { at: 156000, types: 'bucket*2,pole*2,cone*2,basic*2', big: true },
    ],
  },
  {
    id: 4, code: '1-4', name: '濃霧 · 高難度',
    desc: '報紙殭屍與鐵門殭屍登場，注意牠們的護具',
    plants: ALL_PLANTS,
    sunStart: 200, skySun: true, fog: 0.2,
    waves: [
      { at: 20000, types: 'basic*3,cone*1' },
      { at: 42000, types: 'cone*3,newspaper*1' },
      { at: 64000, types: 'bucket*1,cone*2,screen*1', big: true },
      { at: 88000, types: 'football*1,cone*2,basic*1' },
      { at: 112000, types: 'bucket*2,pole*2,newspaper*2', big: true },
      { at: 136000, types: 'football*1,bucket*1,dancer*1' },
      { at: 162000, types: 'screen*2,football*1,pole*1', big: true },
      { at: 188000, types: 'gargantuar*1,bucket*1', big: true },
    ],
  },
  {
    id: 51, code: '∞', name: '無盡 · 生存挑戰',
    desc: '波次無限，難度持續攀升，挑戰最高分',
    plants: ALL_PLANTS,
    sunStart: 200, skySun: true,
    endless: true, waves: [],
  },
];

/* Garden career expansion: deterministic wave composition */
const survivalLevel = LEVELS.pop();
const worlds = ['陽光庭院','月光花園','荒野防線','迷霧森林','終極花園'];
const themes = ['前線警戒','快速突襲','重裝部隊','雙重防線','集結攻勢','資源考驗','混合軍團','持久防守','精銳來襲','最終防線'];
for(let id=5;id<=50;id++){
  const world=Math.floor((id-1)/10), step=(id-1)%10;
  const count=8+world+Math.floor(step/4);
  const waves=Array.from({length:count},(_,i)=>{
    const n=i+1, types={basic:Math.min(5,2+Math.floor(n/3)),cone:1+Math.floor(n/3)};
    if(n>=3)types.bucket=1+Math.floor((n+world)/5);
    if(n>=4)types[step%2?'pole':'newspaper']=1+Math.floor(world/2);
    if(n>=5)types[step%3?'screen':'dancer']=1+Math.floor(world/3);
    if(n>=6)types.football=1+Math.floor(world/2);
    if(n===count)types.gargantuar=1+Math.floor(world/2);
    return {at:20000+i*(24000-world*1000),types:Object.entries(types).map(([k,v])=>k+'*'+v).join(','),big:n%3===0||n===count};
  });
  LEVELS.push({id,code:(world+1)+'-'+(step+1),name:worlds[world]+' · '+themes[step],desc:'第 '+id+' 關：'+themes[step]+'，共 '+count+' 波敵人',plants:ALL_PLANTS,sunStart:200+world*25,skySun:true,fog:world===3?.2+step*.025:0,waves});
}
LEVELS.push(survivalLevel);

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

