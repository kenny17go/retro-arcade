import { read, save } from "../shared.ts";
// Original eight-bar phrases. Numbers are semitones from the tonic, -1 is a rest.
const songs = [
  {
    name: "乘風",
    bpm: 126,
    key: 62,
    bass: [0, 7, 9, 5, 0, 4, 5, 7],
    lead: [
      4, 7, 9, -1, 12, 11, 7, 4, 2, 7, -1, 11, 9, 7, 4, -1, 9, 12, 16, 14, 12,
      -1, 9, 7, 5, 4, 2, 5, 7, -1, 2, -1,
    ],
  },
  {
    name: "風雪航線",
    bpm: 134,
    key: 60,
    bass: [0, 8, 3, 10, 0, 5, 8, 7],
    lead: [
      12, 7, 3, 7, 10, -1, 7, 5, 3, 8, 12, 15, 14, 12, 10, -1, 7, 10, 15, -1,
      19, 17, 15, 12, 14, 10, 5, 7, 10, -1, 14, -1,
    ],
  },
  {
    name: "午夜電流",
    bpm: 144,
    key: 57,
    bass: [0, 3, 8, 7, 5, 3, 2, 7],
    lead: [
      7, -1, 12, 15, 14, 10, 12, -1, 15, 19, 22, 19, 17, -1, 14, 12, 8, 12, -1,
      15, 19, 15, 12, 10, 11, 14, 17, 14, 11, 7, 2, -1,
    ],
  },
  {
    name: "紅色航跡",
    bpm: 158,
    key: 59,
    bass: [0, 0, 8, 7, 0, 3, 5, 7],
    lead: [
      0, 7, 12, 0, 3, 10, 15, 14, 0, 7, 12, 0, 15, 14, 10, 7, 8, 12, 15, 12, 8,
      15, 19, -1, 7, 11, 14, 17, 14, 11, 7, -1,
    ],
  },
  {
    name: "天際決戰",
    bpm: 168,
    key: 60,
    bass: [0, 8, 10, 7, 0, 5, 3, 7],
    lead: [
      12, 0, 12, 15, 19, 12, 15, 22, 20, 15, 12, 8, 15, 12, 8, 3, 10, 17, 22,
      17, 15, 14, 10, 5, 7, 11, 14, 19, 23, -1, 19, 14,
    ],
  },
];
let ac: AudioContext | undefined,
  bus: GainNode | undefined,
  clock: number | undefined,
  index = -1,
  next = 0,
  beat = 0;
const slider = document.querySelector<HTMLInputElement>("#music")!;
const volume = document.querySelector("output")!;
slider.value = String(read("thunder.music", 30));
function adjust() {
  volume.value = slider.value + "%";
  if (ac && bus)
    bus.gain.setTargetAtTime(Number(slider.value) / 100, ac.currentTime, 0.012);
}
slider.oninput = () => {
  adjust();
  save("thunder.music", +slider.value);
};
adjust();
function pulse() {
  if (!ac || !bus || index < 0) return;
  const audio = ac,
    mixer = bus,
    s = songs[index],
    d = 30 / s.bpm;
  if (next < audio.currentTime) next = audio.currentTime + 0.01;
  function tone(
    note: number,
    type: OscillatorType,
    length: number,
    amp: number,
    kick = false,
  ) {
    const o = audio.createOscillator(),
      g = audio.createGain();
    o.type = type;
    o.frequency.setValueAtTime(440 * 2 ** ((note - 69) / 12), next);
    if (kick) o.frequency.exponentialRampToValueAtTime(36, next + 0.09);
    g.gain.setValueAtTime(0, next);
    g.gain.linearRampToValueAtTime(amp, next + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, next + length);
    o.connect(g).connect(mixer);
    o.start(next);
    o.stop(next + length + 0.01);
  }
  while (next < audio.currentTime + 0.11) {
    const bar = beat >> 3,
      pos = beat % 8,
      root = s.key + s.bass[bar];
    const melody = s.lead[beat % 32];
    if (melody >= 0)
      tone(
        s.key + melody + (bar >= 4 && pos === 6 ? 12 : 0),
        "square",
        d * 1.35,
        0.052,
      );
    tone(root - 24 + (beat % 2 ? 12 : 0), "triangle", d * 1.6, 0.16);
    if (pos % 2) tone(root + [0, 7, 12, 7][pos >> 1], "sine", d * 1.25, 0.055);
    if (pos === 0 || pos === 4 || (index >= 3 && pos === 7))
      tone(49, "sine", 0.14, 0.16, true);
    if (pos === 2 || pos === 6) tone(90, "triangle", 0.07, 0.04);
    beat = (beat + 1) % 64;
    next += d;
  }
}
export function silence() {
  clearInterval(clock);
  clock = undefined;
  index = -1;
  if (ac && bus) {
    const last = bus;
    last.gain.setTargetAtTime(0, ac.currentTime, 0.008);
    setTimeout(() => last.disconnect(), 65);
  }
  bus = undefined;
}
export function scoreMusic(stage: number, boss: boolean) {
  const target = boss
    ? stage === 9
      ? 4
      : 3
    : stage < 5
      ? 0
      : stage < 8
        ? 1
        : 2;
  if (index === target) return;
  silence();
  try {
    ac ??= new AudioContext();
    void ac.resume().catch(() => {});
    bus = ac.createGain();
    bus.connect(ac.destination);
    bus.gain.value = +slider.value / 100;
    index = target;
    beat = 0;
    next = ac.currentTime + 0.02;
    document.querySelector("#track")!.textContent = "♪ " + songs[index].name;
    pulse();
    clock = window.setInterval(pulse, 40);
  } catch {
    silence();
  }
}
