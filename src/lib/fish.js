// Procedural goldfish, painted in a soft, Ghibli-ish watercolour style: a flexing body that follows its head,
// translucent flowing fins and tail with faint veins, a soft ink outline, koi-like patches and a pale belly.
// Pure canvas 2D, no assets. Two palettes (light / dark) and nothing neon.

export const TAU = Math.PI * 2;
export const rand = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const angDiff = (a, b) => {
  let d = b - a;
  while (d > Math.PI) d -= TAU;
  while (d < -Math.PI) d += TAU;
  return d;
};

export const PALETTES = {
  light: {
    outline: "rgba(96,56,30,0.40)",
    fin: ["rgba(255,150,66,0.50)", "rgba(255,208,140,0.12)"],
    vein: "rgba(130,66,30,0.14)",
    eye: "#2a1a12",
    belly: "rgba(255,243,214,0.70)",
    dorsal: "rgba(168,76,26,0.22)",
    shadow: "rgba(48,36,24,0.11)",
    glow: 0,
    body: { gold: ["#f9c552", "#f0902f", "#f8c65f"], red: ["#ff9a4d", "#e8552b", "#f4a042"], pale: ["#fbe29a", "#f6b95a", "#fadc92"] },
    patch: { white: "rgba(255,249,236,0.92)", red: "rgba(226,84,48,0.82)", dark: "rgba(120,52,24,0.45)" },
    ring: "70,52,38",
    pellet: "#b98f55",
  },
  dark: {
    outline: "rgba(255,226,182,0.34)",
    fin: ["rgba(255,168,88,0.52)", "rgba(255,208,146,0.12)"],
    vein: "rgba(255,212,152,0.18)",
    eye: "#1b100a",
    belly: "rgba(255,240,202,0.62)",
    dorsal: "rgba(120,44,12,0.30)",
    shadow: "rgba(0,0,0,0.30)",
    glow: 0.30,
    body: { gold: ["#ffd25a", "#ff9a3c", "#ffc860"], red: ["#ffa55a", "#ff6a38", "#ffb056"], pale: ["#ffe9ae", "#ffc368", "#ffe3a0"] },
    patch: { white: "rgba(255,247,230,0.92)", red: "rgba(255,96,58,0.88)", dark: "rgba(110,40,12,0.5)" },
    ring: "255,236,204",
    pellet: "#d8b574",
  },
};

// soft warm blob, pre-rendered once (a per-frame shadowBlur glow would be far too slow)
let glowSprite = null;
const getGlow = () => {
  if (glowSprite) return glowSprite;
  const c = document.createElement("canvas");
  c.width = c.height = 96;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(48, 48, 2, 48, 48, 48);
  grd.addColorStop(0, "rgba(255,176,76,0.55)");
  grd.addColorStop(0.5, "rgba(255,150,60,0.16)");
  grd.addColorStop(1, "rgba(255,140,50,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 96, 96);
  glowSprite = c;
  return c;
};

const N = 14;
// half-width along the body (t = 0 head .. 1 tail). The head term keeps the nose round instead of pinched.
const profile = (t) => Math.max(0.07, Math.pow(Math.sin(Math.PI * Math.pow(t, 0.82)), 0.7), 0.34 * (1 - t * 9));

const smoothClosed = (ctx, pts) => {
  const n = pts.length;
  ctx.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % n];
    ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
  }
  ctx.closePath();
};

export class Fish {
  constructor({ layer, len, type, x, y, a }) {
    this.layer = layer; // "back" (behind the shelf) or "front" (swims over it)
    this.len = len;
    this.type = type;
    this.scale = len / 120;
    this.W = len * 0.215;
    this.seg = (len * 0.9) / (N - 1);
    this.x = x;
    this.y = y;
    this.a = a;
    this.base = (layer === "front" ? rand(58, 86) : rand(36, 60)) * 1.55 * Math.pow(this.scale, 0.35);
    this.av = 0; // smoothed turn rate (rad/s) so heading changes curve instead of snapping
    this.v = this.base;
    this.seed = rand(0, 100);
    this.phase = rand(0, TAU);
    this.scare = 0;
    this.excite = 0;
    this.wob = 0;
    this.curious = layer === "front";
    this.nextSurface = rand(4, 11);
    // the pond sets these (it also drives the side-view style); this design just ignores the extra swim modes
    this.mode = "cruise";
    this.modeT = 0;
    this.speedMul = 1;
    this.spine = Array.from({ length: N }, (_, i) => ({ x: x - Math.cos(a) * this.seg * i, y: y - Math.sin(a) * this.seg * i }));
    // koi-like patches
    this.patches = [];
    const np = type === "red" ? 1 + (Math.random() < 0.5 ? 1 : 0) : Math.random() < 0.55 ? 2 : 0;
    for (let i = 0; i < np; i++) {
      this.patches.push({
        u: rand(0.12, 0.72), off: rand(-0.35, 0.35), rx: len * rand(0.1, 0.19), ry: this.W * rand(0.5, 0.8),
        color: type === "red" ? "white" : Math.random() < 0.55 ? "white" : "dark",
      });
    }
  }

