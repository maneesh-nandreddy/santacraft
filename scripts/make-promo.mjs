/* Builds a 10-second vertical (1080x1920) promo video with a synthesized jingle.
   No paid services: frames are drawn as SVG -> PNG with sharp, audio is synthesized in plain JS,
   and ffmpeg muxes them.

   Usage:  FFMPEG=/path/to/ffmpeg npm run promo        (falls back to `ffmpeg` on PATH)
   Output: promo/santacraft-promo.mp4  +  promo/santacraft-promo-poster.png
   Edit TEXT / PRICES below to change the copy. Keep prices in sync with Settings. */
import sharp from "sharp";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

const W = 1080, H = 1920, FPS = 30, DUR = 10, SR = 44100;
const RED = "#b3261e", DEEP = "#7f1812", GREEN = "#1f6b46", GOLD = "#f2b632", CREAM = "#fbf7ef", INK = "#2a1a17";
const FONT = "Noto Sans, Arial, sans-serif";
const PRICES = ["₹299", "₹349", "₹399"];
const FFMPEG = process.env.FFMPEG || "ffmpeg";

const out = join(process.cwd(), "promo");
const work = mkdtempSync(join(process.env.PROMO_TMP || tmpdir(), "santacraft-promo-"));
mkdirSync(out, { recursive: true });

/* ───────────── helpers ───────────── */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const outCubic = (x) => 1 - Math.pow(1 - x, 3);
const outBack = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
/** Opacity for a scene alive in [a,b] with soft fades. */
const vis = (t, a, b, fi = 0.3, fo = 0.3) => Math.min(seg(t, a, a + fi), 1 - seg(t, b - fo, b));
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const text = (str, x, y, size, fill, { weight = 800, opacity = 1, anchor = "middle", dy = 0, spacing = 0 } = {}) =>
  opacity <= 0.01 ? "" :
  `<g opacity="${opacity.toFixed(3)}"><text x="${x}" y="${y + dy + 5}" text-anchor="${anchor}" font-family="${FONT}" font-weight="${weight}" font-size="${size}" fill="#000" opacity=".22" letter-spacing="${spacing}">${str}</text>` +
  `<text x="${x}" y="${y + dy}" text-anchor="${anchor}" font-family="${FONT}" font-weight="${weight}" font-size="${size}" fill="${fill}" letter-spacing="${spacing}">${str}</text></g>`;

/* ───────────── gift drawing (512-unit box centred on 256,262) ───────────── */
function gift({ cx, cy, scale, open = 0, rot = 0, opacity = 1 }) {
  const lift = open * 115, tilt = -open * 14;
  const bow = (c) => `<path d="M256 190 C206 120 120 130 150 182 C168 208 232 196 256 190Z" fill="${c}"/><path d="M256 190 C306 120 392 130 362 182 C344 208 280 196 256 190Z" fill="${c}"/><circle cx="256" cy="190" r="20" fill="${GREEN}"/>`;
  return `<g opacity="${opacity}" transform="translate(${cx} ${cy}) rotate(${rot}) scale(${scale}) translate(-256 -262)">
    ${open > 0.02 ? `<ellipse cx="256" cy="236" rx="${150 * open}" ry="${40 * open}" fill="${GOLD}" opacity="${0.55 * open}"/>` : ""}
    <rect x="116" y="238" width="280" height="200" rx="22" fill="${CREAM}"/>
    <rect x="126" y="232" width="260" height="16" rx="6" fill="#5a1410" opacity="${open}"/>
    <rect x="230" y="238" width="52" height="200" fill="${GREEN}"/>
    <g transform="translate(0 ${-lift}) rotate(${tilt} 110 250)">
      <rect x="96" y="190" width="320" height="66" rx="20" fill="${CREAM}"/>
      <rect x="96" y="246" width="320" height="10" fill="#000" opacity=".08"/>
      <rect x="230" y="190" width="52" height="66" fill="${GREEN}"/>
      ${bow(GOLD)}
    </g>
  </g>`;
}
const star = (x, y, r, fill, rot = 0, op = 1) =>
  `<path transform="translate(${x} ${y}) rotate(${rot}) scale(${r / 10})" d="M0 -10 L2.4 -2.4 L10 0 L2.4 2.4 L0 10 L-2.4 2.4 L-10 0 L-2.4 -2.4Z" fill="${fill}" opacity="${op}"/>`;

