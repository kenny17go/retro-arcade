import { writeFileSync, readdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { deflateSync, crc32 } from "node:zlib";
const num = (n) => {
  let b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
};
function chunk(k, v) {
  let d = Buffer.concat([Buffer.from(k), v]);
  return Buffer.concat([num(v.length), d, num(crc32(d))]);
}
for (const n of [192, 512]) {
  let data = [];
  for (let y = 0; y < n; y++) {
    data.push(0);
    for (let x = 0; x < n; x++) {
      const u = Math.floor((x * 32) / n),
        v = Math.floor((y * 32) / n),
        a = Math.min(u, 31 - u);
      const pad =
        (a >= 5 && v >= 8 && v < 21) ||
        (a >= 3 && v >= 10 && v < 23) ||
        (a >= 2 && v >= 14 && v < 24);
      const color =
        !pad || (v >= 21 && a >= 11)
          ? "10172c"
          : (u >= 8 && u <= 9 && v >= 12 && v <= 17) ||
              (v >= 14 && v <= 15 && u >= 6 && u <= 11)
            ? "151a31"
            : u >= 22 && u <= 24 && v >= 12 && v <= 14
              ? "ce5b40"
              : u >= 18 && u <= 20 && v >= 15 && v <= 17
                ? "207996"
                : v >= 19
                  ? "ce8839"
                  : v < 11
                    ? "fff1b8"
                    : "ffcf60";
      data.push(...Buffer.from(color, "hex"));
    }
  }
  writeFileSync(
    "dist/" + (n === 192 ? "small" : "icon") + ".png",
    Buffer.concat([
      Buffer.from("89504e470d0a1a0a", "hex"),
      chunk(
        "IHDR",
        Buffer.concat([num(n), num(n), Buffer.from([8, 2, 0, 0, 0])]),
      ),
      chunk("IDAT", deflateSync(Buffer.from(data))),
      chunk("IEND", Buffer.alloc(0)),
    ]),
  );
}
const files = readdirSync("dist", { recursive: true }).filter(
  (f) => f !== "assets" && f !== "sw.js",
);
const hash = createHash("sha256");
files.forEach((f) => hash.update(readFileSync("dist/" + f)));
writeFileSync(
  "dist/sw.js",
  `
const prefix='tank-release-'+self.registration.scope, key=prefix+'${hash.digest("hex").slice(0, 12)}'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(${JSON.stringify(["./", ...files])}.map(path=>new Request(path,{cache:"reload"})))).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope)&&!e.request.url.startsWith(self.registration.scope+'preview/'))e.respondWith(caches.open(key).then(c=>c.match(e.request,{ignoreSearch:e.request.mode==="navigate"})).then(r=>r||fetch(e.request)))}
`,
);
