import { read, save } from "../shared.ts";
// Original eight-bar phrases. Numbers are semitones from the tonic, -1 is a rest.
const songs = [
  {
    "name": "鋼鐵脈衝",
    "bpm": 148,
    "key": 57,
    "bass": [
      0,
      0,
      3,
      5,
      0,
      8,
      5,
      7
    ],
    "lead": [
      0,
      12,
      7,
      12,
      3,
      15,
      7,
      -1,
      5,
      12,
      17,
      12,
      7,
      10,
      14,
      -1,
      0,
      12,
      19,
      12,
      3,
      15,
      19,
      -1,
      5,
      12,
      29,
      12,
      7,
      10,
      26,
      -1
    ]
  },
  {
    "name": "極速突破",
    "bpm": 156,
    "key": 52,
    "bass": [
      0,
      3,
      5,
      0,
      8,
      5,
      3,
      7
    ],
    "lead": [
      12,
      12,
      15,
      19,
      17,
      15,
      12,
      -1,
      7,
      12,
      14,
      17,
      15,
      14,
      7,
      -1,
      12,
      12,
      27,
      19,
      17,
      15,
      24,
      -1,
      7,
      12,
      26,
      17,
      15,
      14,
      19,
      -1
    ]
  },
  {
    "name": "霓虹追擊",
    "bpm": 164,
    "key": 54,
    "bass": [
      0,
      5,
      3,
      8,
      0,
      3,
      5,
      7
    ],
    "lead": [
      7,
      14,
      12,
      19,
      15,
      12,
      10,
      -1,
      12,
      17,
      15,
      22,
      19,
      15,
      14,
      -1,
      7,
      14,
      24,
      19,
      15,
      12,
      22,
      -1,
      12,
      17,
      27,
      22,
      19,
      15,
      26,
      -1
    ]
  },
  {
    "name": "機械暴走",
    "bpm": 174,
    "key": 50,
    "bass": [
      0,
      0,
      1,
      0,
      6,
      5,
      3,
      1
    ],
    "lead": [
      0,
      12,
      1,
      13,
      0,
      12,
      6,
      18,
      5,
      17,
      3,
      15,
      1,
      13,
      0,
      -1,
      0,
      12,
      13,
      13,
      0,
      12,
      18,
      18,
      5,
      17,
      15,
      15,
      1,
      13,
      12,
      -1
    ]
  },
  {
    "name": "雷霆終局",
    "bpm": 182,
    "key": 55,
    "bass": [
      0,
      3,
      6,
      5,
      0,
      8,
      1,
      7
    ],
    "lead": [
      12,
      19,
      15,
      22,
      18,
      24,
      17,
      12,
      20,
      15,
      13,
      19,
      14,
      10,
      7,
      -1,
      12,
      19,
      27,
      22,
      18,
      24,
      29,
      12,
      20,
      15,
      25,
      19,
      14,
      10,
      19,
      -1
    ]
  }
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
        "sawtooth",
        d * 0.85,
        0.035,
      );
    tone(root - 24 + (beat % 2 ? 12 : 0), "square", d * .75, 0.075);
    tone(root - 12, "triangle", d * .65, .065);
    if (pos % 2) tone(root + [0, 7, 12, 7][pos >> 1], "sine", d * 1.25, 0.055);
    if (pos === 0 || pos === 4 || (index >= 3 && pos === 7))
      tone(49, "sine", 0.14, 0.16, true);
    if (pos === 2 || pos === 6) tone(90, "triangle", 0.07, 0.04);
    if(pos%2) tone(108,"square",.025,.012);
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