/* ───────────── background ───────────── */
const flakes = (() => { const r = rng(7); return Array.from({ length: 80 }, () => ({ x: r() * W, y: r() * (H + 40), v: 90 + r() * 200, s: 3 + r() * 8, sw: 10 + r() * 40, ph: r() * 6.28, o: 0.25 + r() * 0.6 })); })();
const bokeh = (() => { const r = rng(21); return Array.from({ length: 14 }, () => ({ x: r() * W, y: r() * H, r: 40 + r() * 90, o: 0.04 + r() * 0.07 })); })();
function background(t) {
  const pulse = 0.5 + 0.5 * Math.sin(t * 1.3);
  return `<defs><linearGradient id="bg" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="${RED}"/><stop offset="1" stop-color="${DEEP}"/></linearGradient>
  <radialGradient id="vg" cx="50%" cy="45%" r="75%"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></radialGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  ${bokeh.map((b) => `<circle cx="${b.x}" cy="${(b.y + t * 12) % H}" r="${b.r}" fill="#fff" opacity="${(b.o * (0.6 + 0.4 * pulse)).toFixed(3)}"/>`).join("")}
  ${flakes.map((f) => `<circle cx="${(f.x + Math.sin(t * 1.2 + f.ph) * f.sw).toFixed(1)}" cy="${((f.y + f.v * t) % (H + 40) - 20).toFixed(1)}" r="${f.s.toFixed(1)}" fill="#fff" opacity="${f.o.toFixed(2)}"/>`).join("")}
  <rect width="${W}" height="${H}" fill="url(#vg)"/>`;
}

/* ───────────── scenes ───────────── */
const S = { s1: [0, 2.2], s2: [2.2, 4.6], s3: [4.6, 7.0], s4: [7.0, 8.9], s5: [8.9, 10.01] };

function scene1(t) {
  const a = vis(t, ...S.s1, 0.01, 0.3); if (a <= 0) return "";
  const k = outCubic(seg(t, 0.1, 0.7)), k2 = outCubic(seg(t, 0.45, 1.0));
  const gs = outBack(seg(t, 0.35, 1.0));
  return `<g opacity="${a}">
    ${text("Secret Santa", 540, 560, 138, "#fff", { opacity: k, dy: (1 - k) * 60 })}
    ${text("stuck on a gift?", 540, 720, 112, GOLD, { opacity: k2, dy: (1 - k2) * 60 })}
    ${gift({ cx: 540, cy: 1250 + Math.sin(t * 4) * 12, scale: 1.55 * gs, rot: Math.sin(t * 3.2) * 3 })}
  </g>`;
}

function scene2(t) {
  const a = vis(t, ...S.s2, 0.25, 0.3); if (a <= 0) return "";
  const head = outCubic(seg(t, 2.3, 2.75));
  const rows = [["1", "Their name"], ["2", "What they love"], ["3", "One funny thing at work"]];
  const cards = rows.map(([n, label], i) => {
    const start = 2.6 + i * 0.5, p = outBack(seg(t, start, start + 0.5));
    if (p <= 0) return "";
    const y = 620 + i * 250, x = (1 - p) * 900;
    return `<g transform="translate(${x.toFixed(1)} 0)" opacity="${clamp(p * 2).toFixed(2)}">
      <rect x="90" y="${y}" width="900" height="200" rx="42" fill="#000" opacity=".2" transform="translate(0 8)"/>
      <rect x="90" y="${y}" width="900" height="200" rx="42" fill="${CREAM}"/>
      <circle cx="195" cy="${y + 100}" r="58" fill="${GREEN}"/>
      ${text(n, 195, y + 100, 68, "#fff", { dy: 24 })}
      ${text(label, 290, y + 100, label.length > 16 ? 50 : 60, INK, { anchor: "start", dy: 20 })}
    </g>`;
  }).join("");
  const sg = outBack(seg(t, 3.9, 4.4));
  return `<g opacity="${a}">
    ${text("Tell us 3 things", 540, 400, 112, "#fff", { opacity: head, dy: (1 - head) * 50 })}
    ${text("about your colleague", 540, 510, 70, GOLD, { opacity: head, dy: (1 - head) * 50, weight: 700 })}
    ${cards}
    ${gift({ cx: 540, cy: 1640, scale: 0.55 * sg, rot: Math.sin(t * 5) * 4 })}
  </g>`;
}

