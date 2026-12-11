import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Briefcase, Moon, Sun } from "lucide-react";
import { openPanel } from "../lib/panels";
import { navItems, profile, RESUME_URL as RESUME } from "../mock/mock";
import { useTheme } from "../contexts/ThemeContext";
import { scrollToId } from "../lib/scroll";
import SoundToggle from "./SoundToggle";
import MotionToggle from "./MotionToggle";
import { sfx } from "../lib/sfx";


/* Floating glass pill that drops in once the shelf hero has scrolled away (the hero has its own top bar). */
const TopNav = () => {
  const { theme, toggle } = useTheme();
  const [shown, setShown] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("hero");
  const bar = useRef(null);
  const links = useRef({});
  const [ind, setInd] = useState(null); // the sliding highlight behind the active link

  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = window.scrollY;
        setShown(y > window.innerHeight * 0.8);
        const max = document.documentElement.scrollHeight - window.innerHeight;
        bar.current?.style.setProperty("--p", max > 0 ? String(Math.min(1, y / max)) : "0");
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    const els = navItems.map((n) => document.getElementById(n.id)).filter(Boolean);
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const go = (id) => (e) => {
    e.preventDefault();
    setOpen(false);
    scrollToId(id);
  };

  // the highlight slides to the active link (and re-measures on resize or when fonts load)
  useLayoutEffect(() => {
    const measure = () => {
      const el = links.current[active];
      setInd(el ? { x: el.offsetLeft, w: el.offsetWidth } : null);
    };
    measure();
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    return () => window.removeEventListener("resize", measure);
  }, [active, shown]);

  const tab = shown ? 0 : -1;
  return (
    <header
      ref={bar}
      aria-hidden={!shown}
      className="fixed left-1/2 top-3 z-[40] w-[min(1080px,calc(100%-20px))]"
      style={{
        transform: shown ? "translate(-50%, 0)" : "translate(-50%, -150%)",
        opacity: shown ? 1 : 0,
        transition: "transform 0.9s var(--ease-out), opacity 0.6s var(--ease-out)",
      }}
    >
      <div className="nav-glass relative overflow-hidden rounded-full">
        <div className="flex h-[54px] items-center justify-between gap-3 pl-5 pr-2">
          <a href="#hero" onClick={go("hero")} tabIndex={tab} className="flex items-center gap-2.5 whitespace-nowrap font-serif-display text-[19px] leading-none tracking-[-0.01em]">
            <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: "var(--koi)", boxShadow: "0 0 0 4px hsl(var(--foreground) / 0.07), 0 0 14px var(--koi)" }} />
            <span className="hidden lg:inline">{profile.name}</span>
            <span className="lg:hidden">G.H. Tigga</span>
          </a>

          <nav aria-label="Sections" className="relative hidden items-center rounded-full p-1 md:flex" style={{ background: "hsl(var(--foreground) / 0.05)" }}>
            <span
              aria-hidden="true"
              className="absolute top-1 h-8 rounded-full"
              style={{
                left: 0,
                width: ind ? ind.w : 0,
                transform: `translateX(${ind ? ind.x : 0}px)`,
                opacity: ind ? 1 : 0,
                background: "hsl(var(--foreground) / 0.1)",
                boxShadow: "0 0 0 1px hsl(var(--foreground) / 0.08) inset",
                transition: "transform .55s var(--ease-out), width .55s var(--ease-out), opacity .3s",
              }}
            />
            {navItems.map((n) => (
              <a
                key={n.id}
                ref={(el) => { links.current[n.id] = el; }}
                href={`#${n.id}`}
                onClick={go(n.id)}
                tabIndex={tab}
                aria-current={active === n.id ? "true" : undefined}
                className="nav-link lbl"
              >
                {n.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-1">
            <MotionToggle tabIndex={tab} className="nav-icon" />
            <SoundToggle tabIndex={tab} className="nav-icon" />
            <button
              type="button"
              onClick={(e) => { sfx.wave(); toggle(e); }}
              data-nosfx
              tabIndex={tab}
              aria-label="Toggle theme"
              className="nav-icon"
            >
              {theme === "dark" ? <Sun size={14} strokeWidth={1.8} /> : <Moon size={14} strokeWidth={1.8} />}
            </button>
            <button type="button" onClick={() => openPanel("recruiter")} tabIndex={tab} aria-label="Recruiter view" title="Recruiter view" className="nav-icon nav-lg-only">
              <Briefcase size={14} strokeWidth={1.8} />
            </button>
            <a href={RESUME} download tabIndex={tab} className="nav-resume lbl ml-1 hidden sm:inline-flex">
              Résumé <span aria-hidden="true">↓</span>
            </a>
            <button
              type="button"
              className="nav-resume lbl ml-1 inline-flex md:hidden"
              aria-expanded={open}
              tabIndex={tab}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? "Close" : "Menu"}
            </button>
          </div>
        </div>

        {/* Reading progress, as a hairline along the bottom edge of the pill */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-6 right-6 h-px origin-left"
          style={{ background: "linear-gradient(90deg, var(--cobalt), var(--koi))", transform: "scaleX(var(--p, 0))" }}
        />
      </div>

      {/* Mobile menu: a card that drops under the pill */}
      <div
        className="nav-glass mt-2 overflow-hidden rounded-3xl md:hidden"
        style={{ maxHeight: open ? 360 : 0, opacity: open ? 1 : 0, borderWidth: open ? 1 : 0, transition: "max-height 0.6s var(--ease-out), opacity .4s" }}
      >
        <nav aria-label="Sections (mobile)" className="flex flex-col gap-0.5 px-6 pb-5 pt-3">
          {navItems.map((n) => (
            <a key={n.id} href={`#${n.id}`} onClick={go(n.id)} tabIndex={open ? 0 : -1} className="display t-h3 py-1.5">
              {n.label}
            </a>
          ))}
          <button type="button" onClick={() => { setOpen(false); openPanel("recruiter"); }} tabIndex={open ? 0 : -1} className="lbl mt-3 text-left text-muted-foreground">Recruiter view →</button>
          <button type="button" onClick={() => { setOpen(false); openPanel("match"); }} tabIndex={open ? 0 : -1} className="lbl mt-3 text-left text-muted-foreground">Skill match →</button>
          <a href={RESUME} download tabIndex={open ? 0 : -1} className="lbl mt-3 text-muted-foreground">
            Résumé ↓
          </a>
        </nav>
      </div>
    </header>
  );
};

export default TopNav;
