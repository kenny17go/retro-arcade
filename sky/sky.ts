import { scoreMusic, silence } from "./music.ts";
import { landscape, airframe, platform, pattern, light } from "./worlds.ts";
import "./menu.css";
import { flightPoster } from "../flightPoster.ts";
flightPoster(
  document.querySelector<HTMLCanvasElement>("#cover")!.getContext("2d")!,
  true,
);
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
let gunAudio: AudioContext | undefined;
const gunBuffers = new Map<boolean, AudioBuffer>();
function gunshot(heavy:boolean){
 try{
 gunAudio??=new AudioContext();
 if(gunAudio.state!=="running"){void gunAudio.resume().catch(()=>{});return}
 const a=gunAudio,t=a.currentTime;
 let b=gunBuffers.get(heavy);
 if(!b){b=a.createBuffer(1,Math.floor(a.sampleRate*(heavy?.13:.045)),a.sampleRate);const d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3);gunBuffers.set(heavy,b);}
 const n=a.createBufferSource(),filter=a.createBiquadFilter(),gain=a.createGain();n.buffer=b;filter.type="lowpass";filter.frequency.value=heavy?850:2400;gain.gain.value=heavy?.075:.035;n.connect(filter).connect(gain).connect(a.destination);n.start(t);
 }catch{}
}
const canvas = document.querySelector<HTMLCanvasElement>("#flight canvas")!,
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
  turrets?: [number,number];
  scout?: boolean;
  lane?: number;
  path?: number;
  flash?: number;
  hp: number;
  boss: boolean;
  age: number;
};
type Bullet = P & { damage?: number; dx: number; dy: number; red: boolean };
let bank = 0,
  escort = 0,
  kills = 0,
  items: (P & { label: string })[] = [];
let x = 180,
  y = 520,
  hp = 4,
  score = 0,
  best = Math.max(read("azure.best", 0), read("azure.best8", 0)),
  frame = 0,
  guard = 0,
  state = "menu",
  wave = 0;
let enemies: E[] = [],
  shots: Bullet[] = [],
  sparks: (P & { t: number })[] = [];
const wing = document.querySelector<HTMLButtonElement>("#wing")!,
  roll = document.querySelector<HTMLButtonElement>("#roll")!;
const rollLabel=document.createElement("span");
rollLabel.textContent="迴旋";
for(const node of Array.from(roll.childNodes))if(node.nodeType===3)node.remove();
roll.append(rollLabel);
const hand = document.querySelector<HTMLButtonElement>("#hand")!;
let leftPilot = read("azure.leftPilot", false);
function handLabel() {
  roll.classList.toggle("right", leftPilot);
  hand.textContent =
    (leftPilot ? "左手操控 · 右下迴旋" : "右手操控 · 左下迴旋") + "　⇄";
}
handLabel();
hand.onclick = () => {
  leftPilot = !leftPilot;
  save("azure.leftPilot", leftPilot);
  handLabel();
};
let spread = read("azure.wide", false),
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
  save("azure.wide", spread);
  wingLabel();
};
function evade() {
  if (state !== "run" || cool) return;
  spin = 96;
  cool = 600;
  guard = Math.max(guard, 108);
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
  ["海燕", "均衡", "#41cbe0"],
  ["金翼", "廣角", "#ffbc38"],
  ["紫電", "機砲重擊", "#8395a8"],
];
let model = read("azure.model", 0);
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
      save("azure.model", model);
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
    ? "迴旋<br>立即充能"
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
  ["珊瑚海峽", "蒼鷹", "扇形齊射", "#085477", "#167799", "#12638a", "#b5a88b"],
  ["夕照群礁", "赤隼", "交錯雙翼", "#713f54", "#a15c57", "#874757", "#ff8149"],
  ["極光冰灣", "白鯨", "旋轉星環", "#246077", "#75b6c9", "#4193af", "#cbf9ff"],
  ["雨夜軍港", "雷鴞", "三連追擊", "#112743", "#254266", "#153753", "#b393fd"],
  ["熔岩群島", "焰凰", "半血變陣", "#3f2634", "#783d39", "#58343b", "#ff5061"],
  ["霜脊雪嶺", "霜隼", "冰晶分岔", "#375776", "#537493", "#7292ae", "#98efff"],
  ["流金沙海", "砂蠍", "沙漏交錯", "#995537", "#b77948", "#cf9256", "#ffb849"],
  ["翡翠天塹", "青蛇", "蛇行追擊", "#164744", "#226257", "#358573", "#83df81"],
  ["霓虹都會", "夜蝠", "霓光柵欄", "#171e42", "#273059", "#363775", "#df93ff"],
  ["雲端要塞", "天穹", "三段變陣", "#443565", "#654d84", "#87689a", "#ff805d"],
];
const lastZone = maps.length - 1;
const select = document.querySelector<HTMLSelectElement>("#stage")!;
// The live five-stage client must never receive a stage index above four.
const previous = read("azure.campaign", { max: 0, scores: [] as number[] });
const current = read("azure.campaign8", { max: 0, scores: [] as number[] });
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
difficulty.selectedIndex = read("azure.level", 1);
let stage = record.max,
  storyStage = stage,
  endless = false,
  sector = 0,
  combo = 0,
  ttl = 0,
  peak = 0,
  damage = 0,
  bonus = 0;