function scene3(t) {
  const a = vis(t, ...S.s3, 0.25, 0.3); if (a <= 0) return "";
  const open = inOut(seg(t, 5.0, 5.6));
  const h = outCubic(seg(t, 4.7, 5.2));
  const bob = Math.sin(t * 3) * 10;
  const sparks = Array.from({ length: 16 }, (_, i) => {
    const p = seg(t, 5.45 + (i % 4) * 0.04, 6.9); if (p <= 0 || p >= 1) return "";
    const ang = (i / 16) * Math.PI * 2 + 0.3, d = 120 + outCubic(p) * (260 + (i % 3) * 90);
    const x = 540 + Math.cos(ang) * d, y = 1050 + Math.sin(ang) * d * 0.8 + p * p * 120;
    return star(x.toFixed(1), y.toFixed(1), (i % 2 ? 26 : 16) * (1 - p * 0.6), i % 3 ? GOLD : "#fff", p * 240, (1 - p).toFixed(2));
  }).join("");
  return `<g opacity="${a}">
    ${text("We craft a gift that", 540, 340, 78, "#fff", { opacity: h, dy: (1 - h) * 40, weight: 700 })}
    ${text("feels like", 540, 440, 78, "#fff", { opacity: h, dy: (1 - h) * 40, weight: 700 })}
    ${text("YOU picked it.", 540, 585, 140, GOLD, { opacity: h, dy: (1 - h) * 50 })}
    ${gift({ cx: 540, cy: 1290 + bob, scale: 1.7, open })}
    ${sparks}
    ${text("Personalised. Wrapped. Delivered.", 540, 1690, 54, "#fff", { opacity: outCubic(seg(t, 6.0, 6.5)), weight: 600 })}
  </g>`;
}

function scene4(t) {
  const a = vis(t, ...S.s4, 0.25, 0.25); if (a <= 0) return "";
  const head = outCubic(seg(t, 7.05, 7.5));
  const pills = PRICES.map((p, i) => {
    const k = outBack(seg(t, 7.25 + i * 0.22, 7.7 + i * 0.22));
    if (k <= 0) return "";
    const cx = 540, y = 640 + i * 230;
    return `<g transform="translate(${cx} ${y + 80}) scale(${k.toFixed(3)}) translate(${-cx} ${-(y + 80)})">
      <rect x="230" y="${y}" width="620" height="160" rx="80" fill="${i === 1 ? GOLD : CREAM}"/>
      ${text(p, 540, y + 80, 100, i === 1 ? INK : RED, { dy: 35 })}
    </g>`;
  }).join("");
  const u = outCubic(seg(t, 8.0, 8.4));
  return `<g opacity="${a}">
    ${text("Gifts from", 540, 400, 90, "#fff", { opacity: head, dy: (1 - head) * 40, weight: 700 })}
    ${text("just ₹299", 540, 520, 120, GOLD, { opacity: head, dy: (1 - head) * 40 })}
    ${pills}
    ${text("50% advance via UPI", 540, 1420, 76, "#fff", { opacity: u, dy: (1 - u) * 30 })}
    ${text("Delivered before your office party", 540, 1520, 52, "#fff", { opacity: u, dy: (1 - u) * 30, weight: 600 })}
  </g>`;
}

