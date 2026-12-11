// Sound effects: a tiny synthesized set (Web Audio API, no files). The ambient music is two generated tracks (lib/track.js),
// with the synth in lib/music.js as a fallback. Quiet by design.
//  · never plays before the first click/tap/key (browsers forbid it, and it would be rude)
//  · one master gain, low level; toggle is persisted
//  · rate-limited so fast interactions never turn into noise
import { createMusic, prepareMusic } from "./music";
import { createTrack, loadTrack } from "./track";

// Sound is ON by default. The key is versioned on purpose: an old "off" saved by an earlier version (or an early test)
// no longer silences the site, so everyone starts with sound on; choosing off with the toggle is remembered from now on.
const KEY = "sfx-v2";
const MASTER = 0.32;

let ctx = null;
let master = null;
let noiseBuf = null;
let revSend = null; // the small shared "room" every tonal sound can lean on
let unlocked = false;
let enabled = (() => {
  try { return localStorage.getItem(KEY) !== "off"; } catch { return true; }
})();

const subs = new Set();
const emit = () => subs.forEach((f) => f());
export const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
export const getEnabled = () => enabled;

// Building the audio engine costs a couple of hundred ms of main-thread time, so it is built early (suspended and
// silent, see warmAudio) and the first click only has to resume it. Otherwise that cost lands on the first click's animation.
const build = () => {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = MASTER;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp);
    comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // a short, soft room (1.2 s): it gives chimes, drips and pops some air instead of a dry synth beep
    const len = Math.floor(ctx.sampleRate * 1.2);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d2 = ir.getChannelData(ch);
      let y = 0;
      for (let i = 0; i < len; i++) { y += ((Math.random() * 2 - 1) - y) * 0.35; d2[i] = y * Math.pow(1 - i / len, 3.2); }
    }
    const conv = ctx.createConvolver();
    conv.buffer = ir;
    revSend = ctx.createGain();
    const revOut = ctx.createGain();
    revOut.gain.value = 0.55;
    revSend.connect(conv);
    conv.connect(revOut);
    revOut.connect(master);
    prepareMusic(ctx);
    if (process.env.NODE_ENV !== "production") window.__sfxProbe = { ctx, master }; // dev-only: lets tests measure levels
  }
  return ctx;
};
const ensure = () => {
  if (!enabled || !unlocked) return null;
  if (!build()) return null;
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
};
/** True once sound is actually allowed and running (either the browser permitted it on its own, or the first click did). */
export const audioReady = () => unlocked && !!ctx && ctx.state === "running";

// Sound is on by default. Many browsers (and some embedded views) already let a page play audio without a click; when the
// audio engine reports "running" by itself, start straight away. Strict browsers keep it "suspended" until a click, and the
// first click anywhere starts it (see unlock below).
const autoUnlock = () => {
  if (unlocked || !enabled || !ctx || ctx.state !== "running") return;
  unlocked = true;
  setTimeout(startMusic, 500);
};

export const warmAudio = () => {
  if (typeof window === "undefined" || !enabled || ctx) return;
  try {
    build();
    autoUnlock();
    ctx.addEventListener("statechange", autoUnlock);
  } catch { /* audio is optional */ }
  // the music (the track download and decode, or the synth) is also prepared ahead of time, in a separate step
  setTimeout(() => { try { if (ctx) ensureMusic(ctx); } catch { /* audio is optional */ } }, 300); // fetch + decode the track now, while the page loads
};

if (typeof window !== "undefined") {
  const unlock = () => {
    const first = !unlocked;
    unlocked = true;
    ensure();
    if (first) setTimeout(startMusic, 250); // the first click anywhere starts the music (browsers need a gesture); a beat later, so the click's own animation is never delayed
    ["pointerdown", "keydown", "touchstart"].forEach((e) => window.removeEventListener(e, unlock, true));
  };
  ["pointerdown", "keydown", "touchstart"].forEach((e) => window.addEventListener(e, unlock, true));
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else if (enabled && unlocked) ctx.resume().catch(() => {});
  });
}

