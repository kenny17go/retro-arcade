import { scoreMusic, silence } from "./music.ts";
import { airframe, pattern, light } from "./worlds.ts";
import "./menu.css";
const cover=document.querySelector<HTMLCanvasElement>("#cover")!;
const cc=cover.getContext("2d")!;
cc.save();cc.scale(cover.width/360,cover.height/240);
const cr=(x:number,y:number,w:number,h:number,color:string)=>{cc.fillStyle=color;cc.fillRect(x,y,w,h);};
cr(0,0,360,240,"#101a32");
for(let k=0;k<12;k++)cr(0,k*14,360,14,["#15213b","#1d304b","#29435c","#39556c"][Math.min(3,Math.floor(k/3))]);
for(let k=0;k<24;k++){const x=k*17,h=35+(k*37)%80;cr(x,240-h,15,h,"#172637");for(let y=244-h;y<235;y+=9)cr(x+3,y,8,3,k%3?"#537c8e":"#eab465");}
function coverJet(x:number,y:number,scale:number){cc.save();cc.translate(x,y);cc.rotate(.65);cc.scale(scale,scale);const poly=(p:number[][],color:string)=>{cc.beginPath();p.forEach(([a,b],i)=>i?cc.lineTo(a,b):cc.moveTo(a,b));cc.closePath();cc.fillStyle=color;cc.fill();};for(const d of [-1,1]){cc.save();cc.scale(d,1);poly([[5,-14],[55,24],[48,35],[9,18]],"#172638");poly([[7,-10],[50,24],[45,30],[10,15]],"#a6b7c5");poly([[8,0],[38,23],[27,24],[10,14]],"#d64f45");poly([[7,15],[20,27],[17,40],[7,30]],"#64798e");cr(6,28,9,9,"#26384b");poly([[6,37],[15,37],[10,68]],"#ff8843");poly([[8,37],[13,37],[10,53]],"#d5faff");cc.restore();}poly([[0,-53],[9,-24],[10,25],[0,38],[-10,25],[-9,-24]],"#dce5eb");poly([[0,-34],[6,-17],[4,-4],[-4,-4],[-6,-17]],"#235c81");cr(-2,-26,3,12,"#9cecff");cc.restore();}
coverJet(248,147,1.25);coverJet(320,64,.43);coverJet(88,192,.46);
cc.restore();
const home = document.querySelector("#home") as HTMLElement,
  flight = document.querySelector("#flight") as HTMLElement;
const info = document.querySelector<HTMLDialogElement>("#info")!,
  options = document.querySelector<HTMLDialogElement>("#options")!,
  controls = document.querySelector("#controls")!;
document
  .querySelector("#help")!
  .addEventListener("click", () => info.showModal());
document.querySelector("#settings")!.addEventListener("click", () => {
  document.querySelector("#adjust")!.append(controls, musicBar);
  options.showModal();
});
const musicBar = document.querySelector("#musicBar")!;
options.onclose = () =>
  document.querySelector("#leave")!.before(controls, musicBar);
import { read, save, sound, unlock } from "../shared.ts";
const canvas = flight.querySelector("canvas")!,
  panel = document.querySelector("section")!,
  play = document.querySelector("#play")!,
  hud = document.querySelector("span")!;
let c = canvas.getContext("2d")!;
let fieldHeight=640;
function fitField(){
  const bounds=flight.getBoundingClientRect();
  if(!bounds.width||!bounds.height)return;
  const next=Math.max(640,Math.round(360*bounds.height/bounds.width));
  if(next!==fieldHeight){y+=next-fieldHeight;fieldHeight=next;canvas.height=next;clamp();}
}
window.addEventListener("resize",fitField);

type P = { x: number; y: number };
type E = P & {
  ship?: number;
  flank?: number;
  scout?: boolean;
  helicopter?: boolean;
  turret?: boolean;
  modules?: number[];
  lane?: number;
  path?: number;
  flash?: number;
  hp: number;
  boss: boolean;
  age: number;
};
type Bullet = P & { trail?: P[]; laser?: boolean; homing?: boolean; damage?: number; dx: number; dy: number; red: boolean };
let bank = 0,
  escort = 0,
  kills = 0,
  items: (P & { label: string })[] = [];
let x = 180,
  y = 520,
  hp = 4,
  score = 0,
  best = Math.max(read("thunder.best", 0), read("thunder.best8", 0)),
  frame = 0,
  guard = 0,
  state = "menu",
  wave = 0;
let enemies: E[] = [],
  shots: Bullet[] = [],
  sparks: (P & { t: number })[] = [];
const wing = document.querySelector<HTMLButtonElement>("#wing")!,
  roll = document.querySelector<HTMLButtonElement>("#roll")!;
const hand = document.querySelector<HTMLButtonElement>("#hand")!;
let leftPilot = read("thunder.leftPilot", false);
function handLabel() {
  roll.classList.toggle("right", leftPilot);
  hand.textContent =
    (leftPilot ? "左手操控 · 右下炸彈" : "右手操控 · 左下炸彈") + "　⇄";
}
handLabel();
hand.onclick = () => {
  leftPilot = !leftPilot;
  save("thunder.leftPilot", leftPilot);
  handLabel();
};
let bombs = 3;
let spread = read("thunder.wide", false),
  power = 1,
  spin = 0,
  cool = 0;
let wrecks: (P & { t: number; ship: boolean })[] = [];
function wingLabel() {
  wing.textContent = "僚機：" + (spread ? "扇形掩護" : "平行護航") + "　⇄";
}
wingLabel();
wing.onclick = () => {
  spread = !spread;
  save("thunder.wide", spread);
  wingLabel();
};
function evade() {
  if (state !== "run" || cool || bombs<=0) return;
  bombs--;
  for(const e of enemies) if(e.hp>1) e.hp=Math.max(1,e.hp-(e.boss?35:8));
  spin = 66;
  cool = 90;
  guard = Math.max(guard, 66);
  shots = shots.filter((b) => !b.red);
  sound(2, 40);
}
// A secondary touch during steering does not produce a click.
roll.onpointerdown = (e) => {
  if (e.button !== 0) return;
  e.preventDefault();
  evade();
};
roll.onclick = (e) => {
  if (e.detail === 0) evade();
};
const keys = new Set<string>();
const hangar = document.querySelector<HTMLElement>("#hangar")!;
const fleet = [
  ["赤雷", "散射", "#ff5949"],
  ["藍電", "雷射", "#44baff"],
  ["紫光", "追蹤", "#bc96ff"],
];
let model = read("thunder.model", 0);
let finale = 0,
  upgrade = 0;
function choose(i: number) {
  model = i;
  Array.from(hangar.children).forEach((el, j) =>
    el.setAttribute("aria-pressed", String(j === model)),
  );
}
function setupHangar() {
  const main = c,
    preferred = model;
  fleet.forEach(([name, role], i) => {
    const button = document.createElement("button");
    button.innerHTML =
      '<canvas width="48" height="42"></canvas>' +
      name +
      "<em>" +
      role +
      "</em>";
    hangar.append(button);
    c = button.querySelector("canvas")!.getContext("2d")!;
    model = i;
    plane(24, 21, false);
    button.onclick = () => {
      choose(i);
      save("thunder.model", model);
    };
  });
  c = main;
  choose(preferred);
}
const supply = document.querySelector<HTMLElement>("#supply")!;
let damageFlash = 0,
  choice = 0,
  naval = false;
function pick(n: number) {
  choice = n;
  Array.from(supply.querySelectorAll("button")).forEach((b, i) =>
    b.setAttribute("aria-pressed", String(i === n)),
  );
}
supply
  .querySelectorAll("button")
  .forEach((b, i) => (b.onclick = () => pick(i)));