function scene5(t) {
  const a = vis(t, ...S.s5, 0.2, 0.01); if (a <= 0) return "";
  const m = outBack(seg(t, 8.9, 9.4)), c = outCubic(seg(t, 9.15, 9.55));
  const pulse = 1 + 0.045 * Math.sin((t - 9.3) * 11) * seg(t, 9.4, 9.5);
  return `<g opacity="${a}">
    <g transform="translate(540 650) scale(${m.toFixed(3)}) translate(-256 -256)">
      <rect width="512" height="512" rx="112" fill="${CREAM}"/>
      <rect x="20" y="20" width="472" height="472" rx="96" fill="${RED}"/>
      <g transform="translate(256 262) scale(.95) translate(-256 -262)">${gift({ cx: 256, cy: 262, scale: 1 })}</g>
    </g>
    ${text("SantaCraft", 540, 1090, 130, "#fff", { opacity: c, dy: (1 - c) * 40 })}
    ${text("Personalised Secret Santa gifts", 540, 1180, 56, GOLD, { opacity: c, weight: 600 })}
    <g transform="translate(540 1420) scale(${pulse.toFixed(3)}) translate(-540 -1420)" opacity="${c}">
      <rect x="130" y="1340" width="820" height="160" rx="80" fill="#25a85a"/>
      <rect x="130" y="1340" width="820" height="160" rx="80" fill="none" stroke="#fff" stroke-width="6" opacity=".6"/>
      ${text("Order on WhatsApp", 540, 1420, 74, "#fff", { dy: 26 })}
    </g>
    ${star(120, 880, 24, GOLD, t * 90, c)}${star(930, 820, 20, "#fff", -t * 70, c)}${star(910, 1130, 16, GOLD, t * 60, c)}
  </g>`;
}