/* ── ambient music: one persistent set of nodes (lib/music.js), faded in/out, never recreated ── */
let musicCtl = null;
let musicTimer = 0;
const isDark = () => document.documentElement.classList.contains("dark");
// Two music engines behind one interface: the generated tracks (lib/track.js, the normal path) and the synth
// (lib/music.js), kept as a fallback for when the audio files cannot be loaded (offline, blocked, missing).
const trackBuf = {};
let musicReady = null;
let themeWatched = false;
const watchTheme = () => {
  if (themeWatched) return;
  themeWatched = true;
  new MutationObserver(() => musicCtl && musicCtl.setDark(isDark())).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
};
const makeMusic = (c) => { // the synth fallback
  if (musicCtl) return;
  musicCtl = createMusic(c, master, { dark: isDark() }); // silent until start(): its gain is 0
  watchTheme();
};
const ensureMusic = (c) => {
  if (musicCtl) return Promise.resolve();
  if (!musicReady) {
    const want = isDark() ? "dark" : "light";
    const other = want === "dark" ? "light" : "dark";
    musicReady = loadTrack(c, want)
      .then((buf) => {
        if (musicCtl) return;
        trackBuf[want] = buf;
        musicCtl = createTrack(c, master, trackBuf, { dark: isDark() });
        watchTheme();
        loadTrack(c, other).then((b) => { trackBuf[other] = b; }).catch(() => { /* the other theme just keeps this track */ });
      })
      .catch(() => makeMusic(c));
  }
  return musicReady;
};
export const startMusic = async () => {
  const c = ensure();
  if (!c || !enabled) return;
  // normally the track was fetched while the page loaded; if it is slow, wait a moment, then use the synth
  await Promise.race([ensureMusic(c), new Promise((r) => setTimeout(r, 3500))]);
  if (!musicCtl) makeMusic(c);
  if (!enabled) return;
  musicCtl.setDark(isDark());
  musicCtl.start(c.currentTime + 0.1);
  clearInterval(musicTimer);
  musicTimer = setInterval(() => musicCtl && musicCtl.schedule(c.currentTime + 1.6), 250);
};
export const stopMusic = () => {
  clearInterval(musicTimer);
  if (musicCtl && ctx) musicCtl.stop(ctx.currentTime, 0.2);
};

const last = {};
const gate = (k, ms) => {
  const t = performance.now();
  if (t - (last[k] || 0) < ms) return false;
  last[k] = t;
  return true;
};

const env = (g, t, attack, peak, decay) => {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
};

// every repeat is a little different (pitch and level), so fast interactions sound played, not looped
const jit = (v, p = 0.04) => v * (1 + (Math.random() * 2 - 1) * p);

// send a node to the output, and a little of it to the room
const route = (c, node, verb = 0) => {
  node.connect(master);
  if (verb > 0 && revSend) {
    const s2 = c.createGain();
    s2.gain.value = verb;
    node.connect(s2);
    s2.connect(revSend);
  }
};

/** o: { verb: room amount 0-1, lp: low-pass Hz (rounds off harshness) } */
const tone = (type, f0, f1, dur, peak, delay = 0, attack = 0.004, o = {}) => {
  const c = ensure();
  if (!c) return;
  const t = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(g, t, attack, peak, dur);
  osc.connect(g);
  let out = g;
  if (o.lp) {
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = o.lp;
    g.connect(lp);
    out = lp;
  }
  route(c, out, o.verb);
  osc.start(t);
  osc.stop(t + attack + dur + 0.05);
};

const noise = (dur, peak, { type = "bandpass", f0 = 1000, f1 = f0, q = 1, attack = 0.005, delay = 0, verb = 0 } = {}) => {
  const c = ensure();
  if (!c) return;
  const t = c.currentTime + delay;
  const s2 = c.createBufferSource();
  s2.buffer = noiseBuf;
  s2.loop = true;
  const f = c.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = c.createGain();
  env(g, t, attack, peak, dur);
  s2.connect(f);
  f.connect(g);
  route(c, g, verb);
  s2.start(t);
  s2.stop(t + attack + dur + 0.05);
};