function offer() {
  supply.hidden = false;
  const full = endless && power === 3;
  supply.querySelector("button")!.innerHTML = full
    ? "炸彈<br>立即充能"
    : "火力<br>升一階";
  pick(full ? 1 : 0);
}
function equip() {
  if (supply.hidden) return;
  if (choice === 0) {
    if (power === 3) cool = 0;
    else power++;
  }
  if (choice === 1) guard = 720;
  if (choice === 2) escort = 1200;
  supply.hidden = true;
  panel.classList.remove("resupply");
}
function overlay(name: string, msg: string, label: string) {
  supply.hidden = true;
  rules.hidden = hangar.hidden = state === "paused";
  leave.hidden = state !== "paused";
  select.hidden = endless || state === "paused";
  silence();
  const entering = home.hidden;
  home.hidden = false;
  flight.hidden = true;
  home.className = state;
  if (entering) window.scrollTo(0, 0);
  panel.hidden = false;
  document.querySelector("#title")!.textContent =
    state === "menu" ? "出擊準備" : name;
  document.querySelector("#high")!.textContent =
    "BEST " + String(endless ? runs[level()] : best).padStart(6, "0");
  document.querySelector(state === "menu" ? "#hint" : "#result")!.innerHTML =
    msg;
  play.textContent = "▶　" + label;
  keys.clear();
  finger = -1;
}
let finger = -1,
  px = 0,
  py = 0;
const maps = [
  ["鋼鐵都會", "蒼鷹", "扇形齊射", "#085477", "#167799", "#12638a", "#b5a88b"],
  ["工業防線", "赤隼", "交錯雙翼", "#713f54", "#a15c57", "#874757", "#ff8149"],
  ["極地基地", "白鯨", "旋轉星環", "#246077", "#75b6c9", "#4193af", "#cbf9ff"],
  ["夜幕重鎮", "雷鴞", "三連追擊", "#112743", "#254266", "#153753", "#b393fd"],
  ["熔爐工業城", "焰凰", "半血變陣", "#3f2634", "#783d39", "#58343b", "#ff5061"],
  ["雪原空軍基地", "霜隼", "冰晶分岔", "#375776", "#537493", "#7292ae", "#98efff"],
  ["沙漠軍事走廊", "砂蠍", "沙漏交錯", "#995537", "#b77948", "#cf9256", "#ffb849"],
  ["叢林防衛線", "青蛇", "蛇行追擊", "#164744", "#226257", "#358573", "#83df81"],
  ["霓虹都會", "夜蝠", "霓光柵欄", "#171e42", "#273059", "#363775", "#df93ff"],
  ["空中機械要塞", "天穹", "三段變陣", "#443565", "#654d84", "#87689a", "#ff805d"],
];
const lastZone = maps.length - 1;
const select = document.querySelector<HTMLSelectElement>("#stage")!;
// The live five-stage client must never receive a stage index above four.
const previous = read("thunder.campaign", { max: 0, scores: [] as number[] });
const current = read("thunder.campaign8", { max: 0, scores: [] as number[] });
const record = {
  max: Math.min(
    lastZone,
    Math.max(previous.max, current.max, previous.scores[4] > 0 ? 5 : 0),
  ),
  scores: maps.map((_, i) =>
    Math.max(previous.scores[i] || 0, current.scores[i] || 0),
  ),
};
const mode = document.querySelector<HTMLSelectElement>("#mode")!,
  difficulty = document.querySelector<HTMLSelectElement>("#difficulty")!,
  rules = document.querySelector<HTMLElement>("#rules")!,
  leave = document.querySelector<HTMLButtonElement>("#leave")!;
difficulty.selectedIndex = read("thunder.level", 1);
let stage = record.max,
  storyStage = stage,
  endless = false,
  sector = 0,
  combo = 0,
  ttl = 0,
  peak = 0,
  damage = 0,
  bonus = 0;
const earned = read<number[][]>("thunder.stars", []),
  updated = read<number[][]>("thunder.stars8", []);
const medals = Array.from({ length: 4 }, (_, d) =>
  maps.map((_, i) => Math.max(earned[d]?.[i] || 0, updated[d]?.[i] || 0)),
);
const runs = read("thunder.survival8", [0, 0, 0, 0]);
const level = () => difficulty.selectedIndex;
const pressure = () =>
  [0.8, 1, 1.24, 1.48][level()] + Math.min(0.8, sector * 0.08);
const bossLife = () =>
  Math.round((naval ? 144 : stage === 3 ? 104 : 100 + stage * 12) * pressure());
function bankRun() {
  runs[level()] = Math.max(runs[level()], score);
  save("thunder.survival8", runs);
}
function streak() {
  combo++;
  peak = Math.max(peak, combo);
  ttl = 150;
  bonus = Math.min(200, (combo - 1) * 20);
  score += bonus;
}
function advance() {
  bankRun();
  sector++;
  stage = sector % maps.length;
  frame = wave = combo = ttl = kills = 0;
  enemies = [];
  items = [];
  shots = [];
  sparks = [];
  wrecks = [];
  naval = false;
  guard = 90;
}
mode.onchange = () => {
  if (!endless) storyStage = Number(select.value);
  endless = mode.value === "survival";
  stage = endless ? 0 : storyStage;
  lobby();
};
difficulty.onchange = () => {
  save("thunder.level", level());
  stage = endless ? 0 : Number(select.value);
  lobby();
};
leave.onclick = () => {
  if (state === "paused") end(false, true);
};

function stages() {
  select.replaceChildren(
    ...maps.map(([name], i) => {
      const o = new Option(
        String(i + 1).padStart(2, "0") +
          "　" +
          name +
          (i > record.max
            ? " · 未解鎖"
            : medals[level()][i]
              ? " " + "★".repeat(medals[level()][i])
              : record.scores[i]
                ? " ✓"
                : ""),
        String(i),
      );
      o.disabled = i > record.max;
      return o;
    }),
  );
  select.value = String(stage);
}
function lobby() {
  state = "menu";
  select.hidden = false;
  stages();
  const boss = stage === 3 ? "雷鴞 → 玄潮" : maps[stage][1];
  const pattern = stage === 3 ? "雙首領" : maps[stage][2];
  const brief = endless
    ? `<span class="brief"><b>無限生存</b><span>十戰場循環</span></span>
       <span class="goals">保留機體與火力，逐戰加速。暫停可結算。</span>`
    : `<span class="brief"><span><b>${boss}</b> · ${pattern}</span><span>本關最佳 <b>${record.scores[stage]}</b></span></span>
       <span class="goals"><span>★ 通關</span><span>★ 8 連擊</span><span>★ 無傷</span></span>`;
  overlay(
    "雷霆之翼",
    brief +
      `
  <span class="tips">
    <b>移動</b><span>拖曳或使用方向鍵，自動連射</span>
    <b>炸彈</b><span>第二指輕點或按空白鍵清彈</span>
    <b>道具</b><span class="items"><span><i>P</i> 升級</span><span><i>W</i> 僚機</span><span><i>＋</i> 修復</span></span>
  </span>`,
    "開始出擊",
  );
}
select.onchange = () => {
  stage = Number(select.value);
  lobby();
};

async function offline() {
  const el = document.querySelector("#offline")!;
  try {
    if (!("serviceWorker" in navigator) || !import.meta.env.PROD) throw Error();
    const reg = await navigator.serviceWorker.register("./sw.js", {
      updateViaCache: "none",
    });
    await navigator.serviceWorker.ready;
    const check = async () => {
      const keys = (await caches.keys()).filter((k) =>
        k.startsWith("thunder:" + reg.scope),
      );
      for (const key of keys) {
        const cache = await caches.open(key);
        if (
          (
            await Promise.all(
              [
                "./",
                "./index.html",
                "./manifest.webmanifest",
                "./icon.png",
                "./small.png",
                ...Array.from(
                  document.querySelectorAll<HTMLLinkElement>(
                    'link[rel="stylesheet"]',
                  ),
                  (a) => a.href,
                ),
                document.querySelector<HTMLScriptElement>("script[src]")!.src,
              ].map((f) => cache.match(f)),
            )
          ).every(Boolean)
        ) {
          el.className = "ready";
          el.textContent = "● 已可離線遊玩";
          return;
        }
      }
      el.textContent = "請連線重開完成更新";
    };
    navigator.serviceWorker.addEventListener("controllerchange", check);
    await check();
  } catch {
    el.textContent = "離線尚未就緒";
  }
}