const frameSVG = (t) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${background(t)}${scene1(t)}${scene2(t)}${scene3(t)}${scene4(t)}${scene5(t)}</svg>`;

/* ───────────── audio ───────────── */
function makeAudio() {
  const N = SR * DUR, L = new Float32Array(N), R = new Float32Array(N);
  const BEAT = 60 / 135;
  const f = { C: 261.63, D: 293.66, E: 329.63, F: 349.23, G: 392.0 };
  const add = (t0, dur, fn, pan = 0) => {
    const i0 = Math.floor(t0 * SR), n = Math.min(Math.floor(dur * SR), N - i0);
    const gl = Math.cos(((pan + 1) * Math.PI) / 4), gr = Math.sin(((pan + 1) * Math.PI) / 4);
    for (let i = 0; i < n; i++) { const v = fn(i / SR); L[i0 + i] += v * gl; R[i0 + i] += v * gr; }
  };
  // Glockenspiel / music-box bell
  const bell = (t0, freq, dur, amp, pan = 0) => add(t0, dur, (t) => {
    const e = Math.exp(-t * (3.2 + freq / 500)) * Math.min(1, t * 400);
    return amp * e * (Math.sin(2 * Math.PI * freq * t) + 0.45 * Math.sin(2 * Math.PI * freq * 2.76 * t) * Math.exp(-t * 6) + 0.25 * Math.sin(2 * Math.PI * freq * 5.4 * t) * Math.exp(-t * 12));
  }, pan);
  // Warm bass + pad
  const bass = (t0, freq, dur, amp) => add(t0, dur, (t) => amp * Math.min(1, t * 80) * Math.exp(-t * 2.2) * (Math.sin(2 * Math.PI * freq * t) + 0.3 * Math.sin(2 * Math.PI * freq * 2 * t)), 0);
  const pad = (t0, freqs, dur, amp) => freqs.forEach((fr, k) => add(t0, dur, (t) => amp * Math.min(1, t * 6) * Math.min(1, (dur - t) * 6) * (Math.sin(2 * Math.PI * fr * t) + 0.5 * Math.sin(2 * Math.PI * fr * 1.003 * t)), (k - 1) * 0.5));
  // Sleigh-bell shaker: high-passed noise + a few bright partials
  const r = rng(99);
  const shake = (t0, amp) => add(t0, 0.16, (t) => {
    const e = Math.exp(-t * 28) * Math.min(1, t * 900);
    return amp * e * ((r() * 2 - 1) * 0.6 + 0.4 * Math.sin(2 * Math.PI * 5200 * t) + 0.3 * Math.sin(2 * Math.PI * 6900 * t) + 0.25 * Math.sin(2 * Math.PI * 8300 * t));
  }, (r() - 0.5) * 0.8);

  // Melody: public-domain "Jingle Bells" chorus (16 beats), bells an octave up.
  const mel = [["E", 1], ["E", 1], ["E", 2], ["E", 1], ["E", 1], ["E", 2], ["E", 1], ["G", 1], ["C", 1.5], ["D", 0.5], ["E", 4],
    // answer phrase G G F D (beats 16-19), then home C lands on the CTA at beat 20 (= 8.89s)
    ["G", 1], ["G", 1], ["F", 1], ["D", 1]];
  let b = 0;
  mel.forEach(([n, d]) => { bell(b * BEAT, f[n] * 2, d * BEAT * 1.6 + 0.4, 0.34, (r() - 0.5) * 0.2); bell(b * BEAT, f[n] * 4, 0.5, 0.06); b += d; });
  // Final home chord on the CTA
  const tEnd = 20 * BEAT;
  bell(tEnd, f.C * 2, 2.2, 0.42); bell(tEnd, f.E * 2, 2.2, 0.26); bell(tEnd, f.G * 2, 2.2, 0.24); bell(tEnd, f.C * 4, 2.2, 0.2);
  pad(tEnd, [f.C / 2, f.E / 2, f.G / 2], DUR - tEnd, 0.13);
  // Bass oom-pah and background pad per bar
  const C3 = [f.C, f.E, f.G];
  const chords = [["C", C3], ["C", C3], ["C", C3], ["C", C3], ["G", [f.G, f.G * 1.25, f.G * 1.5]]];
  chords.forEach(([root, notes], bar) => {
    const t0 = bar * 4 * BEAT; if (t0 >= tEnd) return;
    const rf = f[root] / 2;
    for (let k = 0; k < 4; k++) { if (t0 + k * BEAT >= tEnd) break; bass((t0 + k * BEAT), k % 2 ? rf * 1.5 : rf, BEAT * 0.9, 0.2); }
    pad(t0, notes.map((x) => x / 2), 4 * BEAT, 0.07);
  });
  // Shaker on every eighth note, accenting the beat
  for (let k = 0; k * BEAT * 0.5 < tEnd; k++) shake(k * BEAT * 0.5, k % 2 ? 0.07 : 0.11);
  // Sparkle arpeggio as the gift opens (5.2s) and a ding on the CTA
  [f.C * 4, f.E * 4, f.G * 4, f.C * 8, f.E * 8].forEach((fr, i) => bell(5.2 + i * 0.07, fr, 1.2, 0.2, -0.6 + i * 0.3));
  // Whoosh swells at scene changes
  [2.2, 4.6, 7.0].forEach((t0) => add(t0 - 0.2, 0.45, (t) => { const e = Math.sin((t / 0.45) * Math.PI); return 0.1 * e * e * (r() * 2 - 1); }));

  // Master: soft clip, normalise, fade out
  let peak = 0;
  for (let i = 0; i < N; i++) { L[i] = Math.tanh(L[i] * 1.15); R[i] = Math.tanh(R[i] * 1.15); peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
  const g = 0.89 / (peak || 1);
  const buf = Buffer.alloc(44 + N * 4);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write("WAVEfmt ", 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) {
    const fade = Math.min(1, (N - i) / (SR * 0.6)) * Math.min(1, i / (SR * 0.02));
    buf.writeInt16LE(Math.round(clamp(L[i] * g * fade, -1, 1) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(clamp(R[i] * g * fade, -1, 1) * 32767), 46 + i * 4);
  }
  return buf;
}

/* ───────────── render ───────────── */
async function main() {
  const frames = Math.round(FPS * DUR);
  console.log(`Rendering ${frames} frames…`);
  const queue = [...Array(frames).keys()];
  const worker = async () => {
    for (let i = queue.shift(); i !== undefined; i = queue.shift()) {
      await sharp(Buffer.from(frameSVG(i / FPS)), { density: 72 }).png({ compressionLevel: 1 }).toFile(join(work, `f${String(i).padStart(4, "0")}.png`));
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));

  writeFileSync(join(work, "audio.wav"), makeAudio());
  const mp4 = join(out, "santacraft-promo.mp4");
  const r = spawnSync(FFMPEG, ["-y", "-framerate", String(FPS), "-i", join(work, "f%04d.png"), "-i", join(work, "audio.wav"),
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "medium", "-r", String(FPS),
    "-c:a", "aac", "-b:a", "160k", "-t", String(DUR), "-movflags", "+faststart", mp4], { stdio: ["ignore", "ignore", "pipe"], encoding: "utf8" });
  if (r.status !== 0) { console.error(r.stderr?.slice(-1500)); process.exit(1); }
  await sharp(Buffer.from(frameSVG(9.6)), { density: 72 }).png().toFile(join(out, "santacraft-promo-poster.png"));
  rmSync(work, { recursive: true, force: true });
  console.log("Done:", mp4);
}
main().catch((e) => { console.error(e); process.exit(1); });
