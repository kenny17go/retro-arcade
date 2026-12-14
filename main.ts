/// <reference types="vite/client" />
import "./style.css";
import { summary, guidePages } from "./guide.ts";
import {
  Game,
  sector,
  sectors,
  bosses,
  traits,
  missions,
  map,
  starts,
  B,
  valid,
  Ticker,
} from "./engine.ts";
import { poster, renderer } from "./art.ts";
import { read, save, unlock, sound, controls, reset, input } from "./shared.ts";
const $ = (id: string) => document.getElementById(id)!;
const sel = (id: string) => $(id) as HTMLSelectElement;
const mode = sel("mode"),
  diff = sel("diff"),
  level = sel("level"),
  modal = $("modal") as HTMLDialogElement,
  board = $("board") as HTMLCanvasElement,
  view = renderer(board);
poster($("cover") as HTMLCanvasElement);
const prefs = read("tank.v1", {
  mode: 0,
  diff: 1,
  volume: 50,
  swap: false,
  auto: true,
  high: 0,
  max: 1,
  log: [] as string[],
});
const honors = read<Record<string, boolean>>("tank.honors", {});
const badges = read<Record<string, number>>("tank.medals", {});
const badgeKey = (n: number) =>
  [mode.selectedIndex, diff.selectedIndex, n].join("/");
function refreshBadges() {
  Array.from(level.options).forEach(
    (o, i) =>
      (o.textContent =
        "第 " +
        (i + 1) +
        " 關 · " +
        sectors[sector(i + 1)] +
        (honors[badgeKey(i + 1)]
          ? " ◆ "
          : (i + 1) % 10 === 0
            ? " 挑戰 "
            : " ") +
        "★".repeat(badges[badgeKey(i + 1)] || 0)),
  );
}
diff.onchange = refreshBadges;
const persist = () => save("tank.v1", prefs);
mode.selectedIndex = prefs.mode;
diff.selectedIndex = prefs.diff;
let g: Game | undefined,
  paused = false,
  editor = false,
  brush = 1,
  custom = read("tank.custom", map(7)),
  next: Ticker | undefined;
