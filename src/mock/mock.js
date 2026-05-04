// Mock data for the portfolio — replace with real data / backend later.

// export const profile = {
//   name: "Alex Morgan",
//   title: "Software Engineer",
//   location: "Berlin, Germany",
//   email: "hello@alexmorgan.dev",
//   tagline:
//     "I build thoughtful, reliable software — from clean APIs to quiet, human interfaces.",
//   bio: [
//     "I'm a software engineer with six years of experience designing and shipping web products at early-stage startups and established teams. I care deeply about clarity — in code, in interfaces, and in the way a product speaks to the people using it.",
//     "My work sits at the intersection of infrastructure and interface. I enjoy the slow craft of refining data models, the careful thinking behind a good API, and the small details that turn a working feature into a pleasant one.",
//     "Outside of work I read philosophy, run long distances, and maintain a few open-source tools that nobody asked for but I find useful."
//   ],
//   stats: [
//     { label: "Years of experience", value: "06" },
//     { label: "Projects shipped", value: "40+" },
//     { label: "Open-source repos", value: "12" },
//     { label: "Coffee per day", value: "03" }
//   ],
//   socials: [
//     { label: "GitHub", href: "https://github.com", handle: "@alexmorgan" },
//     { label: "LinkedIn", href: "https://linkedin.com", handle: "in/alexmorgan" },
//     { label: "Twitter", href: "https://twitter.com", handle: "@alex_m" },
//     { label: "Email", href: "mailto:hello@alexmorgan.dev", handle: "hello@alexmorgan.dev" }
//   ]
// };

