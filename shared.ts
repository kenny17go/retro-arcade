export function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback;
  } catch {
    return fallback;
  }
}
export function save(key: string, data: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    console.warn("無法儲存");
  }
}
let audio: AudioContext;
export function unlock() {
  try {
    audio ??= new AudioContext();
    void audio.resume();
  } catch {}
}
export function sound(k: number, v: number) {
  if (!audio || !v) return;
  const a = audio.createOscillator(),
    gain = audio.createGain(),
    t = audio.currentTime;
  a.type = k === 6 || k === 5 || k === 1 ? "sawtooth" : "square";
  a.frequency.value = [185, 105, 490, 330, 1250, 160, 92, 380, 720][k];
  a.frequency.exponentialRampToValueAtTime(
    [45, 28, 980, 660, 390, 32, 23, 86, 1080][k],
    t + 0.12,
  );
  gain.gain.value = v * 0.00065;
  gain.gain.exponentialRampToValueAtTime(
    0.0001,
    t + (k === 6 || k === 5 || k === 1 ? 0.26 : 0.14),
  );
  a.connect(gain).connect(audio.destination);
  a.start();
  a.stop(t + 0.28);
  if (k === 6 || k === 5 || k === 0) {
    const n = audio.createBufferSource(),
      b = audio.createBuffer(
        1,
        Math.floor(
          audio.sampleRate * (k === 6 ? 0.42 : k === 0 ? 0.045 : 0.16),
        ),
        audio.sampleRate,
      );
    const data = b.getChannelData(0);
    for (let i = 0; i < data.length; i++)
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
    const filter = audio.createBiquadFilter(),
      amp = audio.createGain();
    filter.frequency.value = k === 0 ? 1800 : 720;
    amp.gain.value = v * (k === 0 ? 0.001 : 0.004);
    n.buffer = b;
    n.connect(filter).connect(amp).connect(audio.destination);
    n.start();
  }
}
const keys = new Set<string>();
export let stick = -1,
  shoot = false;
export function reset() {
  keys.clear();
  stick = -1;
  shoot = false;
}
export function controls(
  pad: HTMLElement,
  fire: HTMLElement,
  pause: () => void,
) {
  window.onkeydown = (e) => {
    keys.add(e.code);
    if (!e.repeat && ["Escape", "KeyP"].includes(e.code)) pause();
  };
  window.onkeyup = (e) => keys.delete(e.code);
  window.onblur = reset;
  let finger = -1;
  const knob = pad.firstElementChild as HTMLElement;
  pad.onpointerdown = (e) => {
    if (finger !== -1) return;
    finger = e.pointerId;
    pad.setPointerCapture(finger);
    drag(e);
  };
  function drag(e: PointerEvent) {
    if (e.pointerId !== finger) return;
    const b = pad.getBoundingClientRect(),
      x = (e.clientX - b.left) / b.width - 0.5,
      y = (e.clientY - b.top) / b.height - 0.5;
    const ax = Math.abs(x), ay = Math.abs(y);
    if (Math.max(ax, ay) < 0.065) stick = -1;
    else if (stick >= 0 && Math.abs(ax - ay) < 0.045 &&
      (stick === 0 ? y < 0 : stick === 1 ? x > 0 : stick === 2 ? y > 0 : x < 0)) {
      // Keep current direction near diagonal boundaries.
    } else stick = direction(x, y, 0.065);
    let f = 27 / Math.max(0.27, Math.hypot(x, y));
    knob.style.transform = "translate(" + x * f * 2 + "%," + y * f * 2 + "%)";
  }
  pad.onpointermove = drag;
  const release = (e: PointerEvent) => {
    if (e.pointerId === finger) {
      finger = -1;
      stick = -1;
      knob.style.transform = "";
    }
  };
  pad.onlostpointercapture = pad.onpointerup = pad.onpointercancel = release;
  fire.onpointerdown = (e) => {
    fire.setPointerCapture(e.pointerId);
    shoot = true;
  };
  fire.onlostpointercapture = () => (shoot = false);
}
function direction(x: number, y: number, t = 0.45) {
  return Math.max(Math.abs(x), Math.abs(y)) < t
    ? -1
    : Math.abs(x) > Math.abs(y)
      ? x > 0
        ? 1
        : 3
      : y > 0
        ? 2
        : 0;
}
export function input(i: number, swap: boolean) {
  const alt = Boolean(i) !== swap;
  const codes = alt
    ? ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft", "Enter"]
    : ["KeyW", "KeyD", "KeyS", "KeyA", "Space"];
  const g = navigator.getGamepads?.()[i];
  let d = codes.slice(0, 4).findIndex((k) => keys.has(k));
  if (!i && stick >= 0) d = stick;
  if (g && d < 0) {
    d = [12, 15, 13, 14].findIndex((k) => g.buttons[k]?.pressed);
    if (d < 0) d = direction(g.axes[0], g.axes[1]);
  }
  return {
    d,
    fire: !!(keys.has(codes[4]) || g?.buttons[0]?.pressed || (!i && shoot)),
  };
}
