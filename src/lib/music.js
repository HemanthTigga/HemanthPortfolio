// Generative ambient music (Web Audio, no audio files): calm and uplifting. A slow, open pad glides between major-leaning
// chords (each with a high shimmer voice), soft harp-like plucks wander up and down a major pentatonic scale, a rare
// high bell rings over the top, with a faint water bed and a long reverb. Light theme = C major, bright and airy;
// dark theme = D major, the same lift but warmer and a little darker. Neither uses a minor key.
//
// A fixed set of nodes lives for the life of the page (pad voices, bass, water bed, reverb), so nothing leaks;
// only the plucks are created per note, and they free themselves. Works with a real or an Offline context
// (scripts can render it to a WAV), because everything is scheduled in the context's own time.

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const rnd = (a, b) => a + Math.random() * (b - a);

const MODES = {
  light: {
    // Cmaj9, Fmaj7#11, Am9, G6/9: rising, open, always resolving upward
    chords: [[48, 55, 59, 62, 67], [53, 60, 64, 69, 71], [57, 60, 64, 67, 71], [55, 59, 62, 64, 69]],
    bass: [36, 29, 33, 31],
    scale: [72, 74, 76, 79, 81, 84, 86], // C major pentatonic
    cutoff: 1900,
  },
  dark: {
    // Dmaj7, Gmaj7#11, Bm9, A6/9: the same shape a whole step up, with a softer top
    chords: [[50, 57, 61, 66, 69], [55, 62, 66, 71, 73], [59, 62, 66, 69, 73], [57, 61, 64, 66, 71]],
    bass: [38, 31, 35, 33],
    scale: [74, 76, 78, 81, 83, 86, 88], // D major pentatonic
    cutoff: 1300,
  },
};

const CHORD_SECONDS = 12; // slow: each chord lingers

const makeIR = (ctx, seconds = 3.4, decay = 2.4) => {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let y = 0;
    for (let i = 0; i < len; i++) {
      y += ((Math.random() * 2 - 1) - y) * 0.3; // softens the noise so the tail is warm, not hissy
      d[i] = y * Math.pow(1 - i / len, decay);
    }
  }
  return buf;
};

