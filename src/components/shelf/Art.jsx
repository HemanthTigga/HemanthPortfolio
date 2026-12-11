import React from "react";
import { GROUPS } from "../../mock/shelf";

// Screen-print palette (ink, cobalt, vermilion, green on cream).
const INK = "#161616";
const CREAM = "#E9E1CD";
const ACCENT = { cobalt: "#1B5F78", vermilion: "#C8321F", green: "#1E5B43", ink: INK };

// Spine boards, cycled along the shelf.
export const SPINE_TONES = [
  { bg: "#6E1B16", fg: "#F2E8D5" },
  { bg: "#1A1A1A", fg: "#F2E8D5" },
  { bg: "#1B5F78", fg: "#F2E8D5" },
  { bg: "#E3D8BC", fg: "#161616" },
  { bg: "#164735", fg: "#F2E8D5" },
];

const SERIF = "Manrope, system-ui, sans-serif";
const SANS = "'DM Sans', system-ui, sans-serif";

const badgeOf = (item) => GROUPS.find((g) => g.id === item.group)?.badge ?? "";

/* ───────────── Motifs (drawn in a 474-wide box, vertical centre y=590) ───────────── */
const Motif = ({ kind, accent }) => {
  const a = ACCENT[accent] || ACCENT.cobalt;
  switch (kind) {
    case "sun":
      return (
        <g>
          <circle cx="237" cy="560" r="128" fill={a} />
          {Array.from({ length: 9 }, (_, i) => (
            <rect key={i} x="62" y={640 + i * 17} width="350" height={3 + i * 0.5} fill={INK} opacity={0.9 - i * 0.07} />
          ))}
          <rect x="62" y="632" width="350" height="3" fill={INK} />
        </g>
      );
    case "bars":
      return (
        <g>
          {Array.from({ length: 7 }, (_, i) => {
            const h = 70 + i * 48;
            return <rect key={i} x={64 + i * 52} y={760 - h} width="36" height={h} fill={i % 3 === 2 ? a : INK} />;
          })}
          <rect x="52" y="760" width="372" height="4" fill={INK} />
        </g>
      );
    case "rings":
      return (
        <g fill="none" stroke={INK} strokeWidth="4">
          {[140, 112, 84, 56].map((r) => (
            <circle key={r} cx="237" cy="590" r={r} />
          ))}
          <circle cx="237" cy="590" r="28" fill={a} stroke="none" />
          <path d="M97 590H377M237 450V730" strokeWidth="2" opacity=".55" />
        </g>
      );
    case "stripes":
      return (
        <g>
          {/* Horizontal bands whose width follows the circle's chord (no clipPath, so no id clashes). */}
          {Array.from({ length: 14 }, (_, i) => {
            const r = 140;
            const dy = -r + 10 + i * 20 + 0;
            const half = Math.sqrt(Math.max(0, r * r - (dy + 10) * (dy + 10)));
            return <rect key={i} x={237 - half} y={590 + dy} width={half * 2} height="12" fill={i % 3 === 0 ? INK : a} />;
          })}
          <circle cx="237" cy="590" r="140" fill="none" stroke={INK} strokeWidth="4" />
        </g>
      );
    case "nodes": {
      const P = [
        [110, 500],
        [250, 450],
        [370, 520],
        [160, 640],
        [300, 620],
        [220, 740],
        [380, 700],
      ];
      const E = [[0, 1], [1, 2], [0, 3], [1, 4], [2, 4], [3, 4], [3, 5], [4, 5], [4, 6], [2, 6]];
      return (
        <g>
          {E.map(([i, j], k) => (
            <line key={k} x1={P[i][0]} y1={P[i][1]} x2={P[j][0]} y2={P[j][1]} stroke={INK} strokeWidth="3" />
          ))}
          {P.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i === 4 ? 26 : 16} fill={i === 4 || i === 1 ? a : CREAM} stroke={INK} strokeWidth="4" />
          ))}
        </g>
      );
    }
    case "wave":
      return (
        <g fill="none" strokeWidth="4">
          {Array.from({ length: 8 }, (_, i) => {
            const y = 470 + i * 38;
            const amp = 22 + (i % 3) * 8;
            return (
              <path
                key={i}
                d={`M60 ${y} C 120 ${y - amp}, 170 ${y - amp}, 237 ${y} S 354 ${y + amp}, 414 ${y}`}
                stroke={i === 4 ? a : INK}
                strokeWidth={i === 4 ? 8 : 3}
              />
            );
          })}
        </g>
      );
    case "grid":
      return (
        <g>
          {Array.from({ length: 6 }, (_, r) =>
            Array.from({ length: 8 }, (_, c) => {
              const hot = (r * 3 + c * 2) % 7 === 0;
              return <circle key={`${r}-${c}`} cx={76 + c * 46} cy={470 + r * 50} r={hot ? 16 : 7} fill={hot ? a : INK} />;
            }),
          )}
        </g>
      );
    case "mountain":
    default:
      return (
        <g>
          <circle cx="330" cy="500" r="52" fill={a} />
          <path d="M40 760 L190 480 L290 650 L350 560 L434 760 Z" fill={INK} />
          <path d="M190 480 L226 548 L190 538 L168 556 Z" fill={CREAM} />
          <path d="M40 760 H434" stroke={INK} strokeWidth="6" />
        </g>
      );
  }
};

