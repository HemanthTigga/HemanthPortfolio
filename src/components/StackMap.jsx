import React, { useEffect, useMemo, useRef, useState } from "react";
import { sfx } from "../lib/sfx";
import { reducedMotion } from "../lib/motion";

/* ───────────────────────────────────────────────────────────────
   An interactive map of the stack. Every node is a technology that is on the résumé, and each one
   says where. The connections are illustrative (how these pieces typically fit together), not a
   literal architecture diagram, and the section says so.
   Tap or click a node (hover on desktop) to inspect it; the lines it touches light up.
   ─────────────────────────────────────────────────────────────── */

const NODES = {
  auth:   { group: "Security",     name: "Auth service",           sub: "OAuth2 · JWT · RBAC",     proof: "Key project: a centralized OAuth2 and JWT authentication microservice enforcing role-based access control and secure token revocation across enterprise banking APIs." },
  svc:    { group: "Services",     name: "Spring Boot services",   sub: "Java 17 · JPA · Hibernate", proof: "Core banking backend modules in Java 17 and Spring Boot with JPA and Hibernate, including Current Account DIY (CADIY) and AU0101 Business." },
  tests:  { group: "Quality",      name: "Test suite",             sub: "JUnit 5 · Mockito",       proof: "85%+ test coverage across the core microservices with unit and integration tests (80% during the internship)." },
  redis:  { group: "Cache · OTP",  name: "Redis",                  sub: "OTP engine",              proof: "The in-house OTP engine runs on Spring Boot and Redis, cutting cost per OTP from Rs 0.80–0.90 to Rs 0.35 (about 60% saved)." },
  pg:     { group: "Data",         name: "PostgreSQL",             sub: "Schemas · query tuning",  proof: "Designed PostgreSQL schemas and optimized complex SQL queries for persistence and transaction performance." },
  ora:    { group: "Data",         name: "Oracle",                 sub: "PL/SQL",                  proof: "Tuned PL/SQL routines, and wrote SQL scripts, complex joins and procedures to troubleshoot persistence issues and streamline reconciliation." },
  kafka:  { group: "Messaging",    name: "Apache Kafka",           sub: "50K+ events a day",       proof: "Decoupled the backend notification pipelines with an event-driven architecture, reliably processing 50K+ asynchronous events a day." },
  notif:  { group: "Pipeline",     name: "Notifications",          sub: "async consumers",         proof: "The notification pipelines that Kafka decouples from the core services." },
  gitlab: { group: "CI/CD",        name: "GitLab CI/CD",           sub: "pipelines",               proof: "Established CI/CD pipelines (GitLab CI/CD support), cutting deployment setup cycles by 35% across dev, staging and production." },
  docker: { group: "Containers",   name: "Docker",                 sub: "core microservices",      proof: "Dockerized the core microservices." },
  k8s:    { group: "Orchestration", name: "Kubernetes",            sub: "listed skill",            proof: "Listed under DevOps & CI/CD on my résumé." },
};

/* node boxes (cx, cy, w, h) and edge geometry per layout */
const DESKTOP = {
  vb: [1200, 600],
  box: {
    auth: [130, 210, 200, 70], svc: [470, 300, 250, 104], tests: [470, 90, 210, 64],
    redis: [830, 100, 210, 66], pg: [830, 210, 210, 66], ora: [830, 320, 210, 66], kafka: [830, 430, 210, 66], notif: [1090, 430, 190, 66],
    gitlab: [120, 520, 190, 66], docker: [350, 520, 190, 66], k8s: [580, 520, 190, 66],
  },
  size: { name: 22, svcName: 26, sub: 12.5 },
  edge: (b) => {
    const h = (a, c) => { const [ax, ay, aw] = b[a]; const [cx, cy, cw] = b[c]; const x1 = ax + aw / 2, x2 = cx - cw / 2, m = (x1 + x2) / 2; return `M${x1} ${ay} C${m} ${ay}, ${m} ${cy}, ${x2} ${cy}`; };
    const v = (a, c, up) => { const [ax, ay, , ah] = b[a]; const [cx, cy, , ch] = b[c]; const y1 = up ? ay - ah / 2 : ay + ah / 2, y2 = up ? cy + ch / 2 : cy - ch / 2, m = (y1 + y2) / 2; return `M${ax} ${y1} C${ax} ${m}, ${cx} ${m}, ${cx} ${y2}`; };
    return [
      { from: "auth", to: "svc", d: h("auth", "svc") },
      { from: "tests", to: "svc", d: v("tests", "svc") },
      { from: "svc", to: "redis", d: h("svc", "redis") },
      { from: "svc", to: "pg", d: h("svc", "pg") },
      { from: "svc", to: "ora", d: h("svc", "ora") },
      { from: "svc", to: "kafka", d: h("svc", "kafka"), hot: true },
      { from: "kafka", to: "notif", d: h("kafka", "notif"), hot: true },
      { from: "gitlab", to: "docker", d: h("gitlab", "docker") },
      { from: "docker", to: "k8s", d: h("docker", "k8s") },
      { from: "k8s", to: "svc", d: v("k8s", "svc", true) },
    ];
  },
};

