import React, { useEffect, useState } from "react";
import {
  Mail,
  Sun,
  Moon,
  Menu,
  X,
  Download
} from "lucide-react";
import { GithubLogo, LinkedinLogo } from "phosphor-react";
import { navItems, profile } from "../mock/mock";
import { useTheme } from "../contexts/ThemeContext";

const iconFor = (label) => {
  switch (label) {
    case "GitHub":
      return GithubLogo;
    case "LinkedIn":
      return LinkedinLogo;
    case "Twitter":
      return X;
    case "Email":
      return Mail;
    default:
      return Mail;
  }
};

const ThemeToggle = ({ className = "" }) => {
  const { theme, toggle } = useTheme();
  const isDark = theme === "dark";
  return (
    <button
      onClick={toggle}
      aria-label="Toggle theme"
      className={`relative h-9 w-9 grid place-items-center rounded-full glass-soft text-foreground/80 hover:text-foreground hover:scale-[1.05] transition-all duration-300 ${className}`}
    >
        {/* skjdhsbjfhbsrjdvfhdsggfhsdfvhcsdvfhdsnvfhsndvfh */}
      <Sun
        size={15}
        strokeWidth={1.8}
        className={`absolute transition-all duration-500 ${
          isDark
            ? "opacity-0 -rotate-90 scale-50"
            : "opacity-100 rotate-0 scale-100"
        }`}
      />
      <Moon
        size={15}
        strokeWidth={1.8}
        className={`absolute transition-all duration-500 ${
          isDark
            ? "opacity-100 rotate-0 scale-100"
            : "opacity-0 rotate-90 scale-50"
        }`}
      />
    </button>
  );
};

const NavList = ({ active, onNavigate }) => (
  <nav>
    <ul className="space-y-1">
      {navItems.map((item) => {
        const isActive = active === item.id;
        return (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              onClick={(e) => onNavigate(e, item.id)}
              className={`group flex items-center gap-4 py-2.5 text-[12.5px] transition-colors duration-300 ${
                isActive
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span
                className={`font-mono text-[11px] ${
                  isActive ? "text-foreground/80" : "text-foreground/35"
                }`}
              >
                {item.number}
              </span>
              <span
                className={`h-px transition-all duration-500 ${
                  isActive
                    ? "w-8 bg-foreground"
                    : "w-4 bg-foreground/20 group-hover:w-8 group-hover:bg-foreground/70"
                }`}
              />
              <span className="uppercase tracking-[0.2em]">{item.label}</span>
            </a>
          </li>
        );
      })}
    </ul>
  </nav>
);

const SidebarInner = ({ active, onNavigate, showToggle = true }) => (
  <div className="flex flex-col justify-between h-full px-8 py-10">
    <div>
      <div className="flex items-start justify-between gap-4">
        <a
          href="#hero"
          onClick={(e) => onNavigate(e, "hero")}
          className="block"
        >
          <div className="font-serif-display text-[23px] leading-tight text-foreground">
            {profile.name}
          </div>
          <div className="mt-1.5 text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-mono">
            {profile.title}
          </div>
        </a>
        {showToggle && <ThemeToggle />}
      </div>

      <div className="mt-12 h-px w-10 bg-foreground/20" />

      <div className="mt-10">
        <NavList active={active} onNavigate={onNavigate} />
      </div>
    </div>

    <div>
      <div className="text-[10.5px] uppercase tracking-[0.22em] text-muted-foreground font-mono mb-4">
        Elsewhere
      </div>
      <div className="flex items-center gap-3">
        {profile.socials.map((s) => {
          const Icon = iconFor(s.label);
          return (
            <a
              key={s.label}
              href={s.href}
              target="_blank"
              rel="noreferrer"
              aria-label={s.label}
              className="h-9 w-9 grid place-items-center rounded-full glass-soft text-muted-foreground hover:text-foreground hover:scale-[1.05] transition-all duration-300"
            >
              <Icon size={15} strokeWidth={1.6} />
            </a>
          );
        })}
      </div>
      {/* Résumé download */}
      <a
        href="https://drive.google.com/uc?export=download&id=12PgZpiFpUPK__i8MSM49EbzzXpxBVYwz"
        download
        className="mt-4 flex items-center gap-2 w-full rounded-full glass-soft px-4 py-2.5 text-[10.5px] uppercase tracking-[0.18em] font-mono text-muted-foreground hover:text-foreground hover:scale-[1.02] transition-all duration-300"
      >
        <Download size={12} strokeWidth={1.8} />
        Download Résumé
      </a>
      <div className="mt-5 text-[10.5px] text-muted-foreground font-mono">
        © {new Date().getFullYear()} {profile.name}
      </div>
    </div>
  </div>
);

const Sidebar = () => {
  const [active, setActive] = useState("hero");
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const sections = navItems
      .map((n) => document.getElementById(n.id))
      .filter(Boolean);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: "-40% 0px -55% 0px", threshold: 0 }
    );

    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const handleNavigate = (e, id) => {
    e.preventDefault();
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="glass-panel hidden md:block fixed left-0 top-0 h-screen w-[260px] z-30">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-foreground/20 to-transparent" />
        <SidebarInner active={active} onNavigate={handleNavigate} />
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden glass-panel fixed top-0 inset-x-0 z-30 flex items-center justify-between px-5 h-16">
        <a
          href="#hero"
          onClick={(e) => handleNavigate(e, "hero")}
          className="font-serif-display text-[18px] leading-none text-foreground"
        >
          {profile.name}
        </a>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="h-9 w-9 grid place-items-center rounded-full glass-soft text-foreground hover:scale-[1.05] transition-all duration-300"
          >
            <Menu size={16} strokeWidth={1.8} />
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      <div
        className={`md:hidden fixed inset-0 z-40 transition-opacity duration-400 ${
          mobileOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      >
        <div
          className="absolute inset-0 bg-background/60 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
        <aside
          className={`glass-panel absolute left-0 top-0 h-full w-[84%] max-w-[320px] transition-transform duration-500 ease-out ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <button
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
            className="absolute top-5 right-5 h-9 w-9 grid place-items-center rounded-full glass-soft text-foreground hover:scale-[1.05] transition-all duration-300"
          >
            <X size={16} strokeWidth={1.8} />
          </button>
          <SidebarInner
            active={active}
            onNavigate={handleNavigate}
            showToggle={false}
          />
        </aside>
      </div>
    </>
  );
};

export default Sidebar;
