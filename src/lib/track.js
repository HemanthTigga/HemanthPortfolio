// Plays the generated ambient tracks (public/audio/ambient-light.mp3 / ambient-dark.mp3) as one endless, seamless bed.
//  · each pass crossfades into the next (equal-power), so there is no seam where the loop restarts
//  · the two themes have their own track; switching theme crossfades between them
//  · same small interface as lib/music.js (the synth), which stays as the fallback if the files cannot be loaded
//
// The tracks were made with a free text-to-music model (Stable Audio 3, on Hugging Face) from generic prompts:
// "calm uplifting ambient music, soft pads, gentle piano and bells, slow tempo, peaceful, hopeful, major key, no drums".

const XF = 4;     // seconds of crossfade between one pass and the next
const CURVE = 96;
const fadeIn = new Float32Array(CURVE).map((_, i) => Math.sin((i / (CURVE - 1)) * Math.PI / 2));
const fadeOut = new Float32Array(CURVE).map((_, i) => Math.cos((i / (CURVE - 1)) * Math.PI / 2));

export const trackUrl = (theme) => `${process.env.PUBLIC_URL || ""}/audio/ambient-${theme}.mp3`;

export const loadTrack = async (ctx, theme) => {
  const r = await fetch(trackUrl(theme));
  if (!r.ok) throw new Error(`track ${theme}: ${r.status}`);
  return ctx.decodeAudioData(await r.arrayBuffer());
};

/** buffers: { light?, dark? } (filled in as they load). */
export const createTrack = (ctx, out, buffers, { dark = false, level = 0.85 } = {}) => {
  const bus = ctx.createGain();
  bus.gain.value = 0;
  bus.connect(out);
  const lane = { light: ctx.createGain(), dark: ctx.createGain() };
  lane.light.connect(bus);
  lane.dark.connect(bus);
  let isDark = dark;
  lane.light.gain.value = isDark ? 0 : 1;
  lane.dark.gain.value = isDark ? 1 : 0;
  const next = { light: 0, dark: 0 };
  let playing = false;

  const pass = (theme, t) => {
    const buf = buffers[theme];
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.setValueCurveAtTime(fadeIn, t, XF);
    g.gain.setValueAtTime(1, t + buf.duration - XF);
    g.gain.setValueCurveAtTime(fadeOut, t + buf.duration - XF, XF);
    src.connect(g);
    g.connect(lane[theme]);
    src.start(t);
  };

  const theme = () => (isDark ? "dark" : "light");
  return {
    start(t) {
      playing = true;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setTargetAtTime(level, t, 2.2);
    },
    stop(t, tc = 0.25) {
      playing = false;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setTargetAtTime(0, t, tc);
    },
    schedule(until) {
      if (!playing) return;
      const th = theme();
      const buf = buffers[th];
      if (!buf) return; // the other theme's file may still be loading: keep what is playing
      const now = ctx.currentTime;
      if (next[th] < now) next[th] = now + 0.05;
      while (next[th] < until) {
        pass(th, next[th]);
        next[th] += buf.duration - XF;
      }
    },
    setDark(d) {
      isDark = !!d;
      const t = ctx.currentTime;
      lane.light.gain.setTargetAtTime(isDark ? 0 : 1, t, 1.6);
      lane.dark.gain.setTargetAtTime(isDark ? 1 : 0, t, 1.6);
    },
    get playing() { return playing; },
    nodeCount: () => 4,
  };
};
