import { writeFileSync, readdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { deflateSync, crc32 } from "node:zlib";
if (process.argv.includes("--release")) {
  const html = readFileSync("sky-dist/index.html", "utf8")
    .replace("V2.1 Beta", "V2.1")
    .replace('href="../../"', 'href="../"')
    .replace('href="../../tank.html"', 'href="../tank.html"');
  if (
    !html.includes("V2.1") || html.includes("V2.1 Beta") ||
    !html.includes('href="../"') ||
    !html.includes('href="../tank.html"')
  )
    throw Error("Check Sky release label and lobby path");
  writeFileSync("sky-dist/index.html", html);
}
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
      const a = Math.abs((x / n) * 32 - 16),
        b = (y / n) * 32;
      const color =
        a < 2 && b > 3 && b < 28
          ? "ffdd81"
          : (a < 13 && b >= 11 + a * 0.2 && b < 17) ||
              (a < 6 && b > 23 && b < 26)
            ? "54e5e6"
            : a < 8 && b > 4 && b < 6
              ? "ffffff"
              : "072841";
      data.push(...Buffer.from(color, "hex"));
    }
  }
  writeFileSync(
    "sky-dist/" + (n === 192 ? "small" : "icon") + ".png",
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
const files = readdirSync("sky-dist", { recursive: true }).filter(
  (f) => f !== "assets" && f !== "sw.js",
);
const hash = createHash("sha256").update("reload-v1");
files.forEach((f) => hash.update(readFileSync("sky-dist/" + f)));
writeFileSync(
  "sky-dist/sw.js",
  `
const prefix='azure:'+self.registration.scope, key=prefix+'${hash.digest("hex").slice(0, 12)}'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(${JSON.stringify(["./", ...files])}.map(path=>new Request(path,{cache:"reload"})))).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(key).then(c=>c.match(e.request,{ignoreSearch:e.request.mode==="navigate"})).then(r=>r||fetch(e.request)))}
`,
);