/* Size a title line so it fills ~394 units; textLength fine-tunes long ones. */
const lineSize = (text, max) => Math.max(34, Math.min(max, 394 / (text.length * 0.6)));

/* ───────────── Cover (474 × 900) ───────────── */
export const CoverContent = ({ item }) => {
  const a = ACCENT[item.accent] || ACCENT.cobalt;
  const lines = item.coverLines;
  const maxSize = lines.length > 2 ? 104 : 120;
  let y = 150;
  return (
    <g>
      <rect width="474" height="900" fill={CREAM} />
      <rect x="16" y="16" width="442" height="868" fill="none" stroke={INK} strokeWidth="1.2" opacity=".55" />
      <text x="40" y="62" fontFamily={SANS} fontWeight="600" fontSize="14" letterSpacing="2.4" fill={INK}>
        {`${badgeOf(item)} / ${item.when.toUpperCase()}`}
      </text>
      <rect x="40" y="76" width="64" height="5" fill={a} />
      {lines.map((ln, i) => {
        const size = lineSize(ln, maxSize);
        const baseline = y + size * 0.78;
        y += size * 0.92;
        return (
          <text
            key={i}
            x="40"
            y={baseline}
            fontFamily={SERIF}
            fontWeight="700"
            fontSize={size}
            fill={i === 1 && lines.length > 2 ? a : INK}
            textLength={ln.length >= 6 ? 394 : undefined}
            lengthAdjust="spacingAndGlyphs"
          >
            {ln}
          </text>
        );
      })}
      <Motif kind={item.motif} accent={item.accent} />
      <rect x="40" y="808" width="394" height="2" fill={INK} />
      <text x="40" y="846" fontFamily={SANS} fontWeight="600" fontSize="14" letterSpacing="2" fill={INK}>
        {item.foot}
      </text>
      <rect x="338" y="826" width="96" height="30" fill="none" stroke={INK} strokeWidth="1.6" />
      <text x="386" y="846" textAnchor="middle" fontFamily={SANS} fontWeight="600" fontSize="13" letterSpacing="1.6" fill={INK}>
        {item.chip}
      </text>
    </g>
  );
};

export const Cover = ({ item }) => (
  <svg viewBox="0 0 474 900" preserveAspectRatio="none" role="img" aria-hidden="true">
    <CoverContent item={item} />
  </svg>
);

/* ───────────── Spine (142 × 840) ───────────── */
export const Spine = ({ item, tone }) => {
  const a = ACCENT[item.accent] || ACCENT.cobalt;
  const text = item.spine;
  const size = Math.max(30, Math.min(66, 560 / (text.length * 0.6)));
  const lightBoard = tone.bg === "#E3D8BC";
  return (
    <svg viewBox="0 0 142 840" preserveAspectRatio="none" role="img" aria-hidden="true">
      <rect width="142" height="840" fill={tone.bg} />
      <rect x="9" y="9" width="124" height="822" fill="none" stroke={tone.fg} strokeWidth="1.2" opacity=".45" />
      <circle cx="71" cy="78" r="30" fill={lightBoard ? a : CREAM} opacity={lightBoard ? 1 : 0.92} />
      <circle cx="71" cy="78" r="12" fill={tone.bg} />
      <text
        transform="translate(92 742) rotate(-90)"
        fontFamily={SERIF}
        fontWeight="700"
        fontSize={size}
        fill={tone.fg}
        textLength={text.length >= 8 ? 570 : undefined}
        lengthAdjust="spacingAndGlyphs"
      >
        {text}
      </text>
      <text x="71" y="776" textAnchor="middle" fontFamily={SANS} fontWeight="600" fontSize="12" letterSpacing="3.2" fill={tone.fg}>
        TIGGA
      </text>
      <rect x="31" y="788" width="80" height="24" fill="none" stroke={tone.fg} strokeWidth="1.4" />
      <text x="71" y="805" textAnchor="middle" fontFamily={SANS} fontWeight="600" fontSize="11" letterSpacing="1.8" fill={tone.fg}>
        {badgeOf(item)}
      </text>
    </svg>
  );
};
