import React, { useState, useRef } from "react";
import { ArrowUpRight, MapPin, Sparkles, Download } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { useToast } from "../hooks/use-toast";
import emailjs from "@emailjs/browser";
import Sidebar from "../components/Sidebar";
import Reveal from "../components/Reveal";
import { profile, projects, skillGroups, experience } from "../mock/mock";

const SectionLabel = ({ number, title }) => (
  <Reveal>
    <div className="flex items-center gap-4 mb-12 md:mb-14">
      <span className="font-mono text-[11px] text-muted-foreground">
        {number}
      </span>
      <span className="h-px w-10 bg-foreground/20" />
      <h2 className="font-mono text-[11px] uppercase tracking-[0.28em] text-foreground/80">
        {title}
      </h2>
    </div>
  </Reveal>
);

const Hero = () => (
  <section
    id="hero"
    className="relative flex flex-col justify-center pt-20 pb-12 md:min-h-screen md:pt-24 md:pb-24"
  >
    {/* <Reveal delay={0}>
      <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.28em] text-muted-foreground mb-8 glass-soft rounded-full px-4 py-2 self-start">
        <Sparkles size={12} strokeWidth={1.8} className="text-foreground/70" />
        Portfolio — 2025
      </div>
    </Reveal> */}

    <Reveal delay={120}>
      <h1 className="font-serif-display text-[44px] sm:text-[60px] md:text-[88px] lg:text-[104px] leading-[0.95] tracking-[-0.025em] text-foreground max-w-5xl">
        {profile.name}.
      </h1>
    </Reveal>
    <Reveal delay={220}>
      <h1 className="font-serif-display italic text-[30px] sm:text-[40px] md:text-[58px] lg:text-[74px] leading-[0.95] tracking-[-0.025em] text-muted-foreground max-w-5xl">
        {profile.title}.
      </h1>
    </Reveal>

    <Reveal delay={340}>
      <p className="mt-8 md:mt-10 max-w-xl text-[16px] md:text-[17px] leading-[1.7] text-muted-foreground">
        {profile.tagline}
      </p>
    </Reveal>

    <Reveal delay={440}>
      <div className="mt-10 md:mt-12 flex flex-wrap items-center gap-4 md:gap-5">
        <a
          href="#projects"
          onClick={(e) => {
            e.preventDefault();
            document
              .getElementById("projects")
              ?.scrollIntoView({ behavior: "smooth" });
          }}
          className="inline-flex items-center gap-2 rounded-full bg-foreground text-background px-6 py-3 text-[12px] uppercase tracking-[0.2em] hover:scale-[1.03] hover:shadow-[0_14px_40px_-14px_rgba(0,0,0,0.25)] dark:hover:shadow-[0_14px_40px_-10px_rgba(255,255,255,0.25)] transition-all duration-400"
        >
          View work
          <ArrowUpRight size={15} strokeWidth={2} />
        </a>
        <a
          href="#contact"
          onClick={(e) => {
            e.preventDefault();
            document
              .getElementById("contact")
              ?.scrollIntoView({ behavior: "smooth" });
          }}
          className="inline-flex items-center gap-2 rounded-full glass-soft hover-lift hover-glow px-6 py-3 text-[12px] uppercase tracking-[0.2em] text-foreground/80 hover:text-foreground"
        >
          Get in touch
        </a>
      </div>
    </Reveal>

    <Reveal delay={560}>
      <div className="mt-20 md:mt-24 flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px] text-muted-foreground font-mono uppercase tracking-[0.22em]">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400/70 opacity-75 animate-ping" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
        </span>
        <span className="flex items-center gap-1.5">
          <MapPin size={12} strokeWidth={1.8} />
          {profile.location}
        </span>
        <span className="mx-2 text-foreground/30">/</span>
        <span>Available for select projects</span>
      </div>
    </Reveal>
  </section>
);

