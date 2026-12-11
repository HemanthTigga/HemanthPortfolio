import React, { memo, useEffect, useRef, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { GROUPS, shelfItems as ITEMS } from "../mock/shelf";
import { profile, RESUME_URL as RESUME } from "../mock/mock";
import { openPanel } from "../lib/panels";
import { popLayer, pushLayer } from "../lib/backStack";
import { useTheme } from "../contexts/ThemeContext";
import SoundToggle from "./SoundToggle";
import { sfx } from "../lib/sfx";
import { reducedMotion } from "../lib/motion";
import MotionToggle from "./MotionToggle";
import { scrollToId, startScroll, stopScroll } from "../lib/scroll";
import { Cover, CoverContent, Spine, SPINE_TONES } from "./shelf/Art";
import "./shelf/shelf.css";

const N = ITEMS.length;
const COPIES = 3;
const TOTAL = N * COPIES;
const START = 0;
const EASE = "cubic-bezier(.2,.8,.2,1)";
const BLOBS = [
  [150, 330, 0],
  [340, 600, 120],
  [250, 120, 220],
  [90, 760, 300],
  [400, 250, 360],
  [260, 860, 420],
  [230, 470, 180],
];

const goTo = (id) => (e) => {
  e.preventDefault();
  scrollToId(id);
};
const intro = (ms) => ({ "--sh-d": `${ms}ms` });

/* The 36 tapes (3 copies of the shelf so wrapping always happens off-screen). Static: the engine moves them. */
const Tapes = memo(function Tapes() {
  return (
    <div className="sh-stage">
      {Array.from({ length: TOTAL }, (_, v) => {
        const item = ITEMS[v % N];
        return (
          <button
            key={v}
            type="button"
            className="sh-tape"
            data-v={v}
            tabIndex={-1}
            aria-hidden={Math.floor(v / N) !== 1}
            aria-label={item.title}
          >
            <span className="sh-face sh-sp">
              <Spine item={item} tone={SPINE_TONES[(v % N) % SPINE_TONES.length]} />
            </span>
            <span className="sh-face sh-cv">
              <Cover item={item} />
            </span>
          </button>
        );
      })}
    </div>
  );
});

const Hero = () => {
  const rootRef = useRef(null);
  const api = useRef({});
  const { theme, toggle } = useTheme();
  const [active, setActive] = useState(START);
  const item = ITEMS[active];

  useEffect(() => {
    const root = rootRef.current;
    const stage = root.querySelector(".sh-stage");
    const shelf = root.querySelector(".sh-shelf");
    const tapes = [...stage.querySelectorAll(".sh-tape")];
    const q = (sel) => root.querySelector(sel);
    const probe = q(".sh-probe");
    const cursor = q(".sh-cursor");
    const ring = q(".sh-play");
    const detail = q(".sh-detail");
    const closeBtn = q(".sh-close");
    const lines = [...detail.querySelectorAll(".sh-line")];
    const blobEls = [...detail.querySelectorAll(".sh-blob")];
    const tabEls = [...root.querySelectorAll(".sh-tab")];
    const tabInd = q(".sh-tab-ind");
    const caps = [q(".sh-cap-title"), q(".sh-cap-sub"), q(".sh-cap-year")];

    const reduce = reducedMotion();
    const fine = window.matchMedia("(pointer: fine)").matches;

    // geometry
    let H = 0, ws = 0, d = 0, gap = 0, W = 0, RH = 0;
    // motion state
    let s = START + N;
    let vel = 0; // the shelf's velocity (the spring needs it)
    let T = s;
    let hoverV = -1;
    let activeIdx = START;
    let lastDir = 1;
    let mx = -999, my = -999, cx = -999, cy = -999;
    let tiltX = 0, tiltY = 0;
    let onCover = false, isOpen = false, dragging = false, inside = false, overBtn = false;
    let suppressClick = false;
    let settledPrev = true, userMoved = false;
    let cursorState = "out";
    let inkOn = false, inkStart = 0;
    let anims = [];
    let prevOverflow = "";
    let raf = 0, running = false, last = performance.now();
    let introStart = null, introDone = reduce;
    const lift = new Float32Array(TOTAL);
    const rel = new Float32Array(TOTAL);
    const vis = new Uint8Array(TOTAL).fill(1);

    const smooth = (x) => x * x * (3 - 2 * x);
    const B = (r) => (Math.abs(r) < 1 ? (r + Math.sin(Math.PI * r) / Math.PI) / 2 : Math.sign(r) * 0.5);
    const wrap = (x) => ((((x + TOTAL / 2) % TOTAL) + TOTAL) % TOTAL) - TOTAL / 2;
    const modN = (i) => ((i % N) + N) % N;

    /* ───────── measuring ───────── */
    const updateIndicator = () => {
      const gi = GROUPS.findIndex((g) => g.id === ITEMS[activeIdx].group) + 1;
      const t = tabEls[gi];
      if (!t) return;
      tabInd.style.width = `${t.offsetWidth}px`;
      tabInd.style.transform = `translateX(${t.offsetLeft}px)`;
      tabEls.forEach((b, i) => b.classList.toggle("is-active", i === gi));
    };

    const measure = () => {
      H = probe.offsetHeight;
      ws = (H * 142) / 840;
      d = (H * 474) / 900;
      gap = H * 0.03;
      const r = root.getBoundingClientRect();
      W = r.width;
      RH = r.height;
      stage.style.setProperty("--ws", `${ws}px`);
      stage.style.setProperty("--d", `${d}px`);
      ring.style.left = `${W / 2 - 0.5 * d - 6}px`;
      ring.style.top = `${RH / 2 + 0.36 * H}px`;
      updateIndicator();
    };

    /* ───────── caption ───────── */
    const swap = (mask, text, dir, instant) => {
      const old = [...mask.children];
      const sp = document.createElement("span");
      sp.className = "sh-cap-span";
      sp.textContent = text;
      mask.appendChild(sp);
      if (instant || reduce) {
        old.forEach((o) => o.remove());
        return;
      }
      sp.animate([{ transform: `translateY(${dir * 105}%)` }, { transform: "translateY(0)" }], { duration: 650, easing: EASE, fill: "both" });
      old.forEach((o) => {
        if (o._leaving) return;
        o._leaving = true;
        const cur = getComputedStyle(o).transform;
        const a = o.animate(
          [{ transform: cur === "none" ? "translateY(0)" : cur }, { transform: `translateY(${-dir * 105}%)` }],
          { duration: 650, easing: EASE, fill: "both" },
        );
        a.onfinish = () => o.remove();
      });
    };
    const setCaption = (i, dir, instant) => {
      const it = ITEMS[i];
      [it.title, it.kicker, it.when].forEach((t, j) => swap(caps[j], t, dir, instant));
    };
    const changeActive = (i, dir) => {
      activeIdx = i;
      sfx.tick(0.82 + (i % 6) * 0.1);
      // sliding tapes disturb the water around the shelf
      const rr0 = root.getBoundingClientRect();
      window.dispatchEvent(new CustomEvent("water:disturb", { detail: { x: rr0.left + W / 2, y: rr0.top + RH / 2, strength: userMoved ? 1 : 0 } }));
      setActive(i);
      setCaption(i, dir, false);
      updateIndicator();
    };

    /* ───────── navigation ───────── */
    const dismissHint = () => root.classList.add("hint-off");
    const step = (dir) => {
      if (isOpen) return;
      dismissHint();
      userMoved = true;
      sfx.slide();
      T = Math.round(T) + dir;
    };
    const jumpTo = (i) => {
      if (isOpen) return;
      dismissHint();
      userMoved = true;
      sfx.slide();
      const cur = Math.round(T);
      let delta = modN(i - modN(cur));
      if (delta > N / 2) delta -= N;
      T = cur + delta;
    };

    /* ───────── detail sheet ───────── */
    const coverRect = () => {
      let bv = 0, best = 1e9;
      for (let v = 0; v < TOTAL; v++) {
        const a = Math.abs(rel[v]);
        if (a < best) { best = a; bv = v; }
      }
      return tapes[bv].querySelector(".sh-cv").getBoundingClientRect();
    };
    const clipFor = (rect) =>
      `inset(${rect.top}px ${window.innerWidth - rect.right}px ${window.innerHeight - rect.bottom}px ${rect.left}px round 3px)`;

    let layer = null; // the history entry for the open sheet (so Back closes it)
    const openDetail = () => {
      if (isOpen) return;
      T = Math.round(T);
      isOpen = true;
      layer = pushLayer(() => { layer = null; doCloseDetail(); });
      sfx.whoosh(1);
      const rect = coverRect();
      prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      stopScroll();
      detail.style.visibility = "visible";
      detail.setAttribute("aria-hidden", "false");
      detail.style.transformOrigin = `${rect.left + rect.width / 2}px ${rect.top + rect.height / 2}px`;
      anims.forEach((a) => a.cancel());
      anims = [
        detail.animate(
          [
            { clipPath: clipFor(rect), transform: "rotate(-4.5deg)" },
            { clipPath: "inset(0px 0px 0px 0px round 0px)", transform: "rotate(0deg)" },
          ],
          { duration: reduce ? 1 : 1050, easing: "cubic-bezier(.76,0,.18,1)", fill: "both" },
        ),
      ];
      lines.forEach((ln, i) =>
        anims.push(
          ln.animate([{ transform: "translateY(110%)" }, { transform: "translateY(0)" }], {
            duration: reduce ? 1 : 900,
            delay: reduce ? 0 : 620 + i * 75,
            easing: EASE,
            fill: "both",
          }),
        ),
      );
      inkOn = true;
      inkStart = performance.now() + (reduce ? -5000 : 520);
      if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(loop); }
      setTimeout(() => closeBtn.focus({ preventScroll: true }), 50);
    };

    const doCloseDetail = () => {
      if (!isOpen) return;
      const rect = coverRect();
      sfx.whoosh(-1);
      const a = detail.animate(
        [
          { clipPath: "inset(0px 0px 0px 0px round 0px)", transform: "rotate(0deg)" },
          { clipPath: clipFor(rect), transform: "rotate(-4.5deg)" },
        ],
        { duration: reduce ? 1 : 850, easing: "cubic-bezier(.76,0,.18,1)", fill: "both" },
      );
      a.onfinish = () => {
        anims.forEach((x) => x.cancel());
        a.cancel();
        anims = [];
        detail.style.visibility = "hidden";
        detail.setAttribute("aria-hidden", "true");
        document.body.style.overflow = prevOverflow;
        startScroll();
        isOpen = false;
        inkOn = false;
        blobEls.forEach((c) => c.setAttribute("r", "0"));
      };
    };

    // the X, Esc and "Get in touch": go Back if there is a history entry for the sheet, else just close it
    const closeDetail = () => {
      if (!isOpen) return;
      if (layer != null && popLayer(layer)) return;
      layer = null;
      doCloseDetail();
    };
    api.current = { step, jumpTo, openDetail, closeDetail };

    /* ───────── frame ───────── */
    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      // Moving toward the target: while dragging it follows the hand closely; otherwise a critically damped spring,
      // which eases in AND out (no instant kick at the start, no overshoot), a little slower than before.
      const diff = T - s;
      if (reduce) { s = T; vel = 0; }
      else if (dragging) {
        const ns = s + diff * (1 - Math.exp(-18 * dt));
        vel = (ns - s) / Math.max(dt, 1e-3);
        s = ns;
      } else {
        const w = 4.2;
        const n = Math.max(1, Math.ceil(dt / 0.008)); // small sub-steps keep it stable on slow frames
        const h = dt / n;
        for (let i = 0; i < n; i++) {
          vel += (w * w * (T - s) - 2 * w * vel) * h;
          s += vel * h;
        }
        if (Math.abs(T - s) < 1e-4 && Math.abs(vel) < 1e-3) { s = T; vel = 0; }
      }
      if (Math.abs(s) > 4 * N) {
        const sh = Math.trunc(s / N) * N;
        s -= sh;
        T -= sh;
      }

      const nowSettled = Math.abs(T - s) < 0.012 && Math.abs(vel) < 0.06;
      if (nowSettled && !settledPrev) {
        settledPrev = true;
        if (userMoved) sfx.thunk();
      } else if (!nowSettled) settledPrev = false;

      const a = modN(Math.round(s));
      if (Math.abs(T - s) > 1e-4) lastDir = Math.sign(T - s) || lastDir;
      if (a !== activeIdx) changeActive(a, lastDir);

      // tilt toward the cursor
      const rr = root.getBoundingClientRect();
      const cxm = rr.left + W / 2;
      const cym = rr.top + RH / 2;
      const settled = Math.abs(T - s) < 0.3;
      onCover = !isOpen && inside && settled && Math.abs(mx - cxm) < 0.55 * d && Math.abs(my - cym) < 0.55 * H;
      let ttx = 0, tty = 0;
      if (onCover) {
        tty = ((mx - cxm) / (0.55 * d)) * 9;
        ttx = (-(my - cym) / (H / 2)) * 6;
      } else if (inside && !isOpen) {
        tty = ((mx - cxm) / W) * 5;
      }
      const kt = reduce ? 1 : 1 - Math.exp(-7 * dt);
      tiltY += (tty - tiltY) * kt;
      tiltX += (ttx - tiltX) * kt;

      // tapes
      const kl = reduce ? 1 : 1 - Math.exp(-12 * dt);
      for (let v = 0; v < TOTAL; v++) {
        const r = wrap(v - s);
        rel[v] = r;
        const x = r * (ws + gap) + (d - ws + 1.6 * gap) * B(r);
        const el = tapes[v];
        if (Math.abs(x) > W / 2 + 1.5 * d) {
          if (vis[v]) { el.style.visibility = "hidden"; vis[v] = 0; }
          continue;
        }
        if (!vis[v]) { el.style.visibility = ""; vis[v] = 1; }
        const ar = Math.abs(r);
        const o = smooth(Math.max(0, 1 - ar));
        const target = hoverV === v && ar > 0.5 ? 1 : 0;
        lift[v] += (target - lift[v]) * kl;
        const ry = -90 * o + tiltY * o;
        const rx = tiltX * o;
        const rz = -4.5 * o;
        const tz = o * 0.2 * H;
        let ty = -o * 0.025 * H - lift[v] * 0.045 * H;
        if (!introDone) {
          // tapes rise from below the floor, nearest the centre first
          const p = introStart == null ? 0 : Math.min(1, Math.max(0, (now - introStart - ar * 55) / 1400));
          ty += Math.pow(1 - p, 4) * (RH * 0.5 + H * 0.9);
        }
        el.style.transform = `translate3d(${x.toFixed(2)}px,${ty.toFixed(2)}px,${tz.toFixed(2)}px) rotateZ(${rz.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
        el.style.zIndex = Math.round(100 - ar * 4);
        if (inside && !isOpen) el.style.setProperty("--lx", `${Math.max(-60, Math.min(160, ((mx - (rr.left + W / 2 + x)) / ws) * 100 + 50)).toFixed(0)}%`);
        el.style.setProperty("--shs", (o * 0.55).toFixed(3));
        el.style.setProperty("--shc", ((1 - o) * 0.5).toFixed(3));
      }

      if (!introDone && introStart != null && now - introStart > 3000) introDone = true;

      // play ring
      const ringScale = isOpen || !introDone ? 0 : smooth(Math.max(0, 1 - Math.abs(T - s) * 3));
      ring.style.transform = `scale(${ringScale.toFixed(3)})`;
      ring.style.pointerEvents = ringScale > 0.6 ? "auto" : "none";

      // cursor
      if (fine) {
        const kc = reduce ? 1 : 1 - Math.exp(-16 * dt);
        cx += (mx - cx) * kc;
        cy += (my - cy) * kc;
        cursor.style.transform = `translate3d(${cx}px,${cy}px,0)`;
        let st = "";
        if (!inside) st = "out";
        else if (isOpen) st = overBtn ? "btn" : "";
        else if (onCover) st = "open";
        else if (hoverV >= 0 && Math.abs(rel[hoverV]) > 0.5) st = "spine";
        else if (overBtn) st = "btn";
        if (st !== cursorState) {
          cursorState = st;
          cursor.className = `sh-cursor ${st}`;
        }
      }

      // ink reveal
      if (inkOn) {
        const t = now - inkStart;
        blobEls.forEach((c, i) => {
          const p = Math.min(1, Math.max(0, (t - BLOBS[i][2]) / 1250));
          c.setAttribute("r", String((1 - Math.pow(1 - p, 3)) * 720));
        });
        if (t > 2400) inkOn = false;
      }
    };
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      tick(now);
    };

    /* ───────── input ───────── */
    const onMove = (e) => {
      mx = e.clientX;
      my = e.clientY;
      if (!inside) { inside = true; cx = mx; cy = my; }
      const tp = e.target.closest?.(".sh-tape");
      const hv = tp && !isOpen ? Number(tp.dataset.v) : -1;
      if (hv !== hoverV && hv >= 0 && Math.abs(rel[hv]) > 0.5) sfx.tick(1.45, 0.4);
      hoverV = hv;
      overBtn = !!e.target.closest?.("a, button:not(.sh-tape)");
    };
    const onLeave = () => { inside = false; hoverV = -1; overBtn = false; };

    let dragStart = null;
    const onDown = (e) => {
      if (isOpen || (e.pointerType === "mouse" && e.button !== 0)) return;
      suppressClick = false;
      dismissHint();
      dragStart = { x: e.clientX, T0: T };
    };
    const onDragMove = (e) => {
      if (!dragStart) return;
      const dx = e.clientX - dragStart.x;
      if (!dragging && Math.abs(dx) > 5) { dragging = true; userMoved = true; sfx.slide(); }
      if (dragging) T = dragStart.T0 - dx / (ws + gap);
    };
    const onUp = () => {
      if (dragStart && dragging) {
        T = Math.round(T);
        suppressClick = true;
      }
      dragging = false;
      dragStart = null;
    };
    const onClick = (e) => {
      if (suppressClick) { suppressClick = false; return; }
      if (isOpen) return;
      // a click anywhere on the open cover opens it (not only on its spine or the play ring), using the same
      // area the custom cursor treats as "open"
      const rr = root.getBoundingClientRect();
      if (Math.abs(T - s) < 0.3 && Math.abs(e.clientX - (rr.left + W / 2)) < 0.55 * d && Math.abs(e.clientY - (rr.top + RH / 2)) < 0.55 * H && !e.target.closest("a, button:not(.sh-tape)")) {
        openDetail();
        return;
      }
      const tp = e.target.closest(".sh-tape");
      if (!tp) return;
      const r = rel[Number(tp.dataset.v)];
      if (Math.abs(r) < 0.5) openDetail();
      else T = Math.round(T + r);
    };

    // Only horizontal wheel/trackpad input moves the shelf: vertical scrolling always scrolls the page.
    let wheelTimer = 0;
    const onWheel = (e) => {
      if (isOpen || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      dismissHint();
      T += (e.deltaX / (ws + gap)) * 0.5;
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(() => { T = Math.round(T); }, 160);
    };

    const heroVisible = () => {
      const r = root.getBoundingClientRect();
      return r.bottom > RH * 0.4 && r.top < window.innerHeight - RH * 0.4;
    };
    const onKey = (e) => {
      if (e.key === "Escape") { closeDetail(); return; }
      if (isOpen) return;
      const t = e.target;
      const typing = t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
      if (typing || e.metaKey || e.ctrlKey || e.altKey || !heroVisible()) return;
      if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "Enter" && (t === document.body || t === root)) openDetail();
    };

    const io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting && !running) { running = true; last = performance.now(); raf = requestAnimationFrame(loop); }
      else if (!en.isIntersecting && running && !isOpen) { running = false; cancelAnimationFrame(raf); }
    });
    const ro = new ResizeObserver(() => { measure(); if (!running) tick(performance.now()); });

    measure();
    setCaption(START, 1, true);
    tick(performance.now());
    let introTimer = 0;
    const beginIntro = () => {
      if (introStart != null) return;
      introStart = performance.now();
      root.classList.add("is-in");
    };
    if (reduce) {
      introStart = 0;
      root.classList.add("is-in");
    } else {
      const ready = document.fonts?.ready ?? Promise.resolve();
      // while the site opening plays, the shelf waits for it ("site:open"), with a fallback so it can never hang
      const gate = document.documentElement.dataset.intro === "on"
        ? new Promise((res) => { window.addEventListener("site:open", res, { once: true }); setTimeout(res, 16000); })
        : Promise.resolve();
      Promise.race([ready, new Promise((r) => setTimeout(r, 1200))]).then(() => gate).then(() => {
        introTimer = window.setTimeout(beginIntro, 90);
      });
    }
    io.observe(root);
    ro.observe(root);
    document.fonts?.ready.then(updateIndicator);

    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
    shelf.addEventListener("pointerdown", onDown);
    shelf.addEventListener("click", onClick);
    shelf.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("pointermove", onDragMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("keydown", onKey);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(wheelTimer);
      clearTimeout(introTimer);
      io.disconnect();
      ro.disconnect();
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      shelf.removeEventListener("pointerdown", onDown);
      shelf.removeEventListener("click", onClick);
      shelf.removeEventListener("wheel", onWheel);
      window.removeEventListener("pointermove", onDragMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("keydown", onKey);
      anims.forEach((a) => a.cancel());
      if (isOpen) {
        document.body.style.overflow = prevOverflow;
        startScroll();
      }
    };
  }, []);

  const firstOf = (gid) => ITEMS.findIndex((i) => i.group === gid);

  return (
    <section ref={rootRef} id="hero" aria-label="Selected work" className="shelf-hero">
      {/* Top bar */}
      <div className="sh-top">
        <span className="sh-lbl sh-status sh-intro" style={intro(300)}>
          <i className="sh-dot" />
          <span>
            <span className="txt-long">Open to </span>roles
          </span>
        </span>
        <a href="#hero" onClick={goTo("hero")} className="sh-logo sh-intro" style={intro(150)} aria-label={profile.name}>
          <span className="sh-logo-name">{profile.name}</span>
          <span className="sh-logo-sub">Java / Microservices</span>
        </a>
        <span className="sh-right sh-intro" style={intro(450)}>
          <MotionToggle className="sh-theme" />
          <SoundToggle className="sh-theme" />
          <button type="button" className="sh-theme" onClick={(e) => { sfx.wave(); toggle(e); }} aria-label="Toggle theme">
            {theme === "dark" ? <Sun size={12} strokeWidth={1.8} /> : <Moon size={12} strokeWidth={1.8} />}
          </button>
          <button type="button" className="sh-lbl sh-box sh-recruit" onClick={() => openPanel("recruiter")}>
            For recruiters
          </button>
          <a className="sh-lbl sh-box" href={RESUME} download>
            Résumé ↓
          </a>
        </span>
      </div>

      {/* Tabs */}
      <nav className="sh-tabs sh-intro" style={intro(700)} aria-label="Filter the shelf">
        <i className="sh-tab-ind" />
        <button type="button" className="sh-lbl sh-tab" onClick={() => api.current.jumpTo?.(0)}>
          All
        </button>
        {GROUPS.map((g) => (
          <button key={g.id} type="button" className="sh-lbl sh-tab" onClick={() => api.current.jumpTo?.(firstOf(g.id))}>
            {g.tab}
          </button>
        ))}
      </nav>

      {/* Shelf */}
      <div className="sh-probe" aria-hidden="true" />
      <div className="sh-shelf">
        <Tapes />
      </div>

      <button type="button" className="sh-play" aria-label="Open details" onClick={() => api.current.openDetail?.()}>
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M1 0.5 L11 6 L1 11.5 Z" fill="currentColor" />
        </svg>
      </button>

      {/* Caption */}
      <div className="sh-caption sh-intro" style={intro(1000)} aria-live="polite">
        <div className="sh-cap-mask sh-cap-title" />
        <div className="sh-cap-mask sh-cap-sub sh-lbl" />
        <div className="sh-cap-mask sh-cap-year" />
      </div>
      <div className="sh-hint sh-lbl sh-intro" style={intro(1600)} aria-hidden="true">
        <span className="fine">Drag · Click · ← → · Feed the fish</span>
        <span className="coarse">Swipe · Tap · Feed the fish</span>
      </div>

      <button type="button" className="sh-arrow l sh-intro" style={intro(1200)} aria-label="Previous" onClick={() => api.current.step?.(-1)}>
        <svg width="18" height="10" viewBox="0 0 18 10" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
          <path d="M5 1 L1 5 L5 9 M1 5 H17" />
        </svg>
      </button>
      <button type="button" className="sh-arrow r sh-intro" style={intro(1250)} aria-label="Next" onClick={() => api.current.step?.(1)}>
        <svg width="18" height="10" viewBox="0 0 18 10" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
          <path d="M13 1 L17 5 L13 9 M17 5 H1" />
        </svg>
      </button>

      {/* Footer */}
      <div className="sh-foot sh-lbl sh-intro" style={intro(1300)}>
        <span>© {profile.name}</span>
        <button type="button" className="sh-scroll" onClick={goTo("proof")} aria-label="Scroll to the next section">Scroll <span className="sh-scroll-arrow">↓</span></button>
        <span className="sh-foot-nav">
          <a href="#proof" onClick={goTo("proof")}>Proof</a>
          <a href="#about" onClick={goTo("about")}>About</a>
          <a href="#skills" onClick={goTo("skills")}>Skills</a>
          <a href="#contact" onClick={goTo("contact")}>Contact</a>
        </span>
      </div>

      {/* Cursor (fine pointers only; scoped to the hero) */}
      <div className="sh-cursor out" aria-hidden="true">
        <i className="sh-c-ring" />
        <b className="sh-c-dot" />
        <span className="sh-c-label sh-lbl">
          OPEN
        </span>
      </div>

      {/* Detail sheet */}
      <div className="sh-detail" data-lenis-prevent role="dialog" aria-modal="true" aria-hidden="true" aria-label={item.title}>
        <button type="button" className="sh-lbl sh-box sh-close" onClick={() => api.current.closeDetail?.()}>
          Close ✕
        </button>
        <div className="sh-dlogo" aria-hidden="true">
          <span className="sh-logo-name">{profile.name}</span>
          <span className="sh-logo-sub sh-lbl" style={{ letterSpacing: "0.34em" }}>Java / Microservices</span>
        </div>
        <div className="sh-dleft">
          <div className="sh-mask"><span className="sh-line sh-lbl sh-cobalt">{item.kicker}</span></div>
          <div className="sh-mask"><h2 className="sh-line sh-dtitle">{item.title}</h2></div>
          <div className="sh-mask"><span className="sh-line sh-lbl sh-muted">{item.meta}</span></div>
          <div className="sh-mask"><p className="sh-line sh-syn">{item.summary}</p></div>
          <div className="sh-mask">
            <ul className="sh-line sh-points">
              {item.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
          <div className="sh-mask"><p className="sh-line sh-credit">{item.tags.join("  ·  ")}</p></div>
          <div className="sh-mask">
            <button
              type="button"
              className="sh-line sh-lbl sh-cta"
              onClick={() => {
                api.current.closeDetail?.();
                setTimeout(() => scrollToId("contact"), 950);
              }}
            >
              Get in touch →
            </button>
          </div>
        </div>
        <div className="sh-poster">
          <svg viewBox="0 0 474 900" aria-hidden="true">
            <defs>
              <filter id="sh-ink-f" filterUnits="userSpaceOnUse" x="-200" y="-200" width="874" height="1300">
                <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="3" seed="7" result="n" />
                <feDisplacementMap in="SourceGraphic" in2="n" scale="120" xChannelSelector="R" yChannelSelector="G" />
              </filter>
              <mask id="sh-ink" maskUnits="userSpaceOnUse" x="-200" y="-200" width="874" height="1300">
                <g filter="url(#sh-ink-f)" fill="#fff">
                  {BLOBS.map(([bx, by], i) => (
                    <circle key={i} className="sh-blob" cx={bx} cy={by} r="0" />
                  ))}
                </g>
              </mask>
            </defs>
            <g mask="url(#sh-ink)">
              <CoverContent item={item} />
            </g>
          </svg>
        </div>
      </div>
      {/* Phones: Close and "Get in touch" stay at the bottom of the screen while the sheet scrolls */}
      <div className="sh-dock">
        <button type="button" className="sh-lbl sh-dock-btn" onClick={() => api.current.closeDetail?.()}>Close ✕</button>
        <button
          type="button"
          className="sh-lbl sh-dock-btn sh-dock-primary"
          onClick={() => { api.current.closeDetail?.(); setTimeout(() => scrollToId("contact"), 950); }}
        >
          Get in touch →
        </button>
      </div>
    </section>
  );
};

export default Hero;