const PHONE = {
  vb: [400, 790],
  box: {
    tests: [92, 60, 172, 66], auth: [308, 60, 172, 66], svc: [200, 190, 236, 88],
    redis: [92, 310, 172, 66], pg: [308, 310, 172, 66], ora: [92, 410, 172, 66], kafka: [308, 410, 172, 66], notif: [308, 515, 172, 66],
    gitlab: [92, 620, 172, 66], docker: [308, 620, 172, 66], k8s: [200, 730, 172, 66],
  },
  size: { name: 18, svcName: 19, sub: 11.5 },
  edge: () => [
    { from: "tests", to: "svc", d: "M92 93 C92 125, 200 115, 200 146" },
    { from: "auth", to: "svc", d: "M308 93 C308 125, 200 115, 200 146" },
    { from: "svc", to: "redis", d: "M200 234 V310 H178" },
    { from: "svc", to: "pg", d: "M200 234 V310 H222" },
    { from: "svc", to: "ora", d: "M200 234 V410 H178" },
    { from: "svc", to: "kafka", d: "M200 234 V410 H222", hot: true },
    { from: "kafka", to: "notif", d: "M308 443 V482", hot: true },
    { from: "gitlab", to: "docker", d: "M178 620 H222" },
    { from: "docker", to: "k8s", d: "M308 653 C308 700, 286 730, 286 730" },
    { from: "k8s", to: "svc", d: "M114 730 H8 V190 H82" },
  ],
};