const About = () => (
  <section id="about" className="py-24 md:py-32 hairline-top">
    <SectionLabel number="02" title="About" />
    <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
      <div className="md:col-span-7 space-y-6">
        {profile.bio.map((p, i) => (
          <Reveal key={i} delay={i * 100}>
            <p className="text-[15.5px] md:text-[16px] leading-[1.8] text-foreground/75">
              {p}
            </p>
          </Reveal>
        ))}
      </div>
      <div className="md:col-span-5">
        <Reveal delay={120}>
          <div className="glass hover-lift hover-glow rounded-2xl p-7 md:p-8 grid grid-cols-2 gap-6 md:gap-8">
            {profile.stats.map((s) => (
              <div key={s.label}>
                <div className="font-serif-display text-[38px] md:text-[44px] leading-none text-foreground">
                  {s.value}
                </div>
                <div className="mt-2.5 md:mt-3 text-[10.5px] uppercase tracking-[0.22em] text-muted-foreground font-mono">
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </div>
  </section>
);

const Projects = () => (
  <section id="projects" className="py-24 md:py-32 hairline-top">
    <SectionLabel number="03" title="Selected Work" />
    <ul className="space-y-4">
      {projects.map((p, i) => (
        <li key={p.id}>
          <Reveal delay={i * 90}>
            <a
              href={p.link}
              className="group relative block glass hover-lift hover-glow rounded-2xl p-6 md:p-8"
            >
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 items-start">
                <div className="md:col-span-1 font-mono text-[11px] text-muted-foreground md:pt-1">
                  {p.year}
                </div>
                <div className="md:col-span-4">
                  <div className="flex items-center gap-2">
                    <h3 className="font-serif-display text-[24px] md:text-[28px] leading-tight text-foreground">
                      {p.title}
                    </h3>
                    <ArrowUpRight
                      size={18}
                      strokeWidth={1.8}
                      className="text-muted-foreground group-hover:text-foreground group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition-all duration-400"
                    />
                  </div>
                  <div className="mt-1.5 text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-mono">
                    {p.role}
                  </div>
                </div>
                <p className="md:col-span-5 text-[14.5px] md:text-[15px] leading-[1.75] text-foreground/70">
                  {p.summary}
                </p>
                <div className="md:col-span-2 flex flex-wrap gap-1.5 md:justify-end">
                  {p.tags.map((t) => (
                    <span
                      key={t}
                      className="text-[10.5px] font-mono uppercase tracking-[0.14em] rounded-full glass-soft text-foreground/70 px-2.5 py-1"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </a>
          </Reveal>
        </li>
      ))}
    </ul>
  </section>
);

const Experience = () => {
  const sectionRef = React.useRef(null);
  const pathRef    = React.useRef(null);
  const TOTAL      = 2000; // must match stroke-dasharray in CSS

  React.useEffect(() => {
    const onScroll = () => {
      const section = sectionRef.current;
      const path    = pathRef.current;
      if (!section || !path) return;

      const rect = section.getBoundingClientRect();
      // Use viewport center as the "reading" point.
      // progress = 0 when section top is at viewport center,
      //          = 1 when section bottom is at viewport center.
      const viewportCenter = window.innerHeight / 2;
      const progress = Math.min(
        1,
        Math.max(0, (viewportCenter - rect.top) / rect.height)
      );
      path.style.strokeDashoffset = TOTAL * (1 - progress);
      // Also drive the mobile left-edge line via CSS custom property
      section.style.setProperty("--tl-progress", progress);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section ref={sectionRef} id="experience" className="py-24 md:py-32 hairline-top">
      {/* Header row: label + resume button */}
      <Reveal>
        <div className="flex items-center justify-between gap-4 mb-12 md:mb-14">
          <div className="flex items-center gap-4">
            <span className="font-mono text-[11px] text-muted-foreground">04</span>
            <span className="h-px w-10 bg-foreground/20" />
            <h2 className="font-mono text-[11px] uppercase tracking-[0.28em] text-foreground/80">
              Experience
            </h2>
          </div>
          <a
            href="https://drive.google.com/uc?export=download&id=12PgZpiFpUPK__i8MSM49EbzzXpxBVYwz"
            download
            className="inline-flex items-center gap-2 rounded-full glass-soft px-4 py-2 text-[11px] uppercase tracking-[0.18em] font-mono text-muted-foreground hover:text-foreground hover:scale-[1.04] transition-all duration-300"
          >
            <Download size={12} strokeWidth={1.8} />
            Résumé
          </a>
        </div>
      </Reveal>

      <div className="timeline-root">
        {/* Scroll-driven curvy line */}
        <svg
          className="timeline-svg"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="timeline-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%"   stopColor="hsl(var(--foreground))" stopOpacity="0"   />
              <stop offset="12%"  stopColor="hsl(var(--foreground))" stopOpacity="0.45"/>
              <stop offset="50%"  stopColor="hsl(var(--foreground))" stopOpacity="0.6" />
              <stop offset="88%"  stopColor="hsl(var(--foreground))" stopOpacity="0.45"/>
              <stop offset="100%" stopColor="hsl(var(--foreground))" stopOpacity="0"   />
            </linearGradient>
          </defs>
          <path
            ref={pathRef}
            className="timeline-path"
            d="
              M 50 0
              C 72 4,  78 10, 72 18
              C 66 26, 58 28, 50 24
              C 42 20, 28 22, 22 30
              C 16 38, 22 46, 32 50
              C 42 54, 60 52, 68 58
              C 76 64, 76 74, 68 80
              C 60 86, 46 86, 38 80
              C 30 74, 28 64, 36 58
              C 40 55, 46 54, 50 57
              C 53 60, 52 66, 50 100
            "
          />
        </svg>

        {experience.map((item, i) => (
          <Reveal key={i} delay={i * 120}>
            <div className={`timeline-row ${i % 2 === 0 ? "timeline-row--left" : "timeline-row--right"}`}>
              <div className="timeline-card glass hover-lift hover-glow rounded-2xl p-6 md:p-7">
                <span className="inline-block font-mono text-[10.5px] uppercase tracking-[0.2em] text-muted-foreground mb-4">
                  {item.duration}
                </span>
                <h3 className="font-serif-display text-[22px] md:text-[24px] leading-tight text-foreground">
                  {item.role}
                </h3>
                <p className="mt-1 text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-mono">
                  {item.company}
                </p>
                <ul className="mt-5 space-y-2.5">
                  {item.bullets.map((b, j) => (
                    <li key={j} className="flex gap-3 text-[14px] md:text-[14.5px] leading-[1.75] text-foreground/70">
                      <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-foreground/35" />
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
};


const Skills = () => (
  <section id="skills" className="py-24 md:py-32 hairline-top">
    <SectionLabel number="05" title="Skills & Tools" />
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6">
      {skillGroups.map((group, i) => (
        <Reveal key={group.title} delay={i * 100}>
          <div className="glass hover-lift hover-glow rounded-2xl p-7 md:p-8 h-full">
            <div className="flex items-baseline gap-3 mb-6">
              <h3 className="font-serif-display text-[22px] md:text-[24px] text-foreground">
                {group.title}
              </h3>
              <span className="font-mono text-[11px] text-muted-foreground">
                / {String(group.items.length).padStart(2, "0")}
              </span>
            </div>
            <ul className="grid grid-cols-2 gap-y-3">
              {group.items.map((item) => (
                <li
                  key={item}
                  className="text-[13.5px] md:text-[14px] text-foreground/75 flex items-center gap-2.5"
                >
                  <span className="h-1 w-1 rounded-full bg-foreground/40" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      ))}
    </div>
  </section>
);

const Contact = () => {
  const { toast } = useToast();
  const formRef = useRef(null);
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) {
      toast({ title: "Missing details", description: "Please fill in every field before sending." });
      return;
    }
    setSubmitting(true);
    try {
      // 1. Send the primary notification to yourself
      await emailjs.sendForm(
        process.env.REACT_APP_EMAILJS_SERVICE_ID,
        process.env.REACT_APP_EMAILJS_TEMPLATE_ID,
        formRef.current,
        process.env.REACT_APP_EMAILJS_PUBLIC_KEY
      );

      // 2. Send auto-reply confirmation to the visitor
      const autoReplyTemplateId = process.env.REACT_APP_EMAILJS_AUTOREPLY_TEMPLATE_ID;
      if (autoReplyTemplateId && autoReplyTemplateId !== "your_autoreply_template_id") {
        try {
          await emailjs.send(
            process.env.REACT_APP_EMAILJS_SERVICE_ID,
            autoReplyTemplateId,
            {
              to_name:  form.name,
              to_email: form.email,
              from_name: "G. Hemanth Tigga",
              message:  form.message,
            },
            process.env.REACT_APP_EMAILJS_PUBLIC_KEY
          );
        } catch (autoErr) {
          // Non-fatal — primary mail was sent; just log
          console.warn("Auto-reply failed:", autoErr);
        }
      }

      setForm({ name: "", email: "", message: "" });
      toast({ title: "Message sent ✓", description: "Thanks — I'll get back to you within a few days." });
    } catch (err) {
      console.error("EmailJS error:", err);
      toast({ title: "Failed to send", description: "Something went wrong. Try emailing me directly." });
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "rounded-lg bg-foreground/[0.03] border border-foreground/10 focus-visible:ring-0 focus-visible:border-foreground/40 px-4 h-12 text-[15px] text-foreground placeholder:text-muted-foreground/60 transition-colors";

  return (
    <section id="contact" className="py-24 md:py-32 hairline-top">
      <SectionLabel number="06" title="Contact" />
      <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-5">
          <Reveal>
            <h3 className="font-serif-display text-[34px] md:text-[44px] leading-[1.05] tracking-[-0.015em] text-foreground">
              Have a project in mind?
              <span className="block italic text-muted-foreground">
                Let&apos;s talk.
              </span>
            </h3>
          </Reveal>
          <Reveal delay={120}>
            <p className="mt-6 text-[15px] leading-[1.75] text-muted-foreground max-w-sm">
              I take on a small number of projects each quarter. If you&apos;re
              building something thoughtful, I&apos;d love to hear about it.
            </p>
          </Reveal>

          <div className="mt-10 space-y-2">
            {profile.socials.map((s, i) => (
              <Reveal key={s.label} delay={200 + i * 70}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between group glass-soft hover-lift hover-glow rounded-xl px-4 py-3"
                >
                  <span className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-mono">
                    {s.label}
                  </span>
                  <span className="text-[13.5px] text-foreground/80 flex items-center gap-1.5">
                    {s.handle}
                    <ArrowUpRight
                      size={13}
                      strokeWidth={1.8}
                      className="text-muted-foreground group-hover:text-foreground transition-colors"
                    />
                  </span>
                </a>
              </Reveal>
            ))}
          </div>
        </div>

        <div className="md:col-span-7">
          <Reveal delay={160}>
            <form ref={formRef} onSubmit={handleSubmit} className="glass rounded-2xl p-7 md:p-8">
              <div className="space-y-6">
                <div>
                  <label className="block text-[10.5px] uppercase tracking-[0.22em] text-muted-foreground font-mono mb-2.5">
                    Your name
                  </label>
                  <Input
                    name="from_name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Jane Doe"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] uppercase tracking-[0.22em] text-muted-foreground font-mono mb-2.5">
                    Email
                  </label>
                  <Input
                    name="reply_to"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="jane@company.com"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] uppercase tracking-[0.22em] text-muted-foreground font-mono mb-2.5">
                    Project brief
                  </label>
                  <Textarea
                    name="message"
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="A few sentences about what you're building."
                    rows={5}
                    className="rounded-lg bg-foreground/[0.03] border border-foreground/10 focus-visible:ring-0 focus-visible:border-foreground/40 px-4 py-3 resize-none text-[15px] text-foreground placeholder:text-muted-foreground/60 transition-colors"
                  />
                </div>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="rounded-full bg-foreground hover:bg-foreground/90 text-background h-12 px-8 text-[12px] uppercase tracking-[0.2em] font-mono hover:scale-[1.03] transition-all duration-400 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.25)] dark:shadow-[0_10px_30px_-10px_rgba(255,255,255,0.25)]"
                >
                  {submitting ? "Sending\u2026" : "Send message"}
                </Button>
              </div>
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  );
};

const Portfolio = () => {
  return (
    <div className="relative min-h-screen text-foreground">
      <div className="ambient-bg" />
      <div className="grain-overlay" />

      <Sidebar />
      <main className="relative z-10 md:pl-[260px] pt-16 md:pt-0">
        <div className="max-w-5xl px-5 sm:px-8 md:px-16 lg:px-20">
          <Hero />
          <About />
          <Projects />
          <Experience />
          <Skills />
          <Contact />
          <footer className="py-10 hairline-top flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between text-[10.5px] font-mono uppercase tracking-[0.22em] text-muted-foreground">
            <span>
              © {new Date().getFullYear()} {profile.name}
            </span>
            <span>Designed & built in Berlin</span>
          </footer>
        </div>
      </main>
    </div>
  );
};

export default Portfolio;