  /** per-frame update called by the pond: advance the swim cycle and let the body trail the head */
  animate(dt) {
    this.phase += dt * (1.9 + this.v * 0.03 + this.excite * 1.6);
    this.follow();
  }

  follow() {
    const s = this.spine;
    s[0].x = this.x;
    s[0].y = this.y;
    for (let i = 1; i < N; i++) {
      const dx = s[i - 1].x - s[i].x;
      const dy = s[i - 1].y - s[i].y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > this.seg) {
        s[i].x += (dx / d) * (d - this.seg);
        s[i].y += (dy / d) * (d - this.seg);
      }
    }
  }

  draw(ctx, pal, dark) {
    const { len, W } = this;
    const amp = this.scale * (1.7 + this.v * 0.016) * (1 + this.wob * 0.5);
    // undulated spine
    const S = this.spine.map((p, i) => {
      const prev = this.spine[Math.max(0, i - 1)];
      const next = this.spine[Math.min(N - 1, i + 1)];
      const ang = Math.atan2(next.y - prev.y, next.x - prev.x);
      const w = Math.sin(this.phase - i * 0.4) * amp * (0.1 + 0.9 * Math.pow(i / (N - 1), 1.4));
      return { x: p.x - Math.sin(ang) * w, y: p.y + Math.cos(ang) * w, ang };
    });
    const nrm = (i) => ({ x: -Math.sin(S[i].ang), y: Math.cos(S[i].ang) });

    // body outline points
    const L = [];
    const R = [];
    for (let i = 0; i < N; i++) {
      const n = nrm(i);
      const w = W * profile(i / (N - 1));
      L.push([S[i].x + n.x * w, S[i].y + n.y * w]);
      R.push([S[i].x - n.x * w, S[i].y - n.y * w]);
    }
    // S[i].ang points along the spine toward the TAIL, so "forward" (the way the fish swims) is the opposite
    const hx = -Math.cos(S[0].ang);
    const hy = -Math.sin(S[0].ang);
    // rounded nose: a semicircular cap running right -> front -> left around the first spine point
    const n0 = nrm(0);
    const w0 = W * profile(0);
    const cap = [];
    for (let j = 1; j < 8; j++) {
      const th = Math.PI - (j * Math.PI) / 8;
      cap.push([S[0].x + n0.x * w0 * Math.cos(th) + hx * w0 * 0.95 * Math.sin(th), S[0].y + n0.y * w0 * Math.cos(th) + hy * w0 * 0.95 * Math.sin(th)]);
    }
    const tailEnd = [S[N - 1].x + Math.cos(S[N - 1].ang) * W * 0.08, S[N - 1].y + Math.sin(S[N - 1].ang) * W * 0.08];
    const pts = [...L, tailEnd, ...R.slice().reverse(), ...cap];

    // glow (dark mode): a soft warm sprite, not a per-frame blur
    if (dark && pal.glow) {
      const mid = S[4];
      ctx.globalAlpha = pal.glow;
      const gs = len * 1.55;
      ctx.drawImage(getGlow(), mid.x - gs / 2, mid.y - gs / 2, gs, gs);
      ctx.globalAlpha = 1;
    }

    // shadow on the pond floor
    ctx.save();
    ctx.translate(this.scale * 7, this.scale * 10);
    ctx.beginPath();
    smoothClosed(ctx, pts);
    ctx.fillStyle = pal.shadow;
    ctx.fill();
    ctx.restore();

    // tail fan + pectoral fins (behind the body)
    const lobe = (bx, by, ang, length, width, k) => {
      const wave = Math.sin(this.phase * 1.2 - 1.3 + k) * 0.2 * (0.7 + this.wob);
      const a2 = ang + wave;
      const dir = (aa, r) => [bx + Math.cos(aa) * r, by + Math.sin(aa) * r];
      const tip = dir(a2 + Math.sin(this.phase * 1.7 + k) * 0.06, length);
      const l1 = dir(a2 - width, length * 0.66);
      const l2 = dir(a2 - width * 0.55, length * 0.98);
      const r1 = dir(a2 + width * 0.55, length * 0.98);
      const r2 = dir(a2 + width, length * 0.66);
      const g = ctx.createLinearGradient(bx, by, tip[0], tip[1]);
      g.addColorStop(0, pal.fin[0]);
      g.addColorStop(1, pal.fin[1]);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.bezierCurveTo(l1[0], l1[1], l2[0], l2[1], tip[0], tip[1]);
      ctx.bezierCurveTo(r1[0], r1[1], r2[0], r2[1], bx, by);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = pal.vein;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (const f of [-0.45, 0, 0.45]) {
        const e = dir(a2 + f * width, length * 0.92);
        const c = dir(a2 + f * width * 0.7, length * 0.5);
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(c[0], c[1], e[0], e[1]);
      }
      ctx.stroke();
    };
    const tail = S[N - 1];
    const ta = Math.atan2(S[N - 1].y - S[N - 3].y, S[N - 1].x - S[N - 3].x);
    lobe(tail.x, tail.y, ta - 0.34, len * 0.62, 0.62, 0);
    lobe(tail.x, tail.y, ta + 0.34, len * 0.62, 0.62, 2.1);
    lobe(tail.x, tail.y, ta, len * 0.74, 0.66, 1.1);
    const pj = S[3];
    const flap = Math.sin(this.phase * 1.7) * 0.28;
    lobe(pj.x, pj.y, pj.ang + 1.1 + flap, len * 0.33, 0.62, 0.7);
    lobe(pj.x, pj.y, pj.ang - 1.1 - flap, len * 0.33, 0.62, 2.9);

    // body: gradient, patches, belly sheen, dorsal line
    const cols = pal.body[this.type];
    const g = ctx.createLinearGradient(S[0].x, S[0].y, S[N - 1].x, S[N - 1].y);
    g.addColorStop(0, cols[0]);
    g.addColorStop(0.5, cols[1]);
    g.addColorStop(1, cols[2]);
    ctx.beginPath();
    smoothClosed(ctx, pts);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (const p of this.patches) {
      const i = Math.round(p.u * (N - 1));
      const n = nrm(i);
      const w = W * profile(i / (N - 1));
      ctx.save();
      ctx.translate(S[i].x + n.x * p.off * w, S[i].y + n.y * p.off * w);
      ctx.rotate(S[i].ang);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, TAU);
      ctx.fillStyle = pal.patch[p.color];
      ctx.fill();
      ctx.restore();
    }
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    S.forEach((s, i) => (i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y)));
    ctx.strokeStyle = pal.belly;
    ctx.lineWidth = W * 0.42;
    ctx.globalAlpha = 0.55;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();

    ctx.beginPath();
    smoothClosed(ctx, pts);
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = Math.max(0.9, this.scale * 1.1);
    ctx.stroke();

    // eyes
    const e = 2;
    const n = nrm(e);
    const ew = W * profile(e / (N - 1)) * 0.64;
    for (const side of [1, -1]) {
      const ex = S[e].x + hx * W * 0.12 + n.x * ew * side;
      const ey = S[e].y + hy * W * 0.12 + n.y * ew * side;
      ctx.beginPath();
      ctx.arc(ex, ey, Math.max(1.1, W * 0.125), 0, TAU);
      ctx.fillStyle = pal.eye;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex - W * 0.035, ey - W * 0.04, Math.max(0.45, W * 0.04), 0, TAU);
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.fill();
    }
  }
}