function menu() {
  g = undefined;
  next = undefined;
  editor = paused = false;
  modal.close();
  reset();
  $("home").hidden = false;
  $("game").hidden = true;
  $("high").textContent = "BEST " + String(prefs.high).padStart(6, "0");
  level.innerHTML = Array.from(
    { length: prefs.max },
    (_, i) => "<option>第 " + (i + 1) + " 關 / 50</option>",
  ).join("");
  level.selectedIndex = prefs.max - 1;
  hint();
}
function hint() {
  refreshBadges();
  $("stageRow").style.display = mode.selectedIndex >= 3 ? "none" : "flex";
  $("hint").textContent =
    mode.selectedIndex === 1
      ? "同機雙人需鍵盤或第二支手把。WASD ＋ 空白鍵　／　方向鍵 ＋ Enter，可在設定互換。"
      : "守住 ◆ 基地，清除所有敵軍。拾取 ★ 升級、◇ 護盾、＋ 修復。6 秒內連續擊破可加分，基地與全隊無傷可得三星。";
  const n = level.selectedIndex + 1;
  if (mode.selectedIndex < 3 && n % 10 === 0)
    $("hint").textContent =
      "◆ 加分挑戰　" +
      bosses[sector(n)] +
      " · " +
      traits[sector(n)] +
      "　" +
      missions[sector(n)] +
      " 並過關可加 500 分。未達成也能解鎖下一關。";
}
mode.onchange = level.onchange = hint;
function popup(title: string, html: string, actions: [string, () => void][]) {
  modal.innerHTML = "<h2>" + title + "</h2>" + html;
  actions.forEach(([name, fn], i) => {
    let b = document.createElement("button");
    b.textContent = name;
    if (!i) b.className = "gold";
    b.onclick = () => {
      modal.close();
      fn();
    };
    modal.append(b);
  });
  if (!modal.open) modal.showModal();
}
modal.oncancel = (e) => {
  if (g) e.preventDefault();
};
function help(done: () => void) {
  const pages = guidePages(prefs.swap);
  popup(
    "遊戲說明",
    '<div id="guide"><div id="topics"></div><div id="chapter"></div></div>',
    [[g ? "返回暫停選單" : "回出擊準備", done]],
  );
  const topics = $("topics"),
    chapter = $("chapter");
  pages.forEach(([name, html], i) => {
    const b = document.createElement("button");
    b.textContent = name;
    b.onclick = () => {
      for (const other of Array.from(topics.children))
        other.setAttribute("aria-pressed", String(other === b));
      chapter.innerHTML = html;
      chapter.scrollTop = 0;
    };
    topics.append(b);
  });
  const touch =
    matchMedia("(pointer: coarse)").matches ||
    (navigator.maxTouchPoints > 0 && !matchMedia("(pointer: fine)").matches);
  (topics.children[touch ? 1 : 0] as HTMLButtonElement).click();
  modal.scrollTop = 0;
}
$("help").onclick = () => help(() => {});
function settings(done: () => void) {
  popup(
    "操作設定",
    '<label>音量<input id="vol" type="range" value="' +
      prefs.volume +
      '"></label><label>互換雙人鍵位<input id="swap" type="checkbox"></label><label>自動進入下一關<input id="auto" type="checkbox"></label><p><span id="binding"></span><br>手把左搖桿或十字鍵 ＋ A<br>手機左移動、右長按連射。P 暫停。</p>',
    [["完成", done]],
  );
  $("binding").innerHTML = summary(prefs.swap);
  for (const k of ["swap", "auto"] as const) {
    const e = $(k) as HTMLInputElement;
    e.checked = prefs[k];
    e.onchange = () => {
      prefs[k] = e.checked;
      $("binding").innerHTML = summary(prefs.swap);
      persist();
    };
  }
  $("vol").oninput = () => {
    prefs.volume = +($("vol") as HTMLInputElement).value;
    unlock();
    sound(2, prefs.volume);
    persist();
  };
}
$("settings").onclick = () => settings(() => {});
$("records").onclick = () =>
  popup(
    "最近戰績",
    prefs.log.map((t) => "<p>" + t + "</p>").join("") || "<p>尚無戰績</p>",
    [["返回", () => {}]],
  );
function show(edit = false) {
  reset();
  $("home").hidden = true;
  $("game").hidden = false;
  $("tools").hidden = !edit;
  $("game").className =
    (navigator.maxTouchPoints ? "touch " : "") + (edit ? "editing" : "");
  $("mission").textContent = "";
  $("pause").textContent = edit ? "返回" : "Ⅱ 暫停";
}
function start(n: number, score = 0) {
  unlock();
  show();
  editor = paused = false;
  next = undefined;
  modal.close();
  prefs.mode = mode.selectedIndex;
  prefs.diff = diff.selectedIndex;
  persist();
  const seed = prefs.mode === 3 ? Math.floor(Math.random() * 1e6) : n;
  g = new Game(
    Math.min(50, n),
    prefs.diff,
    prefs.mode,
    prefs.mode === 4 ? custom : map(seed),
  );
  view.clear();
  g.level = n;
  g.score = score;
  g.fx = (p, k) => {
    view.fx(p, k);
    if (k === 5) navigator.vibrate?.(35);
    sound(k, prefs.volume);
  };
  sound(3, prefs.volume);
}
$("go").onclick = () =>
  start(mode.selectedIndex >= 3 ? 1 : level.selectedIndex + 1);
