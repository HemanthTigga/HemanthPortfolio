// Portfolio content. Source: résumé (GHemanth_Tigga_java_dev_14_11_2026.pdf).
// Roles, results and projects live in ./shelf.js (the hero). The phone number is intentionally not published.

export const profile = {
  name: "G. Hemanth Tigga",
  title: "Java Backend Engineer",
  location: "Jaipur, Rajasthan, India",
  email: "hemumani73@gmail.com",
  tagline:
    "Software Development Engineer building scalable banking and fintech microservices with Java 17 and Spring Boot.",

  bio: [
    "Backend Software Engineer with 1.5+ years of enterprise banking and fintech experience, designing, developing and deploying scalable Java microservices and RESTful APIs with Java 17, Spring Boot, JPA and Hibernate.",
    "My work spans microservices architecture, SQL query optimization in PostgreSQL and Oracle PL/SQL, event-driven messaging with Apache Kafka, and automated testing with JUnit 5 and Mockito.",
    "I care about system reliability, persistence and clear cross-functional communication, and I’m hands-on with troubleshooting API performance bottlenecks and managing CI/CD deployment workflows."
  ],

  stats: [
    { label: "Years in banking tech", value: "1.5+" },
    { label: "Test coverage", value: "85%+" },
    { label: "Daily Kafka events", value: "50K+" },
    { label: "OTP cost reduction", value: "60%" }
  ],

  socials: [
    { label: "GitHub", href: "https://github.com/HemanthTigga", handle: "@HemanthTigga" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/g-hemanth-tigga", handle: "g-hemanth-tigga" },
    { label: "Email", href: "mailto:hemumani73@gmail.com", handle: "hemumani73@gmail.com" }
  ]
};

// Education, exactly as on the résumé.
export const education = [
  {
    school: "Chitkara University",
    degree: "Bachelor of Engineering (B.E.) in Computer Science",
    when: "Jul 2021 – Jun 2025",
    place: "Punjab, India"
  }
];

// Certifications: the résumé lists none, so none are shown. If you add some, give each { name, issuer, when }
// and they appear on their own in the About section and the recruiter view (nothing renders while this is empty).
export const certifications = [];

// The résumé download (Google Drive). One copy, used by the nav, the hero, the recruiter card and the recruiter view.
export const RESUME_URL = "https://drive.google.com/uc?export=download&id=12PgZpiFpUPK__i8MSM49EbzzXpxBVYwz";

export const navItems = [
  { id: "hero", label: "Work", number: "01" },
  { id: "proof", label: "Proof", number: "02" },
  { id: "about", label: "About", number: "03" },
  { id: "skills", label: "Skills", number: "04" },
  { id: "contact", label: "Contact", number: "05" }
];

export const skillGroups = [
  {
    title: "Languages & Core Stack",
    items: ["Core Java (11/17)", "OOP", "Design Patterns", "Spring Boot", "JPA", "Hibernate", "RESTful APIs"]
  },
  {
    title: "Databases & Messaging",
    items: ["PostgreSQL", "Oracle", "SQL", "PL/SQL", "Query Optimization", "Apache Kafka", "Redis"]
  },
  {
    title: "Testing & Build",
    items: ["JUnit 5", "Mockito", "Integration Testing", "Maven", "Gradle", "Git", "Postman"]
  },
  {
    title: "DevOps & CI/CD",
    items: ["Docker", "Kubernetes", "GitLab CI/CD"]
  },
  {
    title: "Architecture & Workflow",
    items: ["Microservices Architecture", "API Integration", "Debugging", "OAuth2", "JWT"]
  }
];