export const profile = {
  name: "G. Hemanth Tigga",
  title: "Backend Engineer",
  location: "Jaipur, Rajasthan, India",
  email: "hemumani73@gmail.com",
  tagline:
    "Backend Engineer building scalable, high-performance fintech systems using Java and Spring Boot.",

  bio: [
    "Backend Software Engineer at AU Small Finance Bank, focused on building secure and scalable fintech systems using Java and Spring Boot.",
    "I work on backend services powering customer-facing applications with strong emphasis on performance, reliability, and clean architecture.",
    "I enjoy designing APIs, optimizing databases, and solving real production issues with structured debugging and clean code practices."
  ],

  stats: [
    { label: "Experience", value: "1.5+ yrs" },
    { label: "Bugs Fixed", value: "150+" },
    { label: "Test Coverage", value: "80%" },
    { label: "Cost Reduction", value: "60%" }
  ],

  socials: [
    { label: "GitHub", href: "https://github.com/hemanthTigga", handle: "@hemanthTigga" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/g-hemanth-tigga", handle: "g-hemanth-tigga" },
    { label: "Email", href: "mailto:hemumani73@gmail.com", handle: "hemumani73@gmail.com" }
  ]
};

export const navItems = [
  { id: "hero", label: "Home", number: "01" },
  { id: "about", label: "About", number: "02" },
  { id: "projects", label: "Projects", number: "03" },
  { id: "experience", label: "Experience", number: "04" },
  { id: "skills", label: "Skills", number: "05" },
  { id: "contact", label: "Contact", number: "06" }
];

// export const experience = [
//   {
//     role: "Senior Software Engineer",
//     company: "Northwind Labs",
//     duration: "Jan 2024 \u2014 Present",
//     bullets: [
//       "Lead engineer on a distributed analytics platform serving 120M events/day across four regions.",
//       "Designed the ingestion pipeline; reduced p99 write latency from 240ms to 38ms.",
//       "Mentor a team of four and established the architecture review practice."
//     ]
//   },
//   {
//     role: "Software Engineer",
//     company: "Meridian",
//     duration: "Aug 2021 \u2014 Dec 2023",
//     bullets: [
//       "Rebuilt the billing system on a double-entry ledger, eliminating a class of reconciliation bugs.",
//       "Shipped a keyboard-first command palette used by 70% of daily active users.",
//       "Drove the migration from REST to tRPC across twenty-four internal services."
//     ]
//   },
//   {
//     role: "Full-stack Engineer",
//     company: "Folio Studio",
//     duration: "Jun 2019 \u2014 Jul 2021",
//     bullets: [
//       "Delivered custom web products for publishing clients across the EU.",
//       "Built an in-house CMS still in use today; reduced editor workflow time by roughly 40%.",
//       "Introduced design-review and accessibility audits as formal release gates."
//     ]
//   },
//   {
//     role: "Software Engineering Intern",
//     company: "Kernel & Co.",
//     duration: "Sep 2018 \u2014 May 2019",
//     bullets: [
//       "Contributed to an embedded telemetry SDK written in Rust.",
//       "Owned the public documentation site and its continuous-integration pipeline.",
//       "Graduated with a thesis on distributed tracing in micro-service architectures."
//     ]
//   }
// ];

export const experience = [
  {
    role: "Graduate Engineering Trainee",
    company: "AU Small Finance Bank",
    duration: "June 2025 — Present",
    bullets: [
      "Delivered end-to-end service request journeys using Spring Boot and Next.js",
      "Designed scalable backend services for customer workflows with strong focus on clean architecture",
      "Resolved 150+ production issues improving system stability and UX",
      "Built in-house OTP service reducing cost by ~60%",
      "Enhanced encryption mechanisms improving system security",
      "Improved code quality via static analysis and structured reviews"
    ]
  },
  {
    role: "Engineering Intern",
    company: "AU Small Finance Bank",
    duration: "Jan 2025 — June 2025",
    bullets: [
      "Worked on large-scale website revamp using Java & Spring Boot",
      "Improved legacy systems for maintainability and compatibility",
      "Increased unit test coverage to ~80% using JUnit & Mockito",
      "Integrated AI chatbot with COGNO AI to automate user flows"
    ]
  }
];

// export const projects = [
//   {
//     id: "p1",
//     title: "Ledger",
//     year: "2025",
//     role: "Full-stack engineer",
//     summary:
//       "A minimal double-entry bookkeeping app for freelancers. Built for speed, keyboard-driven, and friendly with tax season.",
//     tags: ["TypeScript", "Next.js", "Postgres", "tRPC"],
//     link: "#"
//   },
//   {
//     id: "p2",
//     title: "Fieldnotes",
//     year: "2024",
//     role: "Creator & maintainer",
//     summary:
//       "An open-source journaling CLI that stores entries as plain markdown and syncs via any git remote. 4k+ stars.",
//     tags: ["Rust", "CLI", "Git", "Markdown"],
//     link: "#"
//   },
//   {
//     id: "p3",
//     title: "Atlas Analytics",
//     year: "2024",
//     role: "Lead engineer",
//     summary:
//       "A self-hosted, privacy-first analytics service used by 200+ independent publishers. Focused on sub-second dashboards.",
//     tags: ["Python", "FastAPI", "ClickHouse", "React"],
//     link: "#"
//   },
//   {
//     id: "p4",
//     title: "Quiet Inbox",
//     year: "2023",
//     role: "Solo project",
//     summary:
//       "An email triage tool that groups newsletters, threads, and receipts into daily digests. Zero tracking, local-first.",
//     tags: ["Electron", "Node.js", "SQLite"],
//     link: "#"
//   },
//   {
//     id: "p5",
//     title: "Paper Trail",
//     year: "2022",
//     role: "Contract work",
//     summary:
//       "A research-paper annotation platform used by three universities. Supports inline citations, teams, and export to LaTeX.",
//     tags: ["Vue", "Django", "Postgres"],
//     link: "#"
//   }
// ];

// export const skillGroups = [
//   {
//     title: "Languages",
//     items: ["TypeScript", "JavaScript", "Python", "Rust", "Go", "SQL"]
//   },
//   {
//     title: "Frameworks",
//     items: ["React", "Next.js", "Node.js", "FastAPI", "Django", "Tailwind CSS"]
//   },
//   {
//     title: "Infrastructure",
//     items: ["Postgres", "MongoDB", "Redis", "Docker", "AWS", "Cloudflare"]
//   },
//   {
//     title: "Practices",
//     items: [
//       "Systems design",
//       "API design",
//       "Test-driven development",
//       "Code review",
//       "Technical writing",
//       "Mentorship"
//     ]
//   }
// ];

export const projects = [
  {
    id: "p1",
    title: "Fintech Backend System",
    year: "2025",
    role: "Backend Engineer",
    summary:
      "Designed scalable backend APIs for customer workflows using Spring Boot with focus on performance and reliability.",
    tags: ["Java", "Spring Boot", "MySQL"],
    link: "#"
  },
  {
    id: "p2",
    title: "OTP Service Optimization",
    year: "2025",
    role: "Backend Developer",
    summary:
      "Built in-house OTP system reducing cost by ~60% while maintaining security and performance.",
    tags: ["Java", "Security", "API"],
    link: "#"
  }
];


export const skillGroups = [
  {
    title: "Languages",
    items: ["Java", "SQL", "JavaScript", "TypeScript", "HTML / CSS"]
  },
  {
    title: "Frameworks & Libraries",
    items: ["Spring Boot", "Spring MVC", "Spring Security", "Hibernate / JPA", "Next.js", "React"]
  },
  {
    title: "Databases & Messaging",
    items: ["MySQL", "PostgreSQL", "Redis", "Kafka"]
  },
  {
    title: "DevOps & Tools",
    items: ["Docker", "Git", "Maven", "Postman", "Gitlab"]
  },
  {
    title: "Testing",
    items: ["JUnit 5", "Mockito", "Integration Testing", "Code Coverage", "SonarQube", "Swagger / OpenAPI"]
  },
  {
    title: "Engineering Practices",
    items: [
      "REST API Design",
      "Microservices",
      "System Design",
      "SOLID Principles",
      "Design Patterns",
      "Concurrency",
      "API Security",
      "Performance Tuning"
    ]
  }
];