function pause() {
  if (editor) {
    custom = read("tank.custom", map(7));
    menu();
    return;
  }
  if (!g || g.result) return;
  if (paused && modal.open) {
    paused = false;
    modal.close();
    return;
  }
  paused = true;
  reset();
  popup(
    "已暫停",
    "<p>" +
      sectors[sector(g.level)] +
      "　第 " +
      g.level +
      " 關" +
      (g.challenge
        ? "<br>" +
          bosses[sector(g.level)] +
          " · " +
          traits[sector(g.level)] +
          "<br>◆ " +
          g.objective +
          " 並通關 +500"
        : "") +
      "<br>金邊精英額外加 150 分<br>★ 升級　◇ 護盾　＋ 修復<br>❄ 凍結敵軍 4 秒　» 全隊速射 7 秒<br>回出擊準備後需重新挑戰本關。</p>",
    [
      [
        "繼續",
        () => {
          paused = false;
        },
      ],
      ["遊戲說明", () => help(pause)],
      ["設定", () => settings(pause)],
      ["重試", () => start(g!.level)],
      ["出擊準備", menu],
    ],
  );
}
controls($("pad"), $("fire"), () => {
  if (modal.open && $("guide")) return;
  if (g && (!modal.open || !modal.querySelector("#vol"))) pause();
});
$("pause").onclick = pause;
document.onvisibilitychange = () => {
  if (document.hidden && g && !paused && !g.result) pause();
};
function finish(a: Game) {
  const win = a.result === "win",
    more = win && (a.mode === 3 || (a.mode !== 4 && a.level < 50));
  if (win && a.mode < 3) {
    const key = badgeKey(a.level);
    if (a.reward) {
      honors[key] = true;
      save("tank.honors", honors);
    }
    badges[key] = Math.max(badges[key] || 0, a.medals);
    save("tank.medals", badges);
  }
  prefs.high = Math.max(prefs.high, a.score);
  if (more && a.mode < 3) prefs.max = Math.max(prefs.max, a.level + 1);
  prefs.log.unshift(
    new Date().toLocaleDateString() +
      "　" +
      mode.selectedOptions[0].text +
      " " +
      a.level +
      "　" +
      (win ? "勝" : "敗") +
      "　" +
      a.score,
  );
  prefs.log.length = Math.min(prefs.log.length, 10);
  persist();
  const proceed = () => start(a.level + 1, a.score);
  popup(
    win ? (more ? "防守成功" : "任務完成") : "任務失敗",
    (win && a.mode < 3
      ? "<strong style='color:#ffc14f'>" +
        "★".repeat(a.medals) +
        "☆".repeat(3 - a.medals) +
        "</strong>"
      : "") +
      "<p>第 " +
      a.level +
      " 關　擊破 " +
      a.kills +
      "　分數 " +
      a.score +
      "<br>抵銷 " +
      a.blocks +
      " 次　最高連擊 " +
      a.bestCombo +
      (a.bossDown ? "<br>首領擊破 +1000" : "") +
      (a.eliteKills ? "<br>精英擊破 " + a.eliteKills : "") +
      (a.challenge
        ? "<br>◆ " + a.objective + (a.reward ? "　達成 +500" : "　未達成")
        : "") +
      "</p>",
    [
      [more ? "下一關" : "重新挑戰", more ? proceed : () => start(a.level)],
      ["回出擊準備", menu],
    ],
  );
  if (more && prefs.auto) {
    modal.querySelector("p")!.append("　3 秒後出發");
    next = new Ticker(180, proceed);
  }
}
$("edit").onclick = () => {
  editor = true;
  show(true);
  $("tools").innerHTML = "";
  function paint() {
    view.draw(custom);
    $("hud").textContent = valid(custom)
      ? "編輯地圖 · 自動保存　◆ 基地固定"
      : "通路封閉，請打通出生點與基地";
  }
  ["清除", "磚牆", "鋼牆", "水域", "森林", "冰面", "隨機", "試玩"].forEach(
    (s, i) => {
      const b = document.createElement("button");
      b.textContent = s;
      $("tools").append(b);
      b.onclick = () => {
        if (i === 7) {
          if (valid(custom)) {
            mode.selectedIndex = 4;
            start(1);
          }
          return;
        }
        if (i === 6) {
          custom = map(Math.floor(Math.random() * 1e6));
          save("tank.custom", custom);
          paint();
          return;
        }
        brush = i;
        for (const e of Array.from($("tools").children))
          e.classList.toggle("on", e === b);
      };
      if (i === brush) b.click();
    },
  );
  paint();
};
function mark(e: PointerEvent) {
  if (!editor || !e.buttons) return;
  const b = board.getBoundingClientRect(),
    x = Math.floor(((e.clientX - b.left) * 21) / b.width),
    y = Math.floor(((e.clientY - b.top) * 15) / b.height),
    i = y * 21 + x;
  if (x < 0 || x >= 21 || y < 0 || y >= 15 || i === B || starts.includes(i))
    return;
  custom[i] = brush;
  view.draw(custom);
  $("hud").textContent = valid(custom)
    ? "通路正常 · 已保存"
    : "通路封閉，請打通出生點與基地";
  if (valid(custom)) save("tank.custom", custom);
}
board.onpointerdown = (e) => {
  board.setPointerCapture(e.pointerId);
  mark(e);
};
board.onpointermove = mark;
let last = 0,
  acc = 0;