const useIsPhone = () => {
  const [phone, setPhone] = useState(() => (typeof window !== "undefined" ? window.matchMedia("(max-width: 767px)").matches : false));
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const on = () => setPhone(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return phone;
};

const StackMap = () => {
  const phone = useIsPhone();
  const L = phone ? PHONE : DESKTOP;
  const edges = useMemo(() => L.edge(L.box), [L]);
  const [sel, setSelRaw] = useState("svc");
  const setSel = (id) => {
    if (id === sel) return;
    sfx.blip(Object.keys(NODES).indexOf(id) * 2);
    setSelRaw(id);
  };
  const svgRef = useRef(null);
  const reduce = typeof window !== "undefined" && reducedMotion();

  // packets keep flowing only while the map is on screen
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || reduce) return undefined;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? svg.unpauseAnimations?.() : svg.pauseAnimations?.()));
    io.observe(svg);
    return () => io.disconnect();
  }, [reduce, phone]);

  const touches = (id) => id === sel || edges.some((e) => (e.from === sel && e.to === id) || (e.to === sel && e.from === id));
  const info = NODES[sel];

  return (
    <div>
      <div className="relative overflow-hidden border max-sm:-mx-6 max-sm:border-x-0" style={{ borderColor: "var(--rule-strong)", background: "hsl(var(--foreground) / 0.03)" }}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${L.vb[0]} ${L.vb[1]}`}
          className="block h-auto w-full"
          role="group"
          aria-label="Interactive map of the technologies I work with"
        >
          {/* connections */}
          <g fill="none" data-edges>
            {edges.map((e, i) => {
              const on = e.from === sel || e.to === sel;
              return (
                <path
                  key={i}
                  d={e.d}
                  strokeWidth={on ? 2 : 1}
                  strokeDasharray={e.from === "k8s" ? "5 5" : undefined}
                  style={{ stroke: on ? "var(--cobalt)" : "hsl(var(--foreground) / 0.28)", transition: "stroke 0.4s var(--ease), stroke-width 0.4s" }}
                />
              );
            })}
          </g>

          {/* packets */}
          {!reduce && (
            <g style={{ fill: "var(--cobalt)" }}>
              {edges.map((e, i) =>
                Array.from({ length: e.hot ? 3 : 1 }, (_, k) => (
                  <circle key={`${i}-${k}`} r={e.hot ? 3.6 : 3} opacity={e.from === sel || e.to === sel ? 1 : 0.55}>
                    <animateMotion dur={`${e.hot ? 2.1 : 3.2 + (i % 3) * 0.5}s`} begin={`-${k * 0.7 + i * 0.37}s`} repeatCount="indefinite" path={e.d} />
                  </circle>
                )),
              )}
            </g>
          )}

          {/* nodes */}
          {Object.entries(L.box).map(([id, [cx, cy, w, h]]) => {
            const n = NODES[id];
            const big = id === "svc";
            const active = id === sel;
            const lit = touches(id);
            const x = cx - w / 2;
            const y = cy - h / 2;
            return (
              <g
                key={id}
                tabIndex={0}
                role="button"
                aria-pressed={active}
                aria-label={`${n.name}: ${n.sub}`}
                onPointerEnter={(e) => e.pointerType === "mouse" && setSel(id)}
                onClick={() => setSel(id)}
                onFocus={() => setSel(id)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setSel(id))}
                style={{ cursor: "pointer", opacity: lit ? 1 : 0.46, transition: "opacity 0.4s var(--ease)" }}
              >
                <rect x={x} y={y} width={w} height={h} style={{ fill: active ? "var(--cobalt)" : "hsl(var(--background))", stroke: active ? "var(--cobalt)" : "hsl(var(--foreground) / 0.85)", transition: "fill 0.4s var(--ease)" }} strokeWidth="1" />
                <text x={x + 14} y={y + (big ? 26 : 22)} style={{ fill: active ? "hsl(var(--background))" : "hsl(var(--muted-foreground))", fontFamily: "var(--f-mono)", transition: "fill 0.4s" }} fontSize={phone ? 9.5 : 10} letterSpacing={phone ? "1.2" : "1.6"}>
                  {n.group.toUpperCase()}
                </text>
                <text x={x + 14} y={y + (big ? (phone ? 52 : 58) : h / 2 + 9)} style={{ fill: active ? "hsl(var(--background))" : "hsl(var(--foreground))", fontFamily: "var(--f-serif)", transition: "fill 0.4s" }} fontSize={big ? L.size.svcName : L.size.name} letterSpacing="-0.3">
                  {n.name}
                </text>
                <text x={x + 14} y={y + h - (big ? (phone ? 9 : 14) : 11)} style={{ fill: active ? "hsl(var(--background))" : "hsl(var(--muted-foreground))", fontFamily: "var(--f-sans)", transition: "fill 0.4s" }} fontSize={L.size.sub}>
                  {n.sub}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* inspector: works on tap, hover and keyboard */}
      <div className="mt-6 grid gap-6 border-b pb-8 md:grid-cols-12 md:gap-10" style={{ borderColor: "var(--rule)" }} aria-live="polite">
        <div className="md:col-span-4">
          <span className="box-label lbl">{info.group}</span>
          <h3 className="font-serif-display t-h3 mt-5">{info.name}</h3>
          <p className="lbl mt-3 text-cobalt">{info.sub}</p>
        </div>
        <div className="md:col-span-8">
          <p className="lbl text-muted-foreground">On my résumé</p>
          <p className="t-body-lg mt-3 max-w-[40rem]">{info.proof}</p>
        </div>
      </div>
      <p className="lbl mt-5 leading-[1.7] text-muted-foreground">
        Illustrative map: the technologies are all from my résumé; the connections show how they typically fit together, not a literal architecture. {phone ? "Tap" : "Hover or tap"} a node.
      </p>
    </div>
  );
};

export default StackMap;