/** a struck-bell voice: a few inharmonic partials, the high ones dying first, with some room */
const bell = (f, dur, peak, delay = 0, verb = 0.4) => {
  [[1, 1, 1], [2.76, 0.42, 0.55], [5.4, 0.16, 0.3], [8.93, 0.06, 0.18]].forEach(([r, a, d]) => {
    tone("sine", f * r, f * r, dur * d, peak * a, delay, 0.003, { verb });
  });
};

export const setEnabled = (v) => {
  enabled = v;
  try { localStorage.setItem(KEY, v ? "on" : "off"); } catch { /* ignore */ }
  emit();
  if (v) { unlocked = true; sfx.pop(); startMusic(); } else stopMusic();
};

export const sfx = {
  /** crisp, soft-edged mechanical tick; pitch ~0.6–1.8 */
  tick(pitch = 1, loud = 1) {
    if (!gate("tick", 28)) return;
    tone("triangle", jit(2100 * pitch), 1400 * pitch, 0.032, jit(0.12 * loud, 0.1), 0, 0.002, { lp: 6500 });
    noise(0.015, 0.035 * loud, { type: "highpass", f0: 6000 });
  },
  /** a tape sliding along the shelf: a papery whisper with a little space */
  slide() {
    if (!gate("slide", 90)) return;
    noise(0.24, jit(0.36, 0.15), { f0: jit(600), f1: jit(2200), q: 1.1, attack: 0.035, verb: 0.12 });
  },
  /** a tape seated on the shelf: a woody knock with a low body */
  thunk() {
    if (!gate("thunk", 120)) return;
    tone("sine", jit(160, 0.05), 52, 0.2, 0.24, 0, 0.003, { verb: 0.08 });
    tone("triangle", jit(320, 0.05), 110, 0.05, 0.08, 0, 0.002, { lp: 1800 });
    noise(0.05, 0.09, { type: "lowpass", f0: 450 });
  },
  /** a sheet of paper opening (dir 1) or closing (dir -1) */
  whoosh(dir = 1) {
    if (!gate("whoosh", 200)) return;
    if (dir > 0) {
      noise(0.75, 0.34, { f0: 260, f1: 3400, q: 0.9, attack: 0.16, verb: 0.25 });
      tone("sine", 220, 640, 0.5, 0.03, 0.05, 0.15, { verb: 0.3 });
    } else {
      noise(0.5, 0.22, { f0: 3000, f1: 320, q: 0.9, attack: 0.08, verb: 0.2 });
      tone("sine", 640, 240, 0.4, 0.025, 0, 0.06, { verb: 0.3 });
    }
  },
  /** small UI click: a soft "tok" with a hint of air, no more harsh square wave */
  click() {
    if (!gate("click", 40)) return;
    tone("sine", jit(720), 260, 0.05, jit(0.125, 0.1), 0, 0.002, { lp: 4200, verb: 0.05 });
    noise(0.018, 0.045, { f0: 3200, q: 2 });
  },
  /** soft round pop (toggles) */
  pop() {
    if (!gate("pop", 60)) return;
    tone("sine", jit(480, 0.03), 940, 0.1, 0.17, 0, 0.004, { verb: 0.14 });
    tone("sine", 960, 1500, 0.07, 0.035, 0.012, 0.004, { verb: 0.14 });
  },
  /** a plucked note: n = semitones above G4 */
  blip(n = 0) {
    if (!gate("blip", 45)) return;
    const f = 392 * Math.pow(2, n / 12);
    tone("triangle", f, f * 0.985, 0.14, 0.12, 0, 0.003, { lp: 5000, verb: 0.2 });
    tone("sine", f * 2, f * 2, 0.09, 0.03, 0, 0.003, { verb: 0.2 });
  },
  /** a result reached: a small struck bell */
  chime() {
    if (!gate("chime", 400)) return;
    bell(1046.5, 1.1, 0.1);
    bell(1568, 0.8, 0.045, 0.045, 0.45);
  },
  /** a drop on still water, then faint rings (theme switch, ~3 s): plip, a smaller second bubble, a soft body,
   *  and quieter and quieter echoes spaced further apart as the ripple spreads */
  wave() {
    if (!gate("wave", 900)) return;
    // the drop: a sine that slides up fast (the "plip"), then rings down
    tone("sine", 380, 1150, 0.09, 0.22, 0, 0.003);
    tone("sine", 1150, 960, 0.26, 0.09, 0.07);
    // a smaller, lower bubble right behind it
    tone("sine", 260, 760, 0.08, 0.12, 0.055, 0.003);
    tone("sine", 760, 640, 0.2, 0.05, 0.12);
    // body of the splash
    tone("sine", 140, 72, 0.28, 0.09, 0.0, 0.004);
    // water settling: very quiet, low and slow
    noise(2.6, 0.028, { type: "lowpass", f0: 520, f1: 260, q: 0.7, attack: 0.5, delay: 0.2 });
    // the rings reaching you: softer and further apart each time
    [[0.5, 720, 0.07], [0.95, 662, 0.05], [1.45, 612, 0.036], [2.0, 566, 0.025], [2.6, 526, 0.016]].forEach(([d, f, pk]) => {
      tone("sine", f, f * 0.93, 0.15, pk, d, 0.004);
    });
  },
  /** a fish takes a pellet: a tiny, slightly different "tik" each time */
  nibble() {
    if (!gate("nibble", 90)) return;
    tone("sine", jit(900, 0.08), 1500, 0.05, jit(0.085, 0.15), 0, 0.002, { verb: 0.06 });
  },
  /** a pellet lands: one small, soft drip with a little space around it */
  drip() {
    if (!gate("drip", 120)) return;
    const f = jit(460, 0.06);
    tone("sine", f, f * 2.7, 0.07, 0.15, 0, 0.003, { verb: 0.3 });
    tone("sine", f * 2.7, f * 2.35, 0.18, 0.06, 0.05, 0.004, { verb: 0.3 });
  },
  /** friendly rising bells (message sent) */
  success() {
    [784, 988, 1319, 1568].forEach((f, i) => bell(f, 0.9, 0.085, i * 0.085, 0.5));
  },
  /** low and gentle, never alarming (something went wrong) */
  error() {
    tone("sine", 300, 215, 0.22, 0.14, 0, 0.004, { lp: 1800, verb: 0.1 });
    tone("sine", 224, 160, 0.3, 0.11, 0.11, 0.004, { lp: 1800, verb: 0.1 });
  },
  /** a panel opens: a soft rise with a little pop at the end */
  panelOpen() {
    if (!gate("panel", 250)) return;
    noise(0.36, 0.13, { f0: 400, f1: 2600, q: 0.9, attack: 0.1, verb: 0.2 });
    tone("sine", 520, 880, 0.12, 0.08, 0.2, 0.004, { verb: 0.2 });
  },
  /** a panel closes: the same, falling */
  panelClose() {
    if (!gate("panel", 250)) return;
    noise(0.3, 0.15, { f0: 2400, f1: 380, q: 0.9, attack: 0.05, verb: 0.2 });
    tone("sine", 700, 420, 0.1, 0.06, 0.02, 0.004, { verb: 0.2 });
  },
  /** the pond's secret unlocks: a quick sparkle of bells climbing a pentatonic scale */
  reveal() {
    if (!gate("reveal", 800)) return;
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568].forEach((f, i) => bell(f, 1.0, 0.07, i * 0.075, 0.55));
    // and underneath, a warm major chord swelling in and settling, so it feels like arriving somewhere
    [261.63, 329.63, 392, 493.88].forEach((f) => tone("sine", f, f, 2.4, 0.045, 0.25, 0.5, { verb: 0.6 }));
  },
  /** a long scroll: a quiet airy swell that rises and falls with the trip (seconds = its length) */
  travel(seconds = 2) {
    if (!gate("travel", 900)) return;
    const d = Math.max(0.8, Math.min(seconds, 6));
    noise(d, 0.16, { f0: 380, f1: 1700, q: 0.8, attack: d * 0.4, verb: 0.2 });
    noise(d * 0.5, 0.11, { f0: 1700, f1: 420, q: 0.8, attack: 0.05, delay: d * 0.45, verb: 0.2 });
  },
};

if (process.env.NODE_ENV !== "production" && typeof window !== "undefined") window.__sfx = sfx; // dev-only: lets tests trigger sounds
if (process.env.NODE_ENV !== "production" && typeof window !== "undefined") window.__stopMusic = stopMusic; // dev-only