function frame(t: number) {
  acc += Math.min(90, t - last);
  last = t;
  while (acc >= 1000 / 60) {
    acc -= 1000 / 60;
    if (next) next.update();
    else if (g && !paused && !g.result) {
      g.step([input(0, prefs.swap), input(1, prefs.swap)]);
      if (g.result) {
        const ended = g;
        next = new Ticker(27, () => {
          next = undefined;
          finish(ended);
        });
      }
    }
  }
  if (g && !paused && !modal.open) {
    view.draw(g.m, g);
    const split =
      $("game").classList.contains("touch") &&
      matchMedia("(orientation: landscape)").matches;
    const gap = split ? "\n" : "　";
    const h =
      "關 " +
      g.level +
      gap +
      "◆ " +
      g.base +
      gap +
      g.units
        .filter((v) => v.id >= 0)
        .map((u) => u.id + 1 + "P ♥" + u.hp + " ★" + u.star)
        .join(split ? "\n" : " ") +
      gap +
      "敵 " +
      (g.left + g.units.filter((v) => v.id < 0).length) +
      gap +
      g.score;
    const boss = g.leader;
    const info = [
      boss
        ? bosses[boss.boss - 1] +
          (split ? "\n" : " ") +
          (boss.intro ? "登場中" : boss.hp + "/" + boss.maxHp)
        : sectors[sector(g.level)],
      g.progress,
      g.frozen ? "凍結 " + Math.ceil(g.frozen / 60) + "s" : "",
      g.rapid ? "速射 " + Math.ceil(g.rapid / 60) + "s" : "",
    ]
      .filter(Boolean)
      .join(split ? "\n" : "　");
    if ($("mission").textContent !== info) $("mission").textContent = info;
    if ($("hud").textContent !== h) $("hud").textContent = h;
  }
  requestAnimationFrame(frame);
}
menu();
requestAnimationFrame(frame);
async function offlineStatus() {
  const label = $("offline");
  try {
    if (!("serviceWorker" in navigator) || !import.meta.env.PROD) throw Error();
    const reg = await navigator.serviceWorker.register("./sw.js", {
      updateViaCache: "none",
    });
    const check = async () => {
      const ready = await navigator.serviceWorker.ready;
      const resources = [
        "./",
        "./index.html",
        "./icon.png",
        "./small.png",
        "./manifest.webmanifest",
        ...Array.from(
          document.querySelectorAll("script[src],link[rel=stylesheet]"),
          (e) => e.getAttribute("src") || e.getAttribute("href")!,
        ),
      ];
      const keys = (await caches.keys()).filter((k) =>
        k.startsWith("tank-release-" + ready.scope),
      );
      for (const key of keys) {
        const cache = await caches.open(key);
        if (
          (await Promise.all(resources.map((f) => cache.match(f)))).every(
            Boolean,
          )
        ) {
          label.className = "ready";
          label.textContent = "● 已可離線遊玩";
          return;
        }
      }
      label.className = "";
      label.textContent = "請連線重新開啟，完成離線更新";
    };
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      check().catch(() => {});
    });
    await check();
  } catch {
    label.textContent = "離線功能尚未就緒，請連線重試";
  }
}
void offlineStatus();

// iOS embedded browsers can interpret consecutive taps on the gutters as zoom.
const surface = $("game");
function guardGesture(e: Event) {
  if (e.cancelable && !(e.target as Element).closest("button,input,select"))
    e.preventDefault();
}
for (const type of [
  "dblclick",
  "gesturestart",
  "gesturechange",
  "gestureend",
  "touchend",
])
  surface.addEventListener(type, guardGesture, { passive: false });
