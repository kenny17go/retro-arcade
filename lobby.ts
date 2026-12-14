import { flightPoster } from "./flightPoster.ts";
import { poster } from "./art.ts";
poster(document.querySelector<HTMLCanvasElement>("#tank canvas")!);
const ctx = (q: string) =>
  document.querySelector<HTMLCanvasElement>(q)!.getContext("2d")!;
const logo = ctx("#logo");
const glyphs: Record<string, number[]> = {
  R: [30, 17, 17, 30, 20, 18, 17],
  E: [31, 16, 16, 30, 16, 16, 31],
  T: [31, 4, 4, 4, 4, 4, 4],
  O: [14, 17, 17, 17, 17, 17, 14],
  A: [14, 17, 17, 31, 17, 17, 17],
  C: [15, 16, 16, 16, 16, 16, 15],
  D: [30, 17, 17, 17, 17, 17, 30],
};
let offset = 2;
for (const letter of "RETRO ARCADE") {
  if (letter === " ") {
    offset += 10;
    continue;
  }
  glyphs[letter].forEach((row, y) => {
    for (let i = 0; i < 5; i++)
      if (row & (16 >> i)) {
        logo.fillStyle = offset < 70 ? "#aa4932" : "#22689a";
        logo.fillRect(offset + i * 2, y * 2 + 1, 2, 2);
        logo.fillStyle =
          offset < 70
            ? y < 3
              ? "#fff2a9"
              : "#ffc453"
            : y < 3
              ? "#edffff"
              : "#6ee5ed";
        logo.fillRect(offset + i * 2, y * 2, 2, 2);
      }
  });
  offset += 13;
}
flightPoster(ctx("#sky canvas"));
async function prepare() {
  const el = document.querySelector("#offline")!;
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) {
    el.textContent = "線上模式";
    return;
  }
  try {
    await Promise.all(
      ["./sw.js", "./sky/sw.js"].map(async (path) => {
        const reg = await navigator.serviceWorker.register(path, {
          updateViaCache: "none",
        });
        const worker = reg.installing || reg.waiting || reg.active;
        if (!worker) throw Error();
        if (worker.state !== "activated")
          await new Promise<void>((ok, fail) => {
            const check = () => {
              if (worker.state === "activated") ok();
              if (worker.state === "redundant") fail();
            };
            worker.addEventListener("statechange", check);
            check();
          });
        const key =
          (path.includes("sky/") ? "azure:" : "tank-release-") + reg.scope;
        const files = path.includes("sky/") ? ["./"] : ["./", "tank.html"];
        const stored = await Promise.all(
          (await caches.keys())
            .filter((k) => k.startsWith(key))
            .map(async (k) => {
              const cache = await caches.open(k);
              return (
                await Promise.all(
                  files.map((f) => cache.match(new URL(f, reg.scope))),
                )
              ).every(Boolean);
            }),
        );
        if (!stored.some(Boolean)) throw Error();
      }),
    );
    el.textContent = "● 兩款遊戲皆可離線";
    el.className = "ready";
  } catch {
    el.textContent = "請連線完成離線準備";
  }
}
void prepare();