/* ───────── small, cute fish: round bodies, big eyes, one species-specific marking each ───────── */
export const MINI_KINDS = ["clown", "tetra", "guppy", "betta", "minnow", "tetra"];
const MINI = {
  clown: { body: "#ff8a2b", belly: "#ffc07a", tail: "#ff7a1f", tailLen: 0.3, round: 0.23 },
  tetra: { body: "#a9bfdc", belly: "#e7eef7", tail: "#ea5a52", tailLen: 0.3, round: 0.17 },
  guppy: { body: "#f7d983", belly: "#fff0c2", tail: "#ff7ab8", tailLen: 0.4, round: 0.19 },
  betta: { body: "#6d63ff", belly: "#a99cff", tail: "#35c2ff", tailLen: 0.46, round: 0.19 },
  minnow: { body: "#dfe9df", belly: "#ffffff", tail: "#9fd9c8", tailLen: 0.3, round: 0.17 },
};

export class Mini extends Fish {
  constructor(o) {
    super({ ...o, type: "gold" });
    this.kind = o.kind;
    this.base *= 1.25; // small fish are quick and busy
    this.patches = [];
  }

  draw(ctx, pal, dark) {
    const k = MINI[this.kind];
    const { len } = this;
    const sp = this.spine;
    const pt = (i) => {
      const p = sp[i];
      const nx = sp[Math.min(N - 1, i + 1)];
      const pv = sp[Math.max(0, i - 1)];
      const ang = Math.atan2(nx.y - pv.y, nx.x - pv.x);
      const w = Math.sin(this.phase * 1.25 - i * 0.7) * len * 0.07 * (i / 9) * (1 + this.wob * 0.5);
      return { x: p.x - Math.sin(ang) * w, y: p.y + Math.cos(ang) * w, ang };
    };
    const B = 9; // body points 0..8, the tail fin continues past that
    const S = Array.from({ length: B }, (_, i) => pt(i));
    const hw = (i) => {
      const t = i / (B - 1);
      return len * k.round * Math.max(0.32, Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * t)), 0.75)) * (i === 0 ? 0.55 : 1);
    };
    const nrm = (i) => ({ x: -Math.sin(S[i].ang), y: Math.cos(S[i].ang) });

    // soft shadow + (dark mode) a faint glow so they read on a dark pond
    ctx.save();
    ctx.globalAlpha = dark ? 0.22 : 0.16;
    ctx.fillStyle = dark ? "#000" : "#2a2418";
    ctx.beginPath();
    ctx.ellipse(S[3].x + len * 0.08, S[3].y + len * 0.12, len * 0.34, len * 0.15, S[3].ang, 0, TAU);
    ctx.fill();
    ctx.restore();
    if (dark) {
      const gr = ctx.createRadialGradient(S[2].x, S[2].y, 0, S[2].x, S[2].y, len * 0.9);
      gr.addColorStop(0, "rgba(255,210,150,0.16)");
      gr.addColorStop(1, "rgba(255,210,150,0)");
      ctx.fillStyle = gr;
      ctx.fillRect(S[2].x - len, S[2].y - len, len * 2, len * 2);
    }

    // tail: a soft fan that follows the last body point
    const T = S[B - 1];
    const tailA = Math.atan2(sp[N - 1].y - sp[B - 1].y, sp[N - 1].x - sp[B - 1].x);
    const wag = Math.sin(this.phase * 1.25 - B * 0.7) * 0.35;
    const tl = len * k.tailLen;
    const spread = this.kind === "betta" || this.kind === "guppy" ? 0.7 : 0.5;
    ctx.save();
    ctx.translate(T.x, T.y);
    ctx.rotate(tailA + wag);
    ctx.beginPath();
    const notch = this.kind === "betta" || this.kind === "guppy" ? 0.78 : 0.88; // forked tail, narrow where it joins the body
    ctx.moveTo(-len * 0.03, 0);
    ctx.bezierCurveTo(tl * 0.25, -tl * 0.18, tl * 0.7, -tl * spread * 1.0, tl * 1.02, -tl * spread * 0.62);
    ctx.quadraticCurveTo(tl * notch, 0, tl * 1.02, tl * spread * 0.62);
    ctx.bezierCurveTo(tl * 0.7, tl * spread * 1.0, tl * 0.25, tl * 0.18, -len * 0.03, 0);
    const tg = ctx.createLinearGradient(0, 0, tl, 0);
    tg.addColorStop(0, k.tail);
    tg.addColorStop(1, this.kind === "betta" ? "#c26bff" : k.tail);
    ctx.globalAlpha = this.kind === "betta" || this.kind === "guppy" ? 0.82 : 0.9;
    ctx.fillStyle = tg;
    ctx.fill();
    if (this.kind === "guppy") { // little spots on the fan
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = "#6ad0ff";
      for (const [a, b] of [[0.5, -0.12], [0.62, 0.1], [0.78, -0.03]]) { ctx.beginPath(); ctx.arc(tl * a, tl * b, tl * 0.045, 0, TAU); ctx.fill(); }
    }
    ctx.restore();

    // body
    ctx.beginPath();
    for (let i = 0; i < B; i++) { const n = nrm(i); const h = hw(i); i ? ctx.lineTo(S[i].x + n.x * h, S[i].y + n.y * h) : ctx.moveTo(S[i].x + n.x * h, S[i].y + n.y * h); }
    const nose = S[0];
    const fx = -Math.cos(nose.ang); // the spine runs head -> tail, so "forward" is the opposite way
    const fy = -Math.sin(nose.ang);
    const hn = hw(0);
    for (let i = B - 1; i >= 0; i--) { const n = nrm(i); const h = hw(i); ctx.lineTo(S[i].x - n.x * h, S[i].y - n.y * h); }
    const n0 = nrm(0);
    ctx.quadraticCurveTo(nose.x + fx * (hn + len * 0.1), nose.y + fy * (hn + len * 0.1), nose.x + n0.x * hn, nose.y + n0.y * hn); // round snout
    ctx.closePath();
    const g = ctx.createLinearGradient(S[3].x + nrm(3).x * hw(3), S[3].y + nrm(3).y * hw(3), S[3].x - nrm(3).x * hw(3), S[3].y - nrm(3).y * hw(3));
    g.addColorStop(0, k.body);
    g.addColorStop(1, k.belly);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = dark ? "rgba(255,240,220,0.18)" : "rgba(60,40,20,0.3)";
    ctx.stroke();

    // species marking
    const band = (i, w, col) => { // a stripe across the body at point i
      const n = nrm(i);
      const h = hw(i) * 0.98;
      ctx.beginPath();
      ctx.moveTo(S[i].x + n.x * h - Math.cos(S[i].ang) * w, S[i].y + n.y * h - Math.sin(S[i].ang) * w);
      ctx.lineTo(S[i].x + n.x * h + Math.cos(S[i].ang) * w, S[i].y + n.y * h + Math.sin(S[i].ang) * w);
      ctx.lineTo(S[i].x - n.x * h + Math.cos(S[i].ang) * w, S[i].y - n.y * h + Math.sin(S[i].ang) * w);
      ctx.lineTo(S[i].x - n.x * h - Math.cos(S[i].ang) * w, S[i].y - n.y * h - Math.sin(S[i].ang) * w);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
    };
    if (this.kind === "clown") {
      band(3, len * 0.045, "#fff8ee");
      band(6, len * 0.04, "#fff8ee");
    } else if (this.kind === "tetra") {
      ctx.beginPath();
      for (let i = 2; i <= 7; i++) ctx.lineTo(S[i].x + nrm(i).x * hw(i) * 0.12, S[i].y + nrm(i).y * hw(i) * 0.12);
      ctx.lineWidth = Math.max(1.5, len * 0.05);
      ctx.strokeStyle = "#2fe0ff";
      ctx.lineCap = "round";
      ctx.stroke();
    } else if (this.kind === "betta") {
      band(5, len * 0.03, "rgba(255,255,255,0.35)");
    } else if (this.kind === "minnow") {
      ctx.beginPath();
      for (let i = 1; i <= 7; i++) ctx.lineTo(S[i].x + nrm(i).x * hw(i) * 0.7, S[i].y + nrm(i).y * hw(i) * 0.7);
      ctx.lineWidth = Math.max(1.2, len * 0.045);
      ctx.strokeStyle = "#58c1a8";
      ctx.lineCap = "round";
      ctx.stroke();
    }

    // big cute eyes
    const eh = hw(1);
    const n1 = nrm(1);
    const er = Math.max(1.6, len * 0.075);
    for (const sgn of [1, -1]) {
      const ex = S[1].x + n1.x * eh * 0.58 * sgn;
      const ey = S[1].y + n1.y * eh * 0.58 * sgn;
      ctx.beginPath();
      ctx.arc(ex, ey, er, 0, TAU);
      ctx.fillStyle = "#fff";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex - fx * er * 0.25, ey - fy * er * 0.25, er * 0.62, 0, TAU);
      ctx.fillStyle = "#14110d";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex - er * 0.2, ey - er * 0.25, er * 0.2, 0, TAU);
      ctx.fillStyle = "#fff";
      ctx.fill();
    }
  }
}