let irCache = null;
let noiseCache = null;
/** build the reverb tail and the water noise ahead of time (called while the page loads) */
export const prepareMusic = (ctx) => {
  irCache ||= makeIR(ctx);
  if (!noiseCache) {
    noiseCache = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseCache.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
};

export const createMusic = (ctx, out, { dark = false, level = 0.52 } = {}) => {
  const mus = ctx.createGain();
  mus.gain.value = 0;
  mus.connect(out);

  const rev = ctx.createConvolver();
  prepareMusic(ctx);
  rev.buffer = irCache;
  const revSend = ctx.createGain();
  revSend.gain.value = 0.75;
  revSend.connect(rev);
  rev.connect(mus);

  // slow movement in the pad's brightness
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.06;
  const lfoDepth = ctx.createGain();
  lfoDepth.gain.value = 320;
  lfo.connect(lfoDepth);
  lfo.start();

  // four pad voices + a bass: persistent, only their pitch changes
  const padGain = 0.05;
  const voices = [0, 1, 2, 3, 4].map((i) => {
    const vg = ctx.createGain();
    vg.gain.value = 0;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = (dark ? MODES.dark : MODES.light).cutoff;
    lp.Q.value = 0.4;
    lfoDepth.connect(lp.frequency);
    const o1 = ctx.createOscillator();
    o1.type = "sine";
    const o2 = ctx.createOscillator();
    o2.type = "triangle";
    o2.detune.value = i % 2 ? 5 : -5;
    const g2 = ctx.createGain();
    g2.gain.value = 0.35;
    o1.connect(vg);
    o2.connect(g2);
    g2.connect(vg);
    vg.connect(lp);
    const dry = ctx.createGain();
    dry.gain.value = 0.8;
    lp.connect(dry);
    dry.connect(mus);
    const wet = ctx.createGain();
    wet.gain.value = 0.55;
    lp.connect(wet);
    wet.connect(revSend);
    o1.start();
    o2.start();
    return { o1, o2, vg, lp };
  });
  const bassG = ctx.createGain();
  bassG.gain.value = 0;
  const bassLp = ctx.createBiquadFilter();
  bassLp.type = "lowpass";
  bassLp.frequency.value = 220;
  const bass = ctx.createOscillator();
  bass.type = "sine";
  bass.connect(bassG);
  bassG.connect(bassLp);
  bassLp.connect(mus);
  bass.start();

  // water bed
  const nBuf = noiseCache;
  const water = ctx.createBufferSource();
  water.buffer = nBuf;
  water.loop = true;
  const wbp = ctx.createBiquadFilter();
  wbp.type = "bandpass";
  wbp.frequency.value = 480;
  wbp.Q.value = 0.6;
  const wlp = ctx.createBiquadFilter();
  wlp.type = "lowpass";
  wlp.frequency.value = 900;
  const wg = ctx.createGain();
  wg.gain.value = 0;
  water.connect(wbp);
  wbp.connect(wlp);
  wlp.connect(wg);
  wg.connect(mus);
  water.start();

  let isDark = dark;
  let playing = false;
  let chordIdx = 0;
  let nextChord = 0;
  let nextPluck = 0;
  let nextDrop = 0;
  let nextBell = 0;
  const mode = () => (isDark ? MODES.dark : MODES.light);

  const applyChord = (t) => {
    const m = mode();
    const notes = m.chords[chordIdx % m.chords.length];
    voices.forEach((v, i) => {
      const f = mtof(notes[i] + (isDark ? 0 : 0));
      v.o1.frequency.setTargetAtTime(f, t, 2.6); // a slow, dreamy glide between chords
      v.o2.frequency.setTargetAtTime(f, t, 2.6);
      v.lp.frequency.setTargetAtTime(m.cutoff, t, 2.4);
    });
    bass.frequency.setTargetAtTime(mtof(m.bass[chordIdx % m.bass.length]), t, 1.4);
    chordIdx++;
  };

  let walk = 2; // where we are on the scale: the melody wanders, it does not jump
  const pluck = (t) => {
    const m = mode();
    const step = [-2, -1, -1, 1, 1, 1, 2][Math.floor(Math.random() * 7)]; // a slight lean upward = uplifting
    walk = Math.max(0, Math.min(m.scale.length - 1, walk + step));
    const note = m.scale[walk] - (walk < 2 && Math.random() < 0.5 ? 12 : 0);
    const f = mtof(note);
    const vel = rnd(0.035, 0.08);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(vel, t + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0003, t + 3.4);
    const parts = [["sine", f, 1], ["sine", f * 2, 0.22], ["triangle", f * 3, 0.05]];
    const mix = ctx.createGain();
    parts.forEach(([type, fr, g]) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = fr;
      const og = ctx.createGain();
      og.gain.value = g;
      o.connect(og);
      og.connect(mix);
      o.start(t);
      o.stop(t + 3.6);
    });
    mix.connect(env);
    let tail = env;
    if (ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner();
      pan.pan.value = rnd(-0.45, 0.45);
      env.connect(pan);
      tail = pan;
    }
    const dry = ctx.createGain();
    dry.gain.value = 0.55;
    tail.connect(dry);
    dry.connect(mus);
    const wet = ctx.createGain();
    wet.gain.value = 0.95;
    tail.connect(wet);
    wet.connect(revSend);
  };

  // a rare, very soft high bell over the top: a small lift
  const bellNote = (t) => {
    const m = mode();
    const f = mtof(m.scale[Math.floor(rnd(3, m.scale.length))] + 12);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(rnd(0.022, 0.04), t + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0002, t + 5);
    [[1, 1], [2.76, 0.18], [5.4, 0.05]].forEach(([r, g]) => {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = f * r;
      const og = ctx.createGain();
      og.gain.value = g;
      o.connect(og);
      og.connect(env);
      o.start(t);
      o.stop(t + 5.2);
    });
    const dry = ctx.createGain();
    dry.gain.value = 0.4;
    env.connect(dry);
    dry.connect(mus);
    const wet = ctx.createGain();
    wet.gain.value = 1;
    env.connect(wet);
    wet.connect(revSend);
  };

  const drop = (t) => {
    const o = ctx.createOscillator();
    o.type = "sine";
    const g = ctx.createGain();
    o.frequency.setValueAtTime(520, t);
    o.frequency.exponentialRampToValueAtTime(1300, t + 0.07);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.04, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0002, t + 0.3);
    o.connect(g);
    g.connect(mus);
    g.connect(revSend);
    o.start(t);
    o.stop(t + 0.4);
  };

  return {
    /** fade in and begin (re)scheduling from time t */
    start(t) {
      playing = true;
      nextChord = t;
      nextPluck = t + 2.5;
      nextBell = t + rnd(12, 20);
      nextDrop = t + rnd(14, 24);
      mus.gain.cancelScheduledValues(t);
      mus.gain.setTargetAtTime(level, t, 1.8);
      voices.forEach((v) => v.vg.gain.setTargetAtTime(padGain, t, 2.4));
      bassG.gain.setTargetAtTime(0.26, t, 3);
      wg.gain.setTargetAtTime(0.018, t, 3);
    },
    /** fade out quickly; nodes stay alive (silent) so a later start() reuses them */
    stop(t, tc = 0.25) {
      playing = false;
      mus.gain.cancelScheduledValues(t);
      mus.gain.setTargetAtTime(0, t, tc);
    },
    /** schedule everything that should sound up to context time `until` */
    schedule(until) {
      if (!playing) return;
      while (nextChord < until) {
        applyChord(nextChord);
        nextChord += CHORD_SECONDS;
      }
      while (nextPluck < until) {
        if (Math.random() > 0.3) pluck(nextPluck); // plenty of rests: room to breathe
        nextPluck += rnd(2.2, 5.2);
      }
      while (nextBell < until) {
        bellNote(nextBell);
        nextBell += rnd(14, 26);
      }
      while (nextDrop < until) {
        drop(nextDrop);
        nextDrop += rnd(16, 30);
      }
    },
    /** change tonality (takes effect on the next chord and pluck) */
    setDark(d) {
      isDark = !!d;
    },
    get playing() {
      return playing;
    },
    nodeCount: () => voices.length * 6 + 8, // fixed, for leak checks
  };
};