const earned = read<number[][]>("azure.stars", []),
  updated = read<number[][]>("azure.stars8", []);
const medals = Array.from({ length: 4 }, (_, d) =>
  maps.map((_, i) => Math.max(earned[d]?.[i] || 0, updated[d]?.[i] || 0)),
);
const runs = read("azure.survival8", [0, 0, 0, 0]);
const level = () => difficulty.selectedIndex;
const pressure = () =>
  [0.8, 1, 1.24, 1.48][level()] + Math.min(0.8, sector * 0.08);
const bossLife = () =>
  Math.round((naval ? 144 : stage === 3 ? 104 : 100 + stage * 12) * pressure());
function bankRun() {
  runs[level()] = Math.max(runs[level()], score);
  save("azure.survival8", runs);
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
  save("azure.level", level());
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
    "蒼潮飛行隊",
    brief +
      `
  <span class="tips">
    <b>移動</b><span>拖曳或使用方向鍵，自動連射</span>
    <b>迴旋</b><span>第二指輕點或按空白鍵清彈</span>
    <b>道具</b><span class="items"><span><i>P</i> 升級</span><span><i>W</i> 僚機</span><span><i>＋</i> 修復</span></span>
  </span>`,
    "開始出擊",
  );
}
select.onchange = () => {
  stage = Number(select.value);
  lobby();
};
setupHangar();
lobby();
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
        k.startsWith("azure:" + reg.scope),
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
void offline();
play.addEventListener("click", () => {
  unlock();
  try { gunAudio??=new AudioContext(); void gunAudio.resume().catch(()=>{}); } catch {}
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
    save("azure.stars8", medals);
    record.scores[stage] = Math.max(record.scores[stage], score);
    record.max = Math.max(record.max, Math.min(lastZone, stage + 1));
    save("azure.campaign8", record);
  }
  stages();
  if (win && stage < lastZone) select.value = String(stage + 1);

  best = Math.max(score, best);
  save("azure.best8", best);
  sound(win ? 3 : 6, 60);
  overlay(
    win
      ? stage === lastZone
        ? "全線制霸"
        : stage === 0
          ? "海峽突破"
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
        hp: wave > 3 ? 3 : 2,
        boss: false,
        age: 0,
      });
  } else if (frame === 1800) {
    wave = 7;
    scoreMusic(stage, true);
    enemies.push({ x: 180, y: -70, boss: true, hp: bossLife(), age: 0 });
  }
  if(frame%300===150 && wave>0 && wave<=6){
    const side=wave%2?1:-1;
    for(let i=0;i<3;i++)enemies.push({x:180+side*160,y:-25-i*36,lane:side,path:5,hp:2,boss:false,age:0,scout:true});
  }
  frame++;
  if (escort > 0) escort--;
  items = items.filter((p) => {
    p.y += 1.65;
    p.x += Math.max(-1.6, Math.min(1.6, (x - p.x) / 60));
    if (Math.hypot(p.x - x, p.y - y) < 32) {
      if (p.label === "+") hp = Math.min(4, hp + 1);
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
  if (frame % (model===2?18:12) === 0) gunshot(model===2);
  if (model === 1) {
    const width = power === 3 ? 3 : power;
    if (frame % 12 === 0)
      for (let n = -width; n <= width; n++)
        shots.push({
          x: x + n * 5,
          y: y - 12,
          dx: n * 0.93,
          dy: -8,
          red: false,
        });
  } else if (model === 2) {
    if (frame % [0, 11, 8, 6][power] === 0)
      shots.push({ x, y: y - 20, dx: 0, dy: -11, red: false, damage: 3 });
    if (power === 3 && frame % 16 === 0)
      for (const d of [-1, 1])
        shots.push({ x: x + d * 12, y: y - 11, dx: 0, dy: -9, red: false });
  } else {
    if (power >= 2 && frame % 8 === 0)
      shots.push({ x, y: y - 20, dx: 0, dy: -9, red: false });
    if (power === 3 && frame % 12 === 0)
      for (const d of [-1, 1])
        shots.push({
          x: x + 14 * d,
          y: y - 8,
          dx: d * 1.1,
          dy: -8,
          red: false,
        });

    if (frame % 8 === 0)
      for (const dx of [-8, 8])
        shots.push({ x: x + dx, y: y - 18, dx: 0, dy: -8, red: false });
  }
  for (const e of enemies) {
    e.age++;
    e.flash = Math.max(0, (e.flash || 0) - 1);
    if (e.ship) {
      e.y += 1.36;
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
      e.turrets ??= [Math.ceil(bossLife()*.18),Math.ceil(bossLife()*.18)];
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
      e.y += (e.scout ? 2.1 : 1.65) + wave * 0.13;
      const lane = e.lane ?? 0;
      if(e.path===5)e.x=180+lane*(160-110*Math.sin(Math.min(Math.PI,e.age/95)));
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
        : 119;
    const tick = e.age % Math.max(28, Math.round(interval / pressure()));
    if (
      e.y > 62 &&
      e.y < 490 &&
      (tick === 0 || (e.boss && stage === 3 && (tick === 12 || tick === 24)))
    ) {
      const angle = Math.atan2(y - e.y, x - e.x);
      let angles = [angle];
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
      for (const [j,dir] of angles.entries()) {
        const side=j%2;
        if(e.boss&&e.turrets&&e.turrets[side]<=0&&j%3!==0)continue;
        shots.push({
          x: e.x+(e.boss&&e.turrets?(side?25:-25):0),
          y: e.y,
          dx: Math.cos(dir) * 2.55 * Math.sqrt(pressure()),
          dy: Math.sin(dir) * 2.55 * Math.sqrt(pressure()),
          red: true,
        });
      }
    }
    if (!e.ship && Math.hypot(e.x - x, e.y - y) < (e.boss ? 42 : 22)) hit();
  }
  shots = shots.filter((b) => {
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
          Math.abs(a.y - b.y) <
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
        if(e.boss&&!naval&&e.turrets&&Math.abs(b.x-e.x)>16){const side=b.x>e.x?1:0;const old=e.turrets[side];e.turrets[side]=Math.max(0,old-(b.damage??1));if(old>0&&!e.turrets[side]){score+=300;sparks.push({x:e.x+(side?25:-25),y:e.y,t:26});}}
        e.hp = Math.max(0, e.hp - (b.damage ?? 1));
        if (e.boss && !e.flash && frame % 3 === 0) sound(1, 10);
        e.flash = 4;
        if (!e.hp) {
          if (e.boss) {
            burst = { x: e.x, y: e.y };
            finale = 52;
          } else wrecks.push({ x: e.x, y: e.y, t: 26, ship: !!e.ship });
          if (e.ship)
            items.push({ x: e.x, y: e.y, label: e.ship === 2 ? "+" : "P" });
          else if (!e.boss && ++kills % 3 === 0)
            items.push({
              x: e.x,
              y: e.y,
              label: ["P", "W", "+"][Math.floor(kills / 3 - 1) % 3],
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
  enemies = enemies.filter((e) => e.hp > 0 && e.y < fieldHeight+40);
  sparks = sparks.filter((s) => --s.t > 0);
  if (hp <= 0) end(false);
  else if (finale) shots = [];
}
function r(x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}
function plane(
  px: number,
  py: number,
  enemy: boolean,
  size = 1,
  flash = false,
  scout = false,
) {
  const paint = flash
      ? "#fff"
      : enemy
        ? scout
          ? "#ea9b31"
          : "#df4e39"
        : size < 1 && spread
          ? "#b9ff65"
          : fleet[model][2],
    trim = enemy ? "#ffcb6a" : "#f5f4da";
  c.save();
  c.translate(Math.round(px), Math.round(py));
  c.scale(size * (enemy ? 1 : 1 - Math.abs(bank) * 0.13), enemy ? -size : size);
  if (scout) c.scale(0.77, 1.08);
  const kind=enemy?(scout?1:0):model;
  const base=flash?"#fff":enemy?(scout?"#b49b62":"#697a4e"):["#788d69","#b9b8a4","#637e93"][kind];
  const poly=(pts:number[][],fill:string)=>{c.beginPath();pts.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle="#23343c";c.lineWidth=1;c.stroke()};
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    poly(kind===1?[[2,-8],[12,-5],[23,1],[22,6],[8,5],[3,9]]:[[2,-9],[13,-8],[20,-4],[21,2],[16,5],[3,6]],base);
    poly([[2,10],[10,12],[11,15],[2,16]],base);
    r(5,-6,10,2,"#ffffff38");r(5,3,12,1,"#263b4166");
    r(14,-3,5,5,enemy?"#b34c37":"#e6e4ce");r(15,-2,3,3,enemy?"#e6d7ac":"#39536d");
    if(kind===2){poly([[8,-13],[14,-13],[16,-6],[15,10],[9,12],[7,3]],base);r(9,-10,4,13,"#ffffff30");r(8,-15,8,3,"#343d42");r(5,-16,14,1,"#d5e0dc99");}
    c.restore();
  }
  poly([[-2,-19],[2,-19],[5,-12],[4,5],[2,18],[-2,18],[-4,5],[-5,-12]],base);
  r(-3,-12,6,4,"#343e40");r(-2,-11,4,2,"#b9c3b9");
  poly([[-2,-6],[2,-6],[3,1],[1,5],[-1,5],[-3,1]],"#315665");
  r(-1,-5,2,5,"#b6d9df");r(-1,8,2,9,"#ffffff45");
  const blade=[10,6,2,7][frame%4];
  r(-10,-19,20,1,"#dce6df55");r(-blade,-19,blade*2,2,"#d9ded0");r(-2,-21,4,4,"#c0a05a");
  if (!enemy && frame % 8 < 2)
    for (const dx of [-8, 8]) r(dx - 2, -13, 4, 7, "#fff596");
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
      const blade = [4, 8, 11, 7][frame % 4];
      r(a - blade, b + 32, blade * 2, 2, "#fff5cfcc");
      r(a - 2, b + 31, 4, 5, gold);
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

// Original cached high-detail ocean terrain, independent of combat entities.
let terrain: HTMLCanvasElement | undefined;
let terrainStage = -1;
function pacific() {
 if (!terrain || terrainStage !== stage) {
 terrainStage=stage; terrain=document.createElement("canvas"); terrain.width=720;terrain.height=1280;
 const g=terrain.getContext("2d")!;let seed=12345+stage*7919;
 const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
 g.fillStyle=["#07578c","#176c87","#174c78","#254b66","#164b75","#466b80","#385e69","#175b55","#243d55","#183c50"][stage];g.fillRect(0,0,720,1280);
 for(let i=0;i<26000;i++){g.fillStyle=i%3===0?"#69c9e52a":"#001d4922";g.fillRect(rand()*720,rand()*1280,2+rand()*13,1+rand()*3)}
 for(let n=0;n<4;n++){const side=n%2?720:0,cy=180+n*300,rx=115+rand()*100,ry=100+rand()*70;
 for(let j=0;j<5;j++){g.beginPath();for(let k=0;k<=100;k++){const t=k*Math.PI/50,rad=1+.09*Math.sin(t*7+n)+.05*Math.cos(t*13);const x=side+Math.cos(t)*(rx-j*9)*rad,y=cy+Math.sin(t)*(ry-j*9)*rad;k?g.lineTo(x,y):g.moveTo(x,y)}g.closePath();g.fillStyle=(stage===5?["#4889a2","#91c5d5","#e4eef0","#b9c9c8","#819e9d"]:stage===6?["#448c91","#79b4a4","#e4d8ac","#bd9861","#81774a"]:stage>=8?["#285c70","#477b82","#a2b5a4","#7b8a77","#3c5147"]:["#158eac","#62d8d0","#e8efcf","#c7b17a","#326b3d"])[j];g.fill()}
 for(let k=0;k<300;k++){const x=side+(side?-1:1)*rand()*(rx-48),y=cy+(rand()-.5)*(ry-40)*1.6;if(((x-side)/(rx-40))**2+((y-cy)/(ry-30))**2>1)continue;g.fillStyle="#183d2d";g.fillRect(x+3,y+4,10,9);g.fillStyle=["#46863c","#6a9e42","#255b36"][k%3];g.fillRect(x,y,10,8);g.fillStyle="#a4b94b";g.fillRect(x+2,y,4,2)}
 if(n===1||n===3){
 const bx=side?720:0,dir=side?-1:1;
 g.save();g.translate(bx,cy);g.scale(dir,1);
 const block=(x:number,y:number,w:number,h:number,col:string)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
 if([1,3,8].includes(stage)){
 for(let j=0;j<3;j++){block(12,-65+j*44,rx+35,12,"#3a4a50");block(12,-67+j*44,rx+35,3,"#a5aaa0");block(rx+42,-80+j*44,24,36,"#263b46");block(rx+45,-76+j*44,18,28,"#81908c");block(rx+49,-69+j*44,10,8,"#384a51")}
 }else if([2,6,9].includes(stage)){
 block(18,-80,48,160,"#303d43");block(21,-77,42,154,"#727a75");for(let j=0;j<10;j++)block(41,-73+j*15,3,8,"#e2dfc3");
 for(let j=0;j<4;j++){block(78,-65+j*36,35,25,"#273d3d");block(80,-67+j*36,31,21,"#87968a");block(94,-67+j*36,2,21,"#c4c7ad")}
 }else if([4,5,7].includes(stage)){
 for(let j=0;j<7;j++){const ax=25+rand()*70,ay=-70+rand()*140;g.beginPath();g.ellipse(ax,ay,14,11,0,0,7);g.fillStyle="#263d3a";g.fill();g.beginPath();g.ellipse(ax-2,ay-3,11,8,0,0,7);g.fillStyle=stage===5?"#c3d2d0":"#778c68";g.fill()}
 }else{for(let j=0;j<4;j++){block(22+j*22,-25,16,20,"#4c5d4d");block(23+j*22,-27,14,14,"#a4a58b")}}
 g.restore();
 }
 if(n===1&&stage===0){g.fillStyle="#777e79";g.fillRect(570,cy-65,100,32);g.fillStyle="#e3e1c8";for(let j=0;j<6;j++)g.fillRect(575+j*15,cy-50,8,2);for(let j=0;j<3;j++){g.fillStyle="#394c4d";g.fillRect(580+j*35,cy+5,26,20);g.fillStyle="#a5b4ad";g.fillRect(582+j*35,cy+6,22,10)}}
 }
 }
 const off=(frame*1.4)%640;for(let yy=off-640;yy<fieldHeight;yy+=640)c.drawImage(terrain,0,yy,360,640);
}

function ocean() {
  r(0, 0, 360, fieldHeight, maps[stage][3]);
  for (let i = 0; i < 160; i++)
    r(
      (i * 173) % 360,
      (i * 91 + frame * 2) % fieldHeight,
      3 + (i % 14),
      2,
      maps[stage][i % 2 ? 4 : 5],
    );
  for (let i = 0; i < 5; i++) {
    const a = i % 2 ? 345 : 12,
      b = ((frame * 1.35 + i * 180) % 900) - 120;
    if (stage === 3) {
      r(a - 33, b - 70, 66, 140, "#25344a");
      for (let j = 0; j < 6; j++) {
        r(a - 28, b - 65 + j * 22, 55, 18, "#43536a");
        r(a - 25, b - 61 + j * 22, 48, 3, "#ffcf72");
      }
      continue;
    }
    for (let j = -12; j <= 12; j++) {
      const w = 66 - j * j * 0.4 + 9 * Math.sin(j + i);
      for (const [v, f] of [
        "#17a4ad",
        "#7ad3c1",
        "#f7cf89",
        "#448966",
        "#276352",
      ].entries())
        if (w > v * 9)
          r(
            a - w + v * 9,
            b + j * 6,
            2 * (w - v * 9),
            6,
            stage === 2
              ? ["#69bace", "#cdfdff", "#f7ffff", "#aed0e0", "#91afcb"][v]
              : stage === 4
                ? ["#d85428", "#ffb13a", "#63363a", "#492533", "#211e2b"][v]
                : stage === 1
                  ? ["#db7754", "#ffbd76", "#ef9655", "#744442", "#43273b"][v]
                  : f,
          );
    }
    if (stage !== 0 && stage !== 1) continue;
    for (let j = 0; j < 12; j++) {
      let tx = a + Math.sin(j * 8 + i) * 19,
        ty = b + Math.cos(j * 3) * 37;
      r(tx - 1, ty, 3, 8, "#193f37");
      r(tx - 5, ty - 1, 11, 3, "#66a948");
      r(tx - 2, ty - 4, 5, 9, "#92ba53");
    }
  }
  if (stage > 0)
    for (let i = 0; i < 44; i++)
      r(
        (i * 71 + frame * 0.3) % 360,
        (i * 147 + frame * [0, 1, 1.4, 6, 639][stage]) % fieldHeight,
        stage === 1 ? 12 : 2,
        stage === 3 ? 10 : 2,
        ["", "#ffecaa66", "#ffffffaa", "#adcfff77", "#ff8133bb"][stage],
      );
}
function draw() {
  fitField();
  pacific();
  light(c, stage, frame);
  for (const e of enemies)
    if (e.ship) {

      const big = e.ship === 2,
        w = big ? 21 : 11,
        h = big ? 48 : 27;
      c.save();
      c.translate(Math.round(e.x), Math.round(e.y));
      for (let i = 0; i < 9; i++)
        for (const d of [-1, 1])
          r(d * (w + i) - 2, -h - i * 4 + (frame % 4), 4, 5, "#b6f4ff78");
      r(-w - 2, -h, w * 2 + 4, h * 2, "#182837");
      r(-w, -h + 2, w * 2, 2 * h - 5, e.flash ? "#fff" : "#657e85");
      if (big) {
        r(-14, -45, 24, 88, "#364a57");
        for (let j = -40; j < 40; j += 10) r(-4, j, 2, 6, "#ffda82");
        for (let j of [-29, 22]) {
          r(-12, j, 20, 2, "#e4d8aa");
          r(-3, j - 5, 2, 12, "#e4d8aa");
        }
      }
      const a = big ? 10 : -6;
      r(a, -12, 12, 24, "#233847");
      r(a + 1, -9, 9, 16, "#b9c8c4");
      r(a + 3, -5, 5, 7, "#304560");
      r(-w, h - 4, 2 * w, 3, "#87958d");
      if(big){r(-17,-42,30,80,"#777b70");r(-15,-40,2,76,"#d7d5b9");for(let j=-36;j<38;j+=10)r(-2,j,2,6,"#e5dfbf");r(11,-17,8,29,"#37474b");r(13,-15,4,10,"#a7b6b5");for(const yy of [-32,30]){r(-20,yy,7,7,"#35474c");r(-18,yy-4,2,10,"#b4c0b6")}}
      else{for(const yy of [-17,13]){r(-6,yy,12,9,"#35464b");r(-2,yy-5,2,13,"#b9c1b5");r(2,yy-5,2,13,"#b9c1b5")}}
      c.restore();
    }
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
    if (!e.boss) plane(e.x, e.y, true, 0.9, !!e.flash, !!e.scout);
    else {
      if (naval) warship(e);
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
      if(!naval){for(const dx of [-34,-20,20,34]){r(e.x+dx-4,e.y-13,8,22,"#38474a");r(e.x+dx-2,e.y-11,4,17,"#a0aaa0");const blade=[4,7,10,6][frame%4];r(e.x+dx-blade,e.y+10,blade*2,2,"#e3e5d0bb");}}
      if(!naval&&e.turrets)for(let j=0;j<2;j++){const tx=e.x+(j?25:-25);if(!e.turrets[j]){r(tx-7,e.y-7,14,14,'#18252dcc');r(tx-3,e.y-12-(frame%18),6,9,'#39434a99')}r(tx-12,e.y+36,24,3,'#17252d');r(tx-12,e.y+36,24*e.turrets[j]/Math.ceil(bossLife()*.18),3,'#ffc76a')}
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
  for (const p of items) {
    c.save();c.translate(Math.round(p.x),Math.round(p.y));
    const repair=p.label==="+",powerup=p.label==="P",accent=repair?"#8be4a1":powerup?"#f2c66b":"#9bd7f2";
    c.shadowColor=accent;c.shadowBlur=5;
    r(-14,-14,28,28,"#26352e");c.shadowBlur=0;
    r(-12,-12,24,24,accent);r(-10,-10,20,20,"#34453e");
    r(-9,-9,18,2,"#ffffff40");r(-9,8,18,1,"#101d23");
    if(repair){r(-7,-7,14,13,"#e5e6d5");r(-3,-9,6,3,"#a9b3a2");r(-2,-5,4,9,"#b33d36");r(-5,-2,10,3,"#b33d36");}
    else if(powerup){for(const dx of [-5,2]){r(dx,-6,4,12,"#b88c42");r(dx,-8,4,3,"#e9d29b");r(dx+1,-5,1,9,"#fff0b2");r(dx,4,4,2,"#5e5036");}}
    else{for(const dx of [-5,5]){r(dx-1,-8,3,13,"#dce4d7");r(dx-4,-3,9,4,"#9fbac0");r(dx-3,3,7,2,"#b7c6c4");}}
    c.fillStyle=accent;c.font="bold 8px monospace";c.textAlign="center";c.fillText(repair?"R":p.label,0,11);c.restore();
  }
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
    const dive=new URLSearchParams(location.search).get("loop")==="down";
    const angle=(96-spin)/96*Math.PI*2*(dive?-1:1),face=Math.cos(angle),pitch=Math.sin(angle);
    const rise=Math.min(150,Math.max(0,dive?fieldHeight-70-y:y-70))*(1-face)/2;
    c.translate(0,dive?rise:-rise);
    const zoom=1+.85*(1-face)/2;
    // Pitch about the wing axis: project longitudinal and vertical coordinates.
    const project=(p:number[])=>[p[0]*zoom,(p[1]*face-p[2]*pitch)*zoom];
    const poly=(pts:number[][],color:string)=>{
      c.fillStyle=color;c.beginPath();
      pts.forEach((p,i)=>{const q=project(p);if(i)c.lineTo(q[0],q[1]);else c.moveTo(q[0],q[1]);});
      c.closePath();c.fill();
    };
    const body=["#668b92","#b69a54","#8395a8"][model]||"#668b92";
    poly([[-3,-12,0],[-24,1,0],[-23,6,0],[-4,3,0],[4,3,0],[23,6,0],[24,1,0],[3,-12,0]],face>=0?body:"#b4b7a5");
    poly([[-2,10,0],[-11,15,0],[-10,19,0],[10,19,0],[11,15,0],[2,10,0]],body);
    poly([[-4,-17,0],[-4,10,0],[-2,19,0],[2,19,0],[4,10,0],[4,-17,0]],face>=0?body:"#c5c6b5");
    poly([[0,-19,0],[0,-13,5],[0,7,4],[0,19,0],[0,5,-3],[0,-13,-3]],"#9aa89e");
    if(face>=0)poly([[-3,-10,3],[3,-10,3],[3,1,4],[-3,1,4]],"#456575");
    else poly([[-2,-9,-3],[2,-9,-3],[2,8,-3],[-2,8,-3]],"#777e72");
    poly([[0,10,0],[0,18,0],[0,18,8],[0,13,7]],"#697c73");
    poly([[-10,-19,0],[10,-19,0],[10,-19,1],[-10,-19,1]],"#d5d7c7");
    c.restore();
    c.strokeStyle = "#fff6a4";
    c.beginPath();
    const radius=Math.max(1,Math.min(150,Math.max(0,dive?fieldHeight-70-y:y-70))/2);
    c.ellipse(x,y+(dive?radius:-radius),8,radius,0,dive?-Math.PI/2:Math.PI/2,(dive?-Math.PI/2:Math.PI/2)+angle,dive);
    c.stroke();
  } else if (guard <= 0 || damageFlash <= 0 || frame % 8 < 5)
    plane(x, y, false);
  if (damageFlash > 0) r(0, 0, 360, fieldHeight, "#ff47262b");
  for (const b of shots) {
    const heavy=!!b.damage&&!b.red;
    const len=b.red?7:heavy?17:12;
    c.save();c.translate(b.x,b.y);
    c.rotate(Math.atan2(b.dx,-b.dy));
    r(-2,0,4,len+5,b.red?"#e56b3033":"#ffb53b55");
    r(heavy?-3:-1,-3,heavy?6:3,len,b.red?"#ed6837":heavy?"#d49a48":"#ffcc64");
    r(-1,-3,2,heavy?9:5,"#fff3b5");
    if(heavy)r(-2,5,4,3,"#a46a36");
    c.restore();
  }
  if(hp<4&&frame%3===0){
    for(let j=0;j<(4-hp)*3;j++){
      const t=(frame+j*7)%24;
      c.fillStyle=t<5&&hp<2?"#ff9b44":"#26313b66";
      c.beginPath();c.arc(x+Math.sin(j+frame*.08)*5,y+12+t,2+t*.15,0,Math.PI*2);c.fill();
    }
  }
  for (const s of sparks) {
    const glow=c.createRadialGradient(s.x,s.y,1,s.x,s.y,Math.max(8,26-s.t/2));glow.addColorStop(0,'#fff9bf');glow.addColorStop(.35,'#ffb52c');glow.addColorStop(1,'#ff531100');c.fillStyle=glow;c.fillRect(s.x-28,s.y-28,56,56);
    if (s.t > 8) {
      r(s.x - 9, s.y - 8, 18, 16, "#ff592d");
      r(s.x - 6, s.y - 5, 12, 10, "#fff599");
    }
    for (let j = 0; j < 9; j++)
      r(
        s.x + Math.cos(j * 2.4) * s.t,
        s.y + Math.sin(j * 2.4) * s.t,
        5,
        5,
        j % 2 ? "#ffe577" : "#ff803d",
      );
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
    c.fillText("玄潮艦現身 · 迴旋就緒", 91, 279);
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
  roll.disabled = cool > 0;
  rollLabel.textContent = spin
    ? "旋轉中"
    : cool
      ? "↻ " + Math.ceil(cool / 60) + "s"
      : "迴旋";
  hud.textContent =
    "♥ " +
    hp +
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
requestAnimationFrame(loop);
