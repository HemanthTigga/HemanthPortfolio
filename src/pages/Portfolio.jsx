import React, { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { useToast } from "../hooks/use-toast";
import emailjs from "@emailjs/browser";
import TopNav from "../components/TopNav";
import SiteCursor from "../components/SiteCursor";
import Pond from "../components/Pond";
import Intro from "../components/Intro";
import PanelHost from "../components/panels/PanelHost";
import RecruiterCard from "../components/panels/RecruiterCard";
import FishHint from "../components/panels/FishHint";
import Proof from "../components/Proof";
import Choreography from "../components/Choreography";
import StackMap from "../components/StackMap";
import Hero from "../components/Hero";
import Reveal, { CountUp, Words } from "../components/Reveal";
import { scrollToTop } from "../lib/scroll";
import { sfx, warmAudio } from "../lib/sfx";
import { reducedMotion } from "../lib/motion";
import { certifications, education, profile, skillGroups } from "../mock/mock";

const Wrap = ({ children, className = "" }) => (
  <div className={`mx-auto w-full max-w-[1320px] px-6 sm:px-10 lg:px-16 ${className}`}>{children}</div>
);

const SecHead = ({ n, label, note }) => (
  <Reveal>
    <div className="mb-12 flex items-center gap-5 md:mb-20">
      <span className="box-label lbl">
        {n} / {label}
      </span>
      <span data-gsap="rule" className="h-px flex-1" style={{ background: "var(--rule)" }} />
      {note && <span className="lbl hidden text-muted-foreground sm:block">{note}</span>}
    </div>
  </Reveal>
);

const About = () => (
  <section id="about" className="py-16 md:py-44">
    <Wrap>
      <SecHead n="03" label="About" note="Profile" />
      <Words
        as="h2"
        className="display t-h2 max-w-[16ch]"
        text="Backends that banks can *rely on.*"
      />

      <div className="mt-16 grid grid-cols-1 gap-16 md:mt-28 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-7">
          <p data-scrub className="lede font-serif-display t-lead">
            {profile.bio[0]}
          </p>
          <div className="mt-12 grid gap-8 sm:grid-cols-2 md:mt-16">
            {profile.bio.slice(1).map((p, i) => (
              <Reveal key={i} delay={i * 120}>
                <p className="t-body text-muted-foreground">{p}</p>
              </Reveal>
            ))}
          </div>

          {(education.length > 0 || certifications.length > 0) && (
            <Reveal>
              <div className="mt-12 border-t pt-8 md:mt-16" style={{ borderColor: "var(--rule-strong)" }}>
                {education.length > 0 && (
                  <div>
                    <p className="lbl text-muted-foreground">Education</p>
                    {education.map((e) => (
                      <div key={e.school} className="mt-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                        <div>
                          <div className="font-serif-display t-h3">{e.school}</div>
                          <p className="t-body mt-1 text-muted-foreground">{e.degree}</p>
                        </div>
                        <div className="lbl text-muted-foreground">{e.when} · {e.place}</div>
                      </div>
                    ))}
                  </div>
                )}
                {certifications.length > 0 && (
                  <div className={education.length > 0 ? "mt-8" : ""}>
                    <p className="lbl text-muted-foreground">Certifications</p>
                    <ul className="mt-3 space-y-2">
                      {certifications.map((c) => (
                        <li key={c.name} className="flex flex-wrap items-baseline justify-between gap-x-6">
                          <span className="font-serif-display text-[1.2rem]">{c.name}{c.issuer ? <span className="t-small text-muted-foreground"> · {c.issuer}</span> : null}</span>
                          {c.when && <span className="lbl text-muted-foreground">{c.when}</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </Reveal>
          )}
        </div>

        <dl className="lg:col-span-4 lg:col-start-9">
          {profile.stats.map((s, i) => (
            <Reveal key={s.label} delay={i * 90}>
              <div className="flex items-baseline justify-between gap-6 border-t py-6 md:py-7" style={{ borderColor: "var(--rule-strong)" }}>
                <dt className="lbl max-w-[11ch] leading-[1.5] text-muted-foreground">{s.label}</dt>
                <dd className="font-serif-display t-num"><CountUp value={s.value} /></dd>
              </div>
            </Reveal>
          ))}
          <div className="border-t" style={{ borderColor: "var(--rule-strong)" }} />
        </dl>
      </div>
    </Wrap>
  </section>
);

const STACK = ["Java 17", "Spring Boot", "Microservices", "Apache Kafka", "PostgreSQL", "Redis", "Docker", "OAuth2", "Oracle PL/SQL"];

const Marquee = () => {
  const track = useRef(null);
  const row = STACK.map((w, i) => (
    <span key={w} className="flex items-center gap-8 pr-8 md:gap-14 md:pr-14">
      <span className={i % 2 ? "italic text-cobalt" : ""}>{w}</span>
      <span aria-hidden="true" className="text-[0.4em]" style={{ color: "var(--koi)" }}>✦</span>
    </span>
  ));

  // drifts left on its own; scrolling speeds it up, scrolling back up reverses it.
  useEffect(() => {
    const el = track.current;
    if (!el || reducedMotion()) return undefined;
    let x = 0, vel = 0, raf = 0, last = performance.now(), lastY = window.scrollY;
    const loop = (t) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      const y = window.scrollY;
      const v = dt > 0 ? (y - lastY) / dt : 0;
      lastY = y;
      vel += (Math.max(-2500, Math.min(2500, v)) - vel) * Math.min(1, dt * 5);
      x -= (55 + vel * 0.45) * dt;
      const half = el.scrollWidth / 2;
      if (x <= -half) x += half;
      if (x > 0) x -= half;
      el.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
    };
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) {
        last = performance.now();
        lastY = window.scrollY;
        raf = requestAnimationFrame(loop);
      }
    });
    io.observe(el.parentElement);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, []);

  return (
    <div className="marquee overflow-hidden border-y py-7 md:py-10" style={{ borderColor: "var(--rule)" }} aria-hidden="true">
      <div ref={track} className="marquee-track display whitespace-nowrap" style={{ fontSize: "calc(var(--fs-h2) * 0.8)", lineHeight: 1.05 }}>
        {row}
        {row}
      </div>
    </div>
  );
};

const Skills = () => (
  <section id="skills" className="py-16 md:py-44">
    <Wrap>
      <SecHead n="04" label="Skills" note="Index" />
      <Words as="h2" className="display t-h2" text="The tools I *build with.*" />

      <Reveal delay={100}>
        <div className="mt-16 md:mt-24">
          <StackMap />
        </div>
      </Reveal>

      <Reveal>
        <div className="mb-6 mt-24 flex items-center gap-5 md:mt-36">
          <span className="box-label lbl">Full index</span>
          <span className="h-px flex-1" style={{ background: "var(--rule)" }} />
        </div>
      </Reveal>

      <ul className="border-t" style={{ borderColor: "var(--rule-strong)" }}>
        {skillGroups.map((g, i) => (
          <li key={g.title} className="border-b" style={{ borderColor: "var(--rule)" }}>
            <Reveal delay={i * 60}>
              <div className="group grid grid-cols-1 gap-5 py-8 transition-colors duration-500 hover:bg-[hsl(var(--foreground)/0.03)] md:py-11 lg:grid-cols-12 lg:gap-10">
                <div className="flex items-baseline gap-5 lg:col-span-4 lg:pl-4">
                  <span className="lbl text-muted-foreground transition-colors duration-500 group-hover:text-cobalt">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="font-serif-display t-h3">{g.title}</h3>
                </div>
                <ul className="t-body-lg flex flex-wrap gap-x-9 gap-y-3 lg:col-span-8 lg:pr-4">
                  {g.items.map((it) => (
                    <li
                      key={it}
                      className="cursor-default text-foreground/85 transition-colors duration-300 hover:text-cobalt"
                    >
                      {it}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </li>
        ))}
      </ul>
    </Wrap>
  </section>
);

const fieldClass =
  "!h-14 !rounded-none !border-0 !border-b !border-[hsl(var(--foreground)/0.35)] !bg-transparent !px-0 !shadow-none !ring-0 font-serif-display !text-[22px] text-foreground placeholder:text-muted-foreground/60 transition-colors focus-visible:!border-[var(--cobalt)] focus-visible:!ring-0";

const Field = ({ label, children }) => (
  <label className="block">
    <span className="lbl mb-1 block text-muted-foreground">{label}</span>
    {children}
  </label>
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
      sfx.error();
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
              to_name: form.name,
              to_email: form.email,
              from_name: "G. Hemanth Tigga",
              message: form.message,
            },
            process.env.REACT_APP_EMAILJS_PUBLIC_KEY
          );
        } catch (autoErr) {
          // Non-fatal: primary mail was sent; just log
          console.warn("Auto-reply failed:", autoErr);
        }
      }

      setForm({ name: "", email: "", message: "" });
      toast({ title: "Message sent ✓", description: "Thanks, I’ll get back to you within a few days." });
      sfx.success();
    } catch (err) {
      console.error("EmailJS error:", err);
      toast({ title: "Failed to send", description: "Something went wrong. Try emailing me directly." });
      sfx.error();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="pb-20 pt-16 md:pb-32 md:pt-44">
      <Wrap>
        <SecHead n="05" label="Contact" note="Say hello" />
        <Words as="h2" className="display t-display" text="Let’s build something *reliable.*" />

        <div className="mt-16 grid grid-cols-1 gap-16 md:mt-28 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <Reveal>
              <p className="t-body max-w-[26rem] text-muted-foreground">
                I’m open to backend and microservices roles. If you’re building something where reliability matters, I’d love to hear about it.
              </p>
            </Reveal>
            <Reveal delay={120}>
              <a href={`mailto:${profile.email}`} className="link-u t-lead mt-10 inline-block font-serif-display">
                {profile.email}
              </a>
            </Reveal>

            <div className="mt-12 border-t" style={{ borderColor: "var(--rule-strong)" }}>
              {profile.socials.filter((s) => s.label !== "Email").map((s, i) => (
                <Reveal key={s.label} delay={200 + i * 80}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center justify-between border-b py-5 transition-colors duration-300 hover:text-cobalt"
                    style={{ borderColor: "var(--rule)" }}
                  >
                    <span className="lbl text-muted-foreground transition-colors group-hover:text-cobalt">{s.label}</span>
                    <span className="flex items-center gap-2 font-serif-display text-[20px]">
                      {s.handle}
                      <ArrowUpRight size={16} strokeWidth={1.6} className="transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </span>
                  </a>
                </Reveal>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            <Reveal delay={120}>
              <form ref={formRef} onSubmit={handleSubmit} className="space-y-9">
                <Field label="Your name">
                  <Input name="from_name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Jane Doe" className={fieldClass} />
                </Field>
                <Field label="Email">
                  <Input name="reply_to" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="jane@company.com" className={fieldClass} />
                </Field>
                <Field label="Message">
                  <Textarea
                    name="message"
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="A few sentences about the role or what you’re building."
                    rows={4}
                    className={`${fieldClass} !h-auto resize-none !py-3`}
                  />
                </Field>
                <button type="submit" disabled={submitting} className="btn-art !h-14 !px-9" data-magnetic>
                  {submitting ? "Sending…" : "Send message"}
                  <span aria-hidden="true">→</span>
                </button>
              </form>
            </Reveal>
          </div>
        </div>
      </Wrap>
    </section>
  );
};

const Footer = () => (
  <footer className="relative z-10 pb-10 pt-10">
    <Wrap>
      <div className="lbl flex flex-wrap items-center justify-between gap-4 border-t pt-6 text-muted-foreground" style={{ borderColor: "var(--rule-strong)" }}>
        <span>© {new Date().getFullYear()} {profile.name}</span>
        <span className="hidden sm:inline">{profile.location}</span>
        <button type="button" onClick={scrollToTop} className="lbl link-u pb-0.5 transition-colors hover:text-foreground" data-magnetic>
          Back to top ↑
        </button>
      </div>
    </Wrap>
  </footer>
);

/* Soft click on links and buttons outside the hero (the shelf and the demos make their own sounds). */
const SfxGlobal = () => {
  useEffect(() => {
    const warm = setTimeout(warmAudio, 60); // build the audio engine now (silent) so the first click is not slowed down by it
    const on = (e) => {
      const t = e.target.closest?.("a, button");
      if (!t || t.closest(".shelf-hero, [data-nosfx]")) return;
      sfx.click();
    };
    document.addEventListener("click", on);
    return () => { clearTimeout(warm); document.removeEventListener("click", on); };
  }, []);
  return null;
};

const Portfolio = () => (
  <div className="relative min-h-screen text-foreground">
    <div className="grain-fixed" aria-hidden="true" />
    <TopNav />
    <SiteCursor />
    <Pond mode="page" />
    <Intro />
    <PanelHost />
    <RecruiterCard />
    <FishHint />
    <Choreography />
    <SfxGlobal />
    {/* Full-bleed hero: z-35 so its detail sheet always sits above the nav. */}
    <div className="relative z-[35]">
      <Hero />
    </div>
    <main className="relative z-10">
      <Proof />
      <About />
      <Marquee />
      <Skills />
      <Contact />
    </main>
    <Footer />
  </div>
);

export default Portfolio;