play.addEventListener("click", () => {
  unlock();
  if (state === "reward") {
    advance();
    equip();
  } else if (state !== "paused") {
    damageFlash = 0;
    naval = false;
    stage = endless ? 0 : Number(select.value);
    sector = combo = ttl = peak = damage = bonus = 0;
    finale = upgrade = 0;
    power = 1;
    spin = cool = 0;
    bombs = 3;
    wrecks = [];
    items = [];
    bank = escort = kills = 0;
    frame = score = guard = wave = 0;
    x = 180;
    y = fieldHeight-120;
    hp = 4;
    equip();
    enemies = [];
    shots = [];
    sparks = [];
  }
  state = "run";
  scoreMusic(stage, wave === 7);
  panel.hidden = true;
  home.hidden = true;
  flight.hidden = false;
  fitField();
  window.scrollTo(0, 0);
});
function pause() {
  if (state === "run") {
    select.hidden = true;
    state = "paused";
    overlay("暫停", "第 " + wave + " 波　分數 " + score, "繼續飛行");
  }
}
document.querySelector("#pause")!.addEventListener("click", pause);
// A visible browser may briefly lose focus while swiping or using browser chrome.
window.onblur = () => keys.clear();
window.addEventListener("pagehide", pause);
document.onvisibilitychange = () => {
  if (document.hidden) pause();
};
window.onkeydown = (e) => {
  if (state === "run" && e.code === "Space") {
    e.preventDefault();
    if (!e.repeat) evade();
    return;
  }
  keys.add(e.key);
  if (!e.repeat && (e.key === "Escape" || e.code === "KeyP")) pause();
};
window.onkeyup = (e) => keys.delete(e.key);
canvas.onpointerdown = (e) => {
  if (finger !== -1) {
    if (e.pointerType === "touch") evade();
    return;
  }
  finger = e.pointerId;
  px = e.clientX;
  py = e.clientY;
  canvas.setPointerCapture(finger);
};
canvas.onpointermove = (e) => {
  if (e.pointerId !== finger) return;
  const s = 360 / canvas.getBoundingClientRect().width;
  bank = Math.max(-1, Math.min(1, ((e.clientX - px) * s) / 5));
  x += (e.clientX - px) * s;
  y += (e.clientY - py) * s;
  px = e.clientX;
  py = e.clientY;
  clamp();
};
canvas.onlostpointercapture = (e) => {
  if (e.pointerId === finger) finger = -1;
};
canvas.onpointercancel = canvas.onlostpointercapture;
function clamp() {
  x = Math.min(343, Math.max(17, x));
  y = Math.min(fieldHeight-30, Math.max(160, y));
}
function end(win: boolean, quit = false) {
  state = "end";
  select.hidden = false;
  if (endless) {
    bankRun();
    overlay(
      quit ? "生存結算" : "生存結束",
      "第 " +
        (sector + 1) +
        " 戰 · " +
        maps[stage][0] +
        "<br>得分 " +
        score +
        "　最高 " +
        peak +
        " 連擊",
      "重新挑戰",
    );
    return;
  }
  const stars = Number(win) * (1 + Number(peak >= 8) + Number(!damage));
  if (win) {
    medals[level()][stage] = Math.max(stars, medals[level()][stage]);
    save("thunder.stars8", medals);
    record.scores[stage] = Math.max(record.scores[stage], score);
    record.max = Math.max(record.max, Math.min(lastZone, stage + 1));
    save("thunder.campaign8", record);
  }
  stages();
  if (win && stage < lastZone) select.value = String(stage + 1);

  best = Math.max(score, best);
  save("thunder.best8", best);
  sound(win ? 3 : 6, 60);
  overlay(
    win
      ? stage === lastZone
        ? "全線制霸"
        : stage === 0
          ? "都市突破"
          : "戰場突破"
      : quit
        ? "本局結束"
        : "任務失敗",
    (win ? "★".repeat(stars) + "☆".repeat(3 - stars) + "　" : "") +
      "得分 " +
      score +
      "<br>最高 " +
      peak +
      " 連擊　受損 " +
      damage +
      " 次",
    win && stage < lastZone ? "下一關 · " + maps[stage + 1][0] : "重新挑戰",
  );
  if (win && stage < lastZone) offer();
}
let burst = { x: 0, y: 0 };
function hit() {
  if (guard > 0) return;
  hp--;
  damage++;
  combo = ttl = 0;
  damageFlash = 9;
  guard = 100;
  sound(5, 45);
  sparks.push({ x, y, t: 24 });
}
function step() {
  if (finale) {
    sparks = sparks.filter((s) => --s.t > 0);
    if (finale % 10 === 0) {
      const d = finale / 10;
      sparks.push({
        x: burst.x + Math.sin(d * 4) * 36,
        y: burst.y + Math.cos(d * 2) * 21,
        t: 26,
      });
      sound(6, 36);
    }
    if (!--finale) {
      if (stage === 3 && !naval) {
        naval = true;
        guard = Math.max(guard, 120);
        hp = Math.min(4, hp + 1);
        cool = 0;
        combo = ttl = 0;
        enemies = [{ x: 180, y: -48, hp: bossLife(), age: 0, boss: true }];
        items = [];
        wrecks = [];
        shots = [];
        sparks = [];
      } else if (endless) {
        bankRun();
        state = "reward";
        overlay(
          "戰場突破",
          maps[stage][0] + " · 累計 " + score + " 分",
          "第 " + (sector + 2) + " 戰 · " + maps[(sector + 1) % maps.length][0],
        );
        panel.classList.add("resupply");
        offer();
      } else end(true);
    }
    return;
  }
  if (ttl && !--ttl) combo = 0;
  if (upgrade) upgrade--;
  const key = (a: string) => +keys.has("Arrow" + a);
  if (finger === -1) bank += (key("Right") - key("Left") - bank) * 0.25;
  else bank *= 0.88;
  x += 4 * (key("Right") - key("Left"));
  y += 4 * (key("Down") - key("Up"));
  clamp();
  guard--;
  damageFlash--;
  if (spin) spin--;
  if (cool) cool--;
  wrecks = wrecks.filter((w) => {
    w.y += 1.7;
    return --w.t > 0;
  });
  if ([300 - (stage % 5) * 30, 900 - (stage % 5) * 25, 1350].includes(frame)) {
    const carrier = frame === 1350;
    for (const sx of carrier ? [180] : [89, 271])
      enemies.push({
        x: sx,
        y: -62,
        hp: carrier ? 16 : 6,
        ship: carrier ? 2 : 1,
        turret: !carrier && frame===900-(stage%5)*25,
        boss: false,
        age: 0,
      });
  }
  if (frame % 300 === 0 && wave < 6) {
    wave++;
    for (let i = 0; i < 5; i++)
      enemies.push({
        x: 52 + i * 64,
        lane: i - 2,
        path:
          stage >= 5
            ? 1 + ((wave + stage) % 4)
            : wave === 2
              ? 1
              : wave === 4
                ? 2
                : wave === 6
                  ? 3
                  : 0,
        y:
          -30 -
          [
            Math.abs(2 - i) * 38,
            i * 34,
            (4 - i) * 34,
            (i % 2) * 88,
            (2 - Math.abs(2 - i)) * 46,
            Math.abs(2 - i) * 45,
          ][(wave - 1 + stage) % 6],
        scout: wave >= 2 && (i + stage) % 2 === 1,
        helicopter: wave>=3 && i%2===0,
        hp: wave > 3 ? 3 : 2,
        boss: false,
        age: 0,
      });
  } else if (frame === 1800) {
    wave = 7;
    scoreMusic(stage, true);
    enemies.push({ x: 180, y: -70, boss: true, hp: bossLife(), age: 0 });
  }
  // Reinforcement formations between the six main waves.
  if(frame<1800 && [95,195].includes(frame%300)){
    const count=stage<3?4:stage<7?5:6;
    for(let i=0;i<count;i++) enemies.push({
      x:180+(i-(count-1)/2)*58,lane:i-(count-1)/2,
      y:-32-i*26,path:1+(wave+stage)%3,scout:i%2===0,
      hp:2,boss:false,age:0
    });
  }
  if(frame<1800 && frame%300===65){
    const side=wave%2?1:-1;
    for(let i=0;i<3;i++) enemies.push({x:side===1?-28-i*35:388+i*35,y:95+i*34,flank:side,scout:true,hp:2,boss:false,age:0});
  }
  if(frame<1800 && frame%180===35){
    for(const sx of [76,284]) enemies.push({x:sx,y:-35,ship:1,turret:frame%360===35,hp:5,boss:false,age:0});
  }
  frame++;
  if (escort > 0) escort--;
  items = items.filter((p) => {
    p.y += 1.65;
    p.x += Math.max(-1.6, Math.min(1.6, (x - p.x) / 60));
    if (Math.hypot(p.x - x, p.y - y) < 32) {
      if (p.label === "B") bombs=Math.min(5,bombs+1);
      else if (p.label === "R" || p.label === "L" || p.label === "H") { choose(["R","L","H"].indexOf(p.label)); }
      else if (p.label === "+") hp = Math.min(4, hp + 1);
      else if (p.label === "P") {
        if (power < 3) upgrade = 60;
        power = Math.min(3, power + 1);
      } else escort = Math.max(escort, 720);
      sound(2, 40);
      score += 50;
      return false;
    }
    return p.y < fieldHeight+16;
  });
  if (escort && frame % 12 === 0)
    for (const dx of [-31, 31])
      shots.push({
        x: x + dx,
        y: y + 8,
        dx: spread ? Math.sign(dx) * 1.7 : 0,
        dy: -8,
        red: false,
      });
  if (frame % 24 === 0) sound(0, 7);
  if(frame%45===0) for(const d of [-1,1]) shots.push({x:x+d*17,y:y+3,dx:d*1.3,dy:-6,red:false,damage:2,homing:spread});
  if (model === 0) {
    if (frame % 10 === 0) for(let i=0;i<power+2;i++){const n=i-(power+1)/2;shots.push({x:x+n*5,y:y-18,dx:n*1.15,dy:-9,red:false});}
  } else if (model === 1) {
    if (frame % 5 === 0) for(const n of power===3?[-1,0,1]:[0]) shots.push({x:x+n*10,y:y-20,dx:0,dy:-15,red:false,damage:power,laser:true});
  } else {
    if(frame%14===0) for(let n=0;n<power;n++) shots.push({x:x+(n-(power-1)/2)*12,y:y-18,dx:(n-(power-1)/2)*3+Math.sin(frame*.19+n)*3,dy:-8,red:false,damage:1,homing:true});
  }
  for (const e of enemies) {
    e.age++;
    e.flash = Math.max(0, (e.flash || 0) - 1);
    if (e.ship) {
      e.y += e.turret ? 1.36 : 1.65;
    } else if (e.boss && naval) {
      e.y = Math.min(131, e.y + 1.55);
      e.x = 180 + 65 * Math.sin(e.age / 74);
      const cycle = Math.round((e.hp > bossLife() / 2 ? 94 : 72) / pressure());
      const t = e.age % cycle;
      if (e.y > 105 && (t === 0 || t === Math.floor(cycle / 2))) {
        const d = t === 0 ? -1 : 1;
        for (let j = -2; j <= 2; j++)
          shots.push({
            x: e.x + d * 55,
            y: e.y + 23,
            dx: (j * 0.85 - d * 0.48) * Math.sqrt(pressure()),
            dy: 2.45 * Math.sqrt(pressure()),
            red: true,
          });
      }
      continue;
    } else if (e.boss) {
      e.y = Math.min(115, e.y + 1.7);
      e.x =
        180 +
        [108, 116, 72, 100, 102, 88, 95, 110, 83, 67][stage] *
          Math.sin(e.age / [68, 48, 80, 53, 46, 62, 50, 47, 43, 58][stage]);
      if (stage && e.age > 110)
        e.y =
          112 +
          Math.sin((e.age - 110) / 30) *
            [0, 18, 10, 22, 26, 14, 21, 17, 20, 10][stage];
    } else {
      e.y += e.flank ? 1.8 : (e.helicopter ? 1.35 : e.scout ? 3.3 : 2.55) + wave * 0.16;
      const lane = e.lane ?? 0;
      if(e.flank) e.x+=e.flank*3.8;
      else if (e.path === 1) e.x = 180 + lane * (52 + 15 * Math.cos(e.age / 24));
      else if (e.path === 2)
        e.x = 180 + lane * 64 * Math.cos(e.age / 49) + Math.sin(lane * 2) * 16;
      else if (e.path === 3)
        e.x = 180 + lane * 54 + 44 * Math.sin(e.age / 32 + lane * 0.7);
      else if (e.path === 4)
        e.x = 180 + lane * 53 + 45 * Math.sin(e.age / 25 + lane * 1.4);
      else e.x += Math.sin(e.age / 27) * (wave % 2 === 0 ? -0.73 : 0.73);
    }
    const rage = e.hp < bossLife() / 2;
    const interval = e.ship
      ? 155
      : e.boss
        ? [
            rage ? 41 : 62,
            47,
            72,
            96,
            rage ? 44 : 56,
            rage ? 53 : 65,
            70,
            43,
            68,
            rage ? 49 : 63,
          ][stage]
        : e.helicopter ? 85 : 119;
    const tick = e.age % Math.max(28, Math.round(interval / pressure()));
    if (
      e.y > 62 &&
      e.y < 490 &&
      (tick === 0 || (e.boss && stage === 3 && (tick === 12 || tick === 24)))
    ) {
      const angle = Math.atan2(y - e.y, x - e.x);
      let angles = e.helicopter || e.turret ? [angle-.17,angle,angle+.17] : [angle];
      if (e.boss) {
        if (stage >= 5)
          angles = pattern(stage, e.age, e.hp / bossLife(), angle);
        else if (stage === 1)
          angles = [0.76, 1.2, 1.64, 2.08].map(
            (v) => v + ((e.age / 47) % 2) * 0.27,
          );
        else if (stage === 2 || (stage === 4 && rage))
          angles = Array.from(
            { length: stage === 2 ? 12 : 15 },
            (_, j) =>
              (j * Math.PI * 2) / (stage === 2 ? 12 : 15) + e.age * 0.013,
          );
        else
          angles = (
            stage === 3 ? [-0.18, 0, 0.18] : [-0.6, -0.3, 0, 0.3, 0.6]
          ).map((d) => angle + d);
      }
      if(e.boss && e.modules) angles=angles.filter((_,i)=>i%2===0?e.modules![0]>0||i===Math.floor(angles.length/2):e.modules![1]>0);
      if(e.boss && !angles.length) angles=[angle];
      for (const dir of angles)
        shots.push({
          x: e.x,
          y: e.y,
          dx: Math.cos(dir) * 2.55 * Math.sqrt(pressure()),
          dy: Math.sin(dir) * 2.55 * Math.sqrt(pressure()),
          red: true,
        });
    }
    if (!e.ship && Math.hypot(e.x - x, e.y - y) < (e.boss ? 42 : 22)) hit();
  }
  shots = shots.filter((b) => {
    if(b.homing){
      (b.trail??=[]).push({x:b.x,y:b.y});if(b.trail.length>6)b.trail.shift();
      const target=enemies.filter(e=>e.hp>0&&e.x>=24&&e.x<=336&&e.y>=75&&e.y<fieldHeight&&e.y<b.y+35&&Math.hypot(e.x-b.x,e.y-b.y)<210).sort((a,z)=>Math.hypot(a.x-b.x,a.y-b.y)-Math.hypot(z.x-b.x,z.y-b.y))[0];
      if(target){const angle=Math.atan2(target.y-b.y,target.x-b.x);b.dx=b.dx*.82+Math.cos(angle)*8*.18;b.dy=b.dy*.82+Math.sin(angle)*8*.18;}
    }
    b.x += b.dx;
    b.y += b.dy;
    if (b.red) {
      if (Math.hypot(x - b.x, y - b.y) < 10) {
        hit();
        return false;
      }
    } else {
      const e = enemies.find(
        (a) =>
          a.hp > 0 &&
          (!b.homing || (a.y>=65 && a.x>=16 && a.x<=344)) &&
          Math.abs(a.x - b.x) <
            (a.ship
              ? a.ship === 2
                ? 21
                : 12
              : a.boss
                ? naval
                  ? 91
                  : 47
                : 16) &&
          Math.abs(a.y - (b.y + (b.laser ? 36 : 0))) <
            (b.laser ? 41 : 0) +
            (a.ship
              ? a.ship === 2
                ? 48
                : 27
              : a.boss
                ? naval
                  ? 24
                  : 31
                : 16),
      );
      if (e) {
        e.hp = Math.max(0, e.hp - (b.damage ?? 1));
        if (e.boss && !naval) {
          const parts=e.modules ??= [Math.ceil(bossLife()*.18),Math.ceil(bossLife()*.18)];
          const side=b.x<e.x-14?0:b.x>e.x+14?1:-1;
          if(side>=0 && parts[side]>0){parts[side]=Math.max(0,parts[side]-(b.damage??1));if(!parts[side]){score+=500;sparks.push({x:e.x+(side?30:-30),y:e.y,t:28});sound(6,25);}}
        }
        if (e.boss && !e.flash && frame % 3 === 0) sound(1, 10);
        e.flash = 4;
        if (!e.hp) {
          if (e.boss) {
            burst = { x: e.x, y: e.y };
            finale = 52;
          } else wrecks.push({ x: e.x, y: e.y, t: 26, ship: !!e.ship });
          if (!e.boss && ++kills % 12 === 0)
            items.push({
              x: e.x,
              y: e.y,
              label: ["P", "R", "L", "P", "H", "B", "+", "W"][Math.floor(kills / 12 - 1) % 8],
            });
          streak();
          score += e.ship ? 300 * e.ship : e.boss ? 2000 : 100;
          sound(6, 25);
        }
        sparks.push({ x: b.x, y: b.y, t: e.hp ? 6 : 21 });
        return false;
      }
    }
    return b.x >= 0 && b.x <= 360 && b.y >= 0 && b.y <= fieldHeight;
  });
  enemies = enemies.filter((e) => e.hp > 0 && e.y < fieldHeight+40 && (!e.flank || (e.flank>0?e.x<405:e.x>-45)));
  sparks = sparks.filter((s) => --s.t > 0);
  if (hp <= 0) end(false);
  else if (finale) shots = [];
}
function r(x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}
const sprites=new Map<string,HTMLImageElement>();
function sprite(name:string,px:number,py:number,w:number,h:number,flip=false,flash=false){
 let img=sprites.get(name);
 if(!img){img=new Image();img.src=import.meta.env.BASE_URL+name+".webp";sprites.set(name,img);}
 if(!img.complete||!img.naturalWidth)return false;
 const scale=Math.min(w/img.naturalWidth,h/img.naturalHeight),dw=img.naturalWidth*scale,dh=img.naturalHeight*scale;
 c.save();c.translate(px,py);if(flip)c.rotate(Math.PI);if(flash)c.filter="brightness(1.8)";
 c.drawImage(img,-dw/2,-dh/2,dw,dh);c.restore();return true;
}
function plane(px:number,py:number,enemy:boolean,size=1,flash=false,scout=false){
 const name=enemy?"enemy-"+String(scout?6:1+stage%4).padStart(2,"0"):["player-red","player-blue","player-purple"][model];
 if(sprite(name,px,py,48*size,48*size,enemy,flash))return;
  const kind=enemy?(scout?2:0):model;
  const paint=flash?"#fff":enemy?"#b88c62":fleet[model][2];
  c.save();c.translate(Math.round(px),Math.round(py));c.scale(size,enemy?-size:size);
  const poly=(pts:number[][],fill:string)=>{c.beginPath();pts.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.fillStyle=fill;c.fill();};
  const wing=kind===0?[[3,-12],[23,7],[22,14],[7,8]]:kind===1?[[3,-17],[18,3],[21,15],[5,12]]:[[4,-9],[24,-1],[20,12],[9,15]];
  for(const d of [-1,1]){
    c.save();c.scale(d,1);
    poly(wing,"#101a2b");
    poly(wing.map(([a,b])=>[a*.88,b*.86]),"#8b9eaf");
    poly([[5,-6],[wing[1][0]-3,wing[1][1]+2],[15,8],[6,4]],paint);
    poly([[6,4],[13,9],[12,16],[7,13]],"#364b61");
    r(5,3,5,13,"#253448");r(6,4,3,9,"#c3d2dc");
    r(5,15,5,3,"#111c2a");r(6,18,3,4+frame%4,"#ff923c");r(7,18,1,4,"#e7ffff");
    c.restore();
  }
  poly([[0,-24],[5,-11],[6,9],[3,18],[-3,18],[-6,9],[-5,-11]],"#152337");
  poly([[0,-21],[4,-9],[4,10],[0,15],[-4,10],[-4,-9]],"#c5d4df");
  poly([[0,-14],[3,-6],[2,2],[-2,2],[-3,-6]],"#174765");
  r(-1,-10,2,5,"#9cf1ff");r(-1,5,2,8,paint);
  c.restore();
}
function flagship(e: E) {
  const dark = "#111c30",
    steel = "#40526a",
    ice = "#d6eff2",
    gold = "#ffcf69";
  const paint = e.flash ? ice : maps[stage][6];
  const hot = e.hp < bossLife() / 2;
  c.save();
  c.translate(Math.round(e.x), Math.round(e.y));
  for (const side of [1, -1]) {
    c.save();
    c.scale(side, 1);
    // 每一段翼面依戰場採用不同後掠角及翼弦長
    for (let i = 0; i < 8; i++) {
      const a = i * 6,
        b = [
          -10 - i,
          -6 - i * 3,
          -16 + Math.floor((i * i) / 4),
          -14 + (i % 4) * 3,
          -7 - i * 3,
        ][stage],
        h = [24 - i * 2, 21 - i, 32 - i * 2, 20, 29 - i * 2][stage];
      r(a, b - 2, 7, h + 5, dark);
      r(a, b, 6, h, steel);
      r(a, b + 3, 6, h - 6, paint);
      r(a, b + h - 4, 6, 3, i === 6 ? gold : ice);
      if (stage === 4) r(a, b - 3, 4, 9, "#ff9b39");
    }
    r(3, -27, stage === 2 ? 30 : 18, 8, dark);
    r(3, -25, stage === 2 ? 29 : 17, 4, paint);
    for (const a of [[22, 38], [28], [17, 34], [19, 38], [23, 39]][stage]) {
      const b = stage === 3 ? -29 : stage === 1 ? -26 : -17;
      r(a - 6, b, 12, 35, dark);
      r(a - 4, b + 2, 8, 28, steel);
      r(a - 3, b + 3, 6, 18, paint);
      r(a - 2, b + 5, 2, 15, ice);
      r(a - 4, b + 23, 8, 4, gold);
      r(a - 3, b - 3, 6, 4, hot ? "#ff7131" : "#7cfaff");
      r(a - 5, b + 30, 10, 5, dark);
      r(a - 3, b + 35, 6, 6 + frame % 5, "#ff893a");
      r(a - 1, b + 35, 2, 7, "#d9ffff");
    }
    if (stage === 3) {
      r(34, -20, 8, 46, dark);
      r(36, -18, 4, 42, paint);
      r(36, 18, 4, 6, gold);
    }
    c.restore();
  }
  r(-10, -22, 20, 47, dark);
  r(-7, -31, 14, 60, dark);
  r(-8, -20, 16, 42, paint);
  r(-5, -29, 10, 55, steel);
  r(-2, -29, 4, 14, ice);
  r(-6, -9, 12, 21, dark);
  r(-4, -7, 8, 14, hot ? "#ff7349" : "#5bb9d6");
  r(-3, 2, 6, 4, "#fff");
  r(-7, 15, 14, 4, gold);
  r(-4, 23, 8, 6, hot ? "#ff7038" : ice);
  if (hot)
    for (const d of [-1, 1])
      for (let j = 0; j < 5; j++) {
        const t = (frame + j * 6) % 30;
        r(
          d * 23 + Math.sin(t) * 3,
          -20 - t,
          5,
          6,
          t < 7 ? "#ff9c38" : "#1c243788",
        );
      }
  c.restore();
}
function warship(e: E) {
  c.save();
  c.translate(Math.round(e.x), Math.round(e.y));
  const dark = "#0c1a30",
    line = "#a1bacb",
    hot = e.hp <= bossLife() / 2;
  const cycle = Math.round((hot ? 72 : 94) / pressure());
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d, 1);
    for (let j = 0; j < 19; j++) {
      const a = j * 5,
        h = 23 - Math.max(0, j - 12) * 3;
      r(a, -h + 5, 5, 2 * h + 4, "#071f35");
      r(a, -h, 5, h * 2, dark);
      r(a, 3 - h, 5, h * 2 - 6, e.flash ? "#e6efff" : "#677c91");
      r(a, h - 6, 5, 3, "#f28b50");
      r(a, -h + 3, 5, 2, line);
      const k = (frame + j * 7) % 18;
      r(a, h + k, 4, 3, "#caf8ff80");
    }
    r(18, -14, 56, 25, "#27394d");
    r(20, -11, 52, 18, "#506779");
    for (const a of [24, 33, 70]) {
      r(a, -9, 6, 15, dark);
      r(a, -7, 5, 3, line);
      r(a, 1, 5, 3, line);
    }
    const remaining =
      ((d === -1 ? cycle : Math.floor(cycle / 2)) - (e.age % cycle) + cycle) %
      cycle;
    const lit = remaining < 16;
    r(43, -13, 24, 24, dark);
    r(46, -10, 18, 18, line);
    r(48, -8, 14, 12, lit ? "#ff7844" : "#344960");
    for (const a of [49, 57]) {
      r(a, 2, 5, 21, dark);
      r(a + 1, 3, 2, 18, line);
      if (lit) r(a, 21, 5, 4, "#ffe982");
    }
    if (hot)
      for (let j = 0; j < 6; j++) {
        const t = (e.age + 5 * j) % 30;
        r(
          35 + Math.sin(t) * 4,
          -12 - t,
          7,
          8,
          t < 10 ? "#ff9539" : "#243044bb",
        );
      }
    c.restore();
  }
  r(-20, -17, 40, 33, dark);
  r(-17, -14, 34, 25, line);
  r(-14, -11, 28, 18, "#334659");
  for (let i = -2; i <= 2; i++) r(i * 5 - 2, -4, 4, 5, "#ffd774");
  r(-3, -36, 6, 25, dark);
  r(-10, -29, 20, 3, line);
  r(-2, -36, 4, 4, "#ff6a44");
  c.restore();
}
function cityDetail(){
 r(0,0,360,fieldHeight,"#596269");
 for(let k=0;k<10;k++){
 const yy=(k*110+frame*1.36)%1100-110;
 r(0,yy,360,18,"#303b44");r(0,yy+8,360,2,"#a5a28c");
 r(138,yy,84,110,"#303a43");r(178,yy+25,3,22,"#c8bd8d");r(178,yy+65,3,22,"#c8bd8d");
 for(const side of [0,1]){
 const xx=side?230:8;const variant=(k*7+side*3)%4;
 r(xx,yy+21,122,83,"#89908d");
 if(variant===0){r(xx+5,yy+28,110,65,"#43584d");for(let n=0;n<7;n++){const tx=xx+12+(n*37)%98,ty=yy+34+(n*19)%48;r(tx+3,ty+4,13,12,"#30433d");r(tx,ty,13,12,"#68865e");}r(xx+52,yy+28,8,65,"#b6b6a0");}
 else {for(let b=0;b<(variant===2?1:2);b++){const bx=xx+6+b*56,w=variant===2?103:48,h=43+(k*13+b*17)%22;const by=yy+28+(b*9)%14;r(bx+7,by+8,w,h,"#35414b");r(bx,by,w,h,"#adb9bf");r(bx+3,by+3,w-6,h-6,"#647985");r(bx+5,by+5,w-10,3,"#d1d9d9");for(let n=0;n<Math.floor(w/9)-1;n++)r(bx+6+n*9,by+h-8,5,3,"#b3d8de");r(bx+8,by+13,17,13,"#394e5a");r(bx+10,by+15,13,9,"#9aaeb6");}}
 }
 for(const dx of [142,215]){r(dx,yy+24,2,70,"#abb5b6");r(dx-3,yy+28,8,3,"#d2d6c7");}
 }
}
const stageArtNames=["thunder-city.webp",...Array.from({length:9},(_,i)=>"thunder-stage-"+String(i+2).padStart(2,"0")+".webp")];
const stageArt=stageArtNames.map(name=>{const img=new Image();img.src=import.meta.env.BASE_URL+name;return img;});
function battlefield(){
 const art=stageArt[stage];
 if(art?.complete&&art.naturalWidth){const h=360*art.naturalHeight/art.naturalWidth;const offset=(frame*1.36)%h;for(let yy=offset-h;yy<fieldHeight;yy+=h)c.drawImage(art,0,yy,360,h);r(0,0,360,fieldHeight,"#08152233");return;}
 if(stage===0){cityDetail();return;}
 const palettes=["#52636a","#62594d","#c0d4dc","#222b43","#514044","#687e8c","#b69a65","#365b43","#242345","#52637b"];
 r(0,0,360,fieldHeight,palettes[stage]);
 for(let k=0;k<9;k++){
  const yy=(k*90+frame*1.36)%810-90;
  if(stage===0||stage===3||stage===8){
   r(132,yy,96,90,"#252f39");r(179,yy,2,34,"#d6cda0");
   for(const xx of [0,236])for(let b=0;b<2;b++){
    const bx=xx+9+b*56,h=45+(k*17+b*9)%21;
    r(bx+5,yy+12,47,h,"#202c35");r(bx,yy+7,47,h,stage===8?"#584777":"#89979e");
    r(bx+3,yy+10,41,h-6,"#53636e");
    for(let w=0;w<4;w++)r(bx+5+w*9,yy+13,5,3,stage===0?"#a7d6df":stage===3?"#ffc66c":"#e180ff");
   }
  }else if(stage===1||stage===4){
   for(const xx of [10,246]){
    r(xx,yy+4,104,78,"#343d43");r(xx+4,yy+8,96,65,"#7b7f7e");
    for(let n=0;n<3;n++){r(xx+12+n*29,yy+15,19,45,"#303d45");r(xx+15+n*29,yy+19,13,36,stage===4?"#ff7637":"#a6b8bf");}
   }
   r(150,yy,5,90,"#24282b");r(205,yy,5,90,"#24282b");r(150,yy+20,60,5,"#9d8a70");
  }else if(stage===2||stage===5){
   r(116,yy,128,90,"#56636d");r(178,yy,4,42,"#f3f5ed");
   for(const xx of [12,256]){r(xx,yy+8,92,66,"#e1e9eb");r(xx+5,yy+13,82,56,"#8c9da9");r(xx+18,yy+25,56,24,"#536b7b");}
  }else if(stage===6||stage===7){
   for(let n=0;n<8;n++){const xx=(n*73+k*31)%360;const y=yy+(n*19)%85;r(xx,y,22,12,stage===6?"#8e714b":"#234637");r(xx+3,y-5,16,12,stage===6?"#c6a976":"#588353");}
   r(145,yy,70,90,stage===6?"#9b8059":"#68705b");
  }else{
   r(20,yy+4,320,78,"#283b52");r(27,yy+10,306,64,"#8499aa");
   for(let n=0;n<6;n++){r(40+n*48,yy+18,36,45,"#3c5269");r(43+n*48,yy+20,30,4,"#71e6ff");}
   r(0,yy+82,360,4,"#8bf4ff");
  }
 }
}
function groundUnit(e:E){
 if(sprite("ground-"+String(e.turret?6+stage%3:e.ship===2?4:1+stage%3).padStart(2,"0"),e.x,e.y,e.turret?30:e.ship===2?44:26,e.turret?30:e.ship===2?92:50,false,!!e.flash))return;
  c.save();c.translate(Math.round(e.x),Math.round(e.y));
  if(e.turret){r(-13,-13,26,26,'#343d43');r(-10,-10,20,20,e.flash?'#fff':'#89949b');c.rotate(Math.atan2(y-e.y,x-e.x)-Math.PI/2);r(-7,-7,14,14,'#45565d');r(-3,0,6,22,'#c4cdd0');c.restore();return;}
  const big=e.ship===2, w=big?20:11,h=big?46:25;
  r(-w-2,-h,w*2+4,h*2,"#202a30");
  for(const d of [-1,1]){
    r(d*(w-4)-4,-h,8,h*2,"#24282b");
    for(let k=-h;k<h;k+=6)r(d*(w-4)-3,k,6,3,"#778078");
  }
  r(-w+4,-h+3,w*2-8,h*2-6,e.flash?"#fff":"#67765a");
  r(-w+7,-h+6,w*2-14,h*2-12,"#899477");
  for(const y of big?[-22,17]:[0]){
    r(-8,y-9,16,18,"#303c36");r(-6,y-7,12,14,"#9da68c");
    r(-2,y+3,4,19,"#303a38");r(-1,y+3,2,16,"#bbc3a6");
  }
  c.restore();
}
function helicopter(e:E){
 if(sprite("enemy-"+String(7+stage%2).padStart(2,"0"),e.x,e.y,46,52,true,!!e.flash))return;
 c.save();c.translate(e.x,e.y);c.rotate(Math.PI);
 r(-5,-17,10,29,e.flash?'#fff':'#697d69');r(-3,-14,6,9,'#a6d8e1');
 r(-2,10,4,19,'#394b40');r(-8,25,16,3,'#899c83');
 for(const d of [-1,1]){r(d*10-4,-3,8,13,'#283b36');r(d*10-3,-2,6,9,'#8d9b83');}
 c.save();c.rotate(frame*.55);r(-23,-2,46,4,'#d0e5e999');r(-2,-23,4,46,'#d0e5e999');c.restore();
 r(-3,-3,6,6,'#d8e4d7');c.restore();
}
function drawPickup(px:number,py:number,label:string){
 const color=({R:"#ff5345",L:"#38baff",H:"#c08aff",B:"#ff8b42",P:"#ffdf68","+":"#77ffb0",W:"#a1dfff"} as Record<string,string>)[label]||"#fff";
 c.save();c.translate(Math.round(px),Math.round(py));
 c.shadowColor=color;c.shadowBlur=5;
 c.fillStyle="#081725";c.beginPath();c.moveTo(-14,-8);c.lineTo(-8,-14);c.lineTo(8,-14);c.lineTo(14,-8);c.lineTo(14,8);c.lineTo(8,14);c.lineTo(-8,14);c.lineTo(-14,8);c.closePath();c.fill();c.strokeStyle=color;c.lineWidth=1.5;c.stroke();c.shadowBlur=0;
 const poly=(pts:number[][],fill:string)=>{c.beginPath();pts.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.fillStyle=fill;c.fill();};
 if(label==="R"){for(const d of [-1,0,1]){c.save();c.rotate(d*.48);r(-2,-9,4,15,color);r(-1,-9,2,8,"#fff1c5");poly([[-3,-8],[0,-12],[3,-8]],color);c.restore();}}
 else if(label==="L"){r(-5,-11,10,22,"#24659a");r(-2,-11,4,22,"#b9faff");r(-1,-11,2,22,"#fff");}
 else if(label==="H"){c.lineCap="round";for(const [w,col] of [[7,"#7045ae"],[4,color],[1.5,"#fff"]] as [number,string][]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(-8,9);c.bezierCurveTo(11,5,-9,-4,7,-9);c.stroke();}poly([[3,-11],[11,-12],[9,-4]],"#e8caff");}
 else if(label==="P"){poly([[-10,1],[0,-10],[10,1],[5,1],[5,10],[-5,10],[-5,1]],color);poly([[-7,0],[0,-7],[7,0],[0,-2]],"#fff6c0");}
 else if(label==="W"){for(const d of [-1,1]){c.save();c.translate(d*6,1);poly([[0,-10],[6,6],[2,4],[0,9],[-2,4],[-6,6]],color);r(-1,-5,2,8,"#fff");c.restore();}}
 else if(label==="B"){c.fillStyle="#b85c29";c.beginPath();c.arc(0,2,9,0,Math.PI*2);c.fill();c.fillStyle=color;c.beginPath();c.arc(-2,0,6,0,Math.PI*2);c.fill();r(-2,-10,5,5,"#dce4e8");r(2,-12,4,3,"#fff3a0");}
 else {r(-10,-8,20,16,"#d9e8e4");r(-3,-7,6,14,"#36b87c");r(-8,-3,16,6,"#36b87c");}
 c.restore();
}
function draw() {
  fitField();
  battlefield();
  light(c, stage, frame);
  for(const e of enemies) if(e.ship) groundUnit(e);
  for (const w of wrecks) {
    c.save();
    c.translate(w.x, w.y);
    c.rotate((26 - w.t) * 0.14);
    if (!w.ship && w.t > 9) plane(0, 0, true, w.t / 34);
    for (let j = 0; j < 10; j++) {
      const radius = 30 - w.t;
      r(
        Math.sin(j * 2.4) * radius - 4,
        Math.cos(j * 2.4) * radius - 4,
        9,
        9,
        w.t < 9 ? "#384654aa" : j % 2 ? "#ff7842" : "#ffdc67",
      );
    }
    c.restore();
  }
  for (const e of enemies) {
    if (e.ship) continue;
    if(e.helicopter && !e.boss) helicopter(e);
    else if (!e.boss) plane(e.x, e.y, true, 0.9, !!e.flash, !!e.scout);
    else {
      if (naval) warship(e);
      else if (sprite('boss-'+String(stage+1).padStart(2,'0'),e.x,e.y,110,90,false,!!e.flash)) { /* retain module overlays and health bar */ }
      else if (stage >= 5)
        airframe(
          c,
          stage,
          e.x,
          e.y,
          frame,
          e.hp / bossLife(),
          !!e.flash,
          maps[stage][6],
        );
      else flagship(e);
      if(!naval){
        const parts=e.modules??[Math.ceil(bossLife()*.18),Math.ceil(bossLife()*.18)];
        for(const side of [-1,1]){
          const p=parts[side===-1?0:1],xx=e.x+side*30;
          r(xx-10,e.y-9,20,19,p?"#26394b":"#28282c");
          r(xx-7,e.y-6,14,12,p?"#d6b45d":"#51413d");
          if(p){r(xx-3,e.y+4,6,14,"#9eb7c8");r(xx-10,e.y-14,20*p/Math.ceil(bossLife()*.18),3,"#ffb64c");}
          else {r(xx-5,e.y-4,10,7,"#1b1d22");r(xx-2,e.y-3,4,4,"#ff6b32");}
        }
      }
      r(30, 51, 300, 25, "#06182bdd");
      c.font = "bold 13px system-ui";
      c.fillStyle = "#ffe9ac";
      c.fillText(
        naval ? "玄潮 · 雙舷交替" : maps[stage][1] + " · " + maps[stage][2],
        38,
        67,
      );
      r(30, 73, 300, 5, "#122234");
      r(30, 73, (300 * e.hp) / bossLife(), 5, "#ff685e");
    }
  }
  for(const p of items) drawPickup(p.x,p.y,p.label);
  if (escort) {
    for (const dx of [-31, 31]) plane(x + dx, y + 21, false, 0.62);
    r(0, fieldHeight-4, 360 * Math.min(1, escort / 720), 4, "#ffcb6b");
  }
  if (guard > 0) {
    c.strokeStyle = "#8cf8ff";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x, y, 24, 0, Math.PI * 2);
    c.stroke();
  }
  if (spin) {
    c.save();
    c.translate(x, y);
    c.scale(Math.cos((spin * Math.PI) / 33), 1);
    plane(0, 0, false);
    c.restore();
    c.strokeStyle = "#fff6a4";
    c.beginPath();
    c.arc(x, y, 30 + (66 - spin) * 3, 0, 7);
    c.stroke();
  } else if (guard <= 0 || damageFlash <= 0 || frame % 8 < 5)
    plane(x, y, false);
  if(hp>0 && hp<=2){
    c.save();
    for(let j=0;j<6;j++){const t=(frame+j*7)%42; c.globalAlpha=(1-t/42)*.48;c.fillStyle=hp===1?"#30343c":"#9ba5ae";c.beginPath();c.arc(x+Math.sin((frame-t)*.12+j)*5,y+13+t*.65,2+t*.13,0,Math.PI*2);c.fill();}
    c.restore();
  }
  if(hp===1 && frame%12<5){r(x-7,y+8,3,5,"#ff9d39");r(x+5,y+13,2,4,"#fff4a0");}
  if(hp===3 && frame%45<4)r(x-7,y+8,2,3,"#ffca66");
  if (damageFlash > 0) r(0, 0, 360, fieldHeight, "#ff47262b");
  for (const b of shots) {
    if(b.homing && !b.red){
      c.save();c.lineCap='round';c.lineJoin='round';c.beginPath();const trail=b.trail??[];const first=trail[0]??{x:b.x-b.dx*3,y:b.y-b.dy*3};c.moveTo(first.x,first.y);for(const p of trail)c.lineTo(p.x,p.y);c.lineTo(b.x,b.y);
      c.strokeStyle='#a348ff66';c.lineWidth=18;c.stroke();c.strokeStyle='#bb55ff';c.lineWidth=9;c.stroke();c.strokeStyle='#f1caff';c.lineWidth=4;c.stroke();c.restore();r(b.x-3,b.y-3,6,6,'#fff0ff');continue;
    }
    if(b.laser){r(b.x-5,b.y-5,10,82,'#279dff88');r(b.x-2,b.y-5,4,82,'#bafaff');continue;}
    if (b.damage) {
      if(!b.red){c.save();for(let j=1;j<=5;j++){c.globalAlpha=(6-j)*.10;c.fillStyle=j<3?"#ffb55c":"#b5c5d4";c.beginPath();c.arc(b.x-b.dx*j*.7,b.y-b.dy*j*.7,2+j*.7,0,Math.PI*2);c.fill();}c.restore();}
      r(b.x - 6, b.y - 6, 12, 29, b.homing?"#a466ff99":"#32baff99");
      r(b.x - 4, b.y - 6, 8, 21, b.homing?"#e7beff":"#a8faff");
      r(b.x - 2, b.y - 4, 4, 15, "white");
      continue;
    }
    if (!b.red) r(b.x - 2, b.y, 4, 22, "#7ffbff77");
    r(
      b.x - 4,
      b.y - 4,
      8,
      b.red ? 8 : 14,
      b.red ? "#ff3349" : model === 0 ? "#ff5840" : "#67ffff",
    );
    r(b.x - 2, b.y - 2, 4, b.red ? 4 : 10, "#fffad8");
  }
  for (const s of sparks) {
    const age=Math.max(0,26-s.t), radius=5+age*1.15, alpha=Math.min(1,s.t/12);
    c.save();c.globalAlpha=alpha;
    const glow=c.createRadialGradient(s.x,s.y,0,s.x,s.y,radius);
    glow.addColorStop(0,"#fffbd0");glow.addColorStop(.25,"#ffce63");glow.addColorStop(.55,"#f66b28");glow.addColorStop(1,"#ef481000");
    c.fillStyle=glow;c.fillRect(s.x-radius,s.y-radius,radius*2,radius*2);
    for(let j=0;j<12;j++){const a=j*2.399, d=age*(.7+(j%4)*.3);r(s.x+Math.cos(a)*d,s.y+Math.sin(a)*d,Math.max(1,4-age*.12),Math.max(1,4-age*.12),j%3?"#ffb44d":"#fff5bd");}
    c.restore();
  }
  if(spin){
    const age=66-spin;
    c.save();c.globalAlpha=Math.max(0,spin/66)*.65;
    for(let j=0;j<3;j++){const radius=12+age*5-j*19;if(radius<=0)continue;c.strokeStyle=j===0?"#fff2ad":"#ffb74d";c.lineWidth=3+j;c.beginPath();c.arc(x,y,radius,0,Math.PI*2);c.stroke();}
    c.restore();
  }
  if (upgrade) {
    c.fillStyle = "#ffef92";
    c.font = "bold 14px monospace";
    c.fillText(
      fleet[model][1] + " P" + power + " ↑",
      Math.min(281, Math.max(5, x - 32)),
      y - 38,
    );
  }
  if (finale) {
    const radius = (52 - finale) * 2;
    c.strokeStyle = "#ffda8399";
    c.save();c.globalAlpha=Math.min(.22,finale/180);c.fillStyle="#ffcf80";c.fillRect(0,0,360,fieldHeight);c.restore();
    c.lineWidth = 3;
    c.beginPath();
    c.arc(burst.x, burst.y, radius, 0, 7);
    c.stroke();
    for (let j = 0; j < 32; j++) {
      const dist = radius * (0.5 + (j % 5) * 0.15);
      r(
        burst.x + Math.cos(j * 2.4) * dist,
        burst.y + Math.sin(j * 2.4) * dist,
        6,
        6,
        j % 2 ? "#ff9344" : "#fff5a2",
      );
    }
  }
  if (naval && wave === 7 && enemies[0]?.age < 100) {
    r(77, 254, 206, 38, "#07192de6");
    c.font = "bold 17px system-ui";
    c.fillStyle = "#ffcd77";
    c.fillText("玄潮艦現身 · 炸彈就緒", 91, 279);
  }
  if (state === "run") {
    c.font = "bold 13px system-ui";
    if (endless) {
      r(239, 80, 91, 20, "#05172bd9");
      c.fillStyle = "#9bf9ff";
      c.fillText(
        "第 " + (sector + 1) + " 戰 · " + maps[stage][0].slice(0, 2),
        244,
        95,
      );
    }
    if (combo >= 2) {
      r(30, 80, 136, 22, "#05172bd9");
      r(30, 101, (136 * ttl) / 150, 2, "#ffcf4d");
      c.fillStyle = "#ffde72";
      c.fillText(combo + " 連擊　+" + bonus, 37, 96);
    }
  }
  if (frame < 112 && state === "run" && !endless) {
    c.save();
    c.globalAlpha = Math.min(1, (112 - frame) / 25);
    r(89, 215, 182, 44, "#071b31df");
    r(89, 215, 3, 44, maps[stage][6]);
    c.font = "bold 17px system-ui";
    c.fillStyle = "#fff2bc";
    c.textAlign = "center";
    c.fillText(
      String(stage + 1).padStart(2, "0") + "　" + maps[stage][0],
      180,
      243,
    );
    c.restore();
  }
  roll.disabled = cool > 0 || bombs===0;
  roll.textContent = spin
    ? "旋轉中"
    : cool
      ? "↻ " + Math.ceil(cool / 60) + "s"
      : "炸彈 ×"+bombs;
  hud.textContent =
    "HP " + "■".repeat(Math.max(0,Math.min(4,hp))) + "□".repeat(4-Math.max(0,Math.min(4,hp))) +
    " P" +
    power +
    "　" +
    (wave === 7 ? "BOSS" : "WAVE " + wave + "/6") +
    "　" +
    String(score).padStart(6, "0");
}
let last = 0,
  acc = 0;
function loop(t: number) {
  acc += Math.min(t - last, 80);
  last = t;
  while (acc >= 1000 / 60) {
    acc -= 1000 / 60;
    if (state === "run") step();
  }
  if (state === "run") draw();
  requestAnimationFrame(loop);
}
setupHangar();
lobby();
void offline();
requestAnimationFrame(loop);
