import type { Metadata } from "next";
import { siteConfig, SITE_URL, SOCIAL_LINKS } from "@/lib/site";
import { projects } from "@/data/projects";
import ContactForm from "@/components/ContactForm";

export const metadata: Metadata = {
  title: {
    absolute: siteConfig.title,
  },
  description: siteConfig.description,
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    title: siteConfig.title,
    description: siteConfig.description,
    url: SITE_URL,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.title,
    description: siteConfig.description,
  },
};

const CORE_STACK = [
  "Python",
  "FastAPI",
  "Django",
  "PostgreSQL",
  "Redis",
  "JavaScript",
  "C++",
  "SQL",
];

export default function Home() {
  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Abdulrahmon Sulaimon",
    url: SITE_URL,
    jobTitle: "Backend Software Engineer",
    sameAs: SOCIAL_LINKS.map((link) => link.url),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
      />
      <div className="max-w-[720px] mx-auto px-6 py-14 sm:py-16 space-y-16">
        {/* 1. Intro */}
        <section className="space-y-6">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full border border-border/80 bg-surface/70 text-xs font-mono text-muted">
            <span
              className="w-1.5 h-1.5 rounded-full bg-primary"
              aria-hidden="true"
            />
            <span>Available for backend roles &amp; collaborations</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-[34px] sm:text-[40px] leading-[1.15] tracking-tight font-semibold text-text">
              Abdulrahmon Sulaimon
            </h1>
            <p className="text-base sm:text-[17px] text-primary font-medium">
              Backend Software Engineer
            </p>
          </div>

          <p className="text-base sm:text-[17px] text-muted leading-[1.7] max-w-[60ch]">
            I build scalable, production-grade backend systems with Python, FastAPI, and Django — focused on reliability, clean API design, and resilient async architectures.
          </p>

          <ul className="flex flex-wrap gap-2" aria-label="Core technologies">
            {CORE_STACK.map((tech) => (
              <li
                key={tech}
                className="font-mono text-[12px] text-muted bg-surface/80 border border-border/80 rounded-md px-2.5 py-1"
              >
                {tech}
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-5 pt-2 text-[15px]">
            <a
              href="#contact"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary text-on-primary font-medium hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
            >
              Get in touch <span aria-hidden="true">&rarr;</span>
            </a>
            <a
              href={siteConfig.links.github}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted hover:text-text transition-colors underline decoration-border underline-offset-[4px] hover:decoration-primary"
            >
              GitHub ↗
            </a>
            <a
              href={siteConfig.links.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted hover:text-text transition-colors underline decoration-border underline-offset-[4px] hover:decoration-primary"
            >
              LinkedIn ↗
            </a>
            <a
              href={siteConfig.links.email}
              className="text-muted hover:text-text transition-colors underline decoration-border underline-offset-[4px] hover:decoration-primary"
            >
              Email
            </a>
          </div>
        </section>

        {/* 2. Work */}
        <section id="work" className="space-y-6">
          <div className="flex items-center justify-between border-b border-border/80 pb-3">
            <h2 className="font-mono text-[12px] uppercase text-muted tracking-wider font-medium">
              Selected Work
            </h2>
            <span className="font-mono text-[12px] text-muted">
              {projects.length} projects
            </span>
          </div>

          <div className="space-y-4">
            {projects.map((project) => (
              <article
                key={project.title}
                className="group border border-border/80 bg-surface/40 hover:border-primary/40 hover:bg-surface/80 rounded-xl p-5 transition-colors space-y-3"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-0.5">
                    <h3 className="text-[17px] leading-[1.4] font-semibold text-text group-hover:text-primary transition-colors">
                      {project.title}
                    </h3>
                    {project.subtitle && (
                      <p className="font-mono text-[12px] text-muted">
                        {project.subtitle}
                      </p>
                    )}
                  </div>
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-[12px] text-muted hover:text-primary border border-border/80 hover:border-primary/50 bg-bg/60 rounded-md px-2.5 py-1 transition-colors shrink-0"
                  >
                    Repo ↗
                  </a>
                </div>

                <p className="text-[15px] text-muted leading-[1.65]">
                  {project.description}
                </p>

                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {project.stack.map((item) => (
                    <span
                      key={item}
                      className="font-mono text-[11px] text-muted bg-bg/70 border border-border/70 rounded px-2 py-0.5"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 3. Contact */}
        <section id="contact" className="space-y-6">
          <div className="border-b border-border/80 pb-3">
            <div className="font-mono text-[12px] uppercase text-muted tracking-wider">
              Contact
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-[22px] tracking-tight font-semibold text-text">
              Get in touch
            </h2>
            <p className="text-base text-muted leading-[1.65]">
              Building something interesting? Let&apos;s connect. I&apos;m open to backend engineering opportunities and collaborations.
            </p>
          </div>

          <div className="border border-border/80 bg-surface/40 rounded-xl p-5 sm:p-7">
            <ContactForm />
          </div>
        </section>
      </div>
    </>
  );
}
