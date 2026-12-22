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

const FOCUS_AREAS = [
  {
    title: "API design",
    body: "REST APIs in FastAPI and Django with clear contracts, JWT and OAuth flows, and role-based access control.",
  },
  {
    title: "Async & resilience",
    body: "Background job scheduling, task queues, and retries with exponential backoff and jitter that survive flaky dependencies.",
  },
  {
    title: "Data & persistence",
    body: "Relational schema design in PostgreSQL, caching with Redis, and durable task state for fault tolerance.",
  },
];

function SectionHeader({
  index,
  title,
  meta,
  id,
}: {
  index: string;
  title: string;
  meta?: string;
  id?: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-border/80 pb-3">
      <h2
        id={id}
        className="flex items-baseline gap-3 font-mono text-[12px] uppercase tracking-[0.14em] font-medium text-muted"
      >
        <span className="text-primary">{index}</span>
        <span>{title}</span>
      </h2>
      {meta && (
        <span className="font-mono text-[12px] text-muted">{meta}</span>
      )}
    </div>
  );
}

const secondaryButton =
  "inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-border bg-surface/60 text-text hover:border-primary/50 hover:text-primary transition-colors focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2";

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

      {/* 1. Intro */}
      <section aria-labelledby="intro-heading" className="relative isolate overflow-hidden">
        <div className="bg-grid absolute inset-0 -z-10" aria-hidden="true" />
        <div className="max-w-[720px] mx-auto px-6 pt-16 pb-14 sm:pt-24 sm:pb-20 space-y-7 rise-in">
          <div className="inline-flex items-center gap-2.5 px-3 py-1 rounded-full border border-border/80 bg-surface/80 backdrop-blur text-xs font-mono text-muted">
            <span
              className="status-dot w-1.5 h-1.5 rounded-full bg-primary"
              aria-hidden="true"
            />
            <span>Available for backend roles &amp; collaborations</span>
          </div>

          <div className="space-y-3">
            <h1
              id="intro-heading"
              className="text-[40px] sm:text-[56px] leading-[1.05] tracking-[-0.03em] font-semibold text-text"
            >
              Abdulrahmon Sulaimon
            </h1>
            <p className="font-mono text-[13px] sm:text-sm text-primary">
              <span className="text-muted" aria-hidden="true">
                ${" "}
              </span>
              Backend Software Engineer
            </p>
          </div>

          <p className="text-[17px] sm:text-lg text-muted leading-[1.7] max-w-[58ch]">
            I build scalable, production-grade backend systems with{" "}
            <span className="text-text">Python, FastAPI, and Django</span> —
            focused on reliability, clean API design, and resilient async
            architectures.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1 text-[15px]">
            <a
              href="#contact"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary font-medium shadow-[0_8px_24px_-10px_var(--primary)] hover:brightness-110 active:translate-y-px transition focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
            >
              Get in touch <span aria-hidden="true">&rarr;</span>
            </a>
            <a
              href={siteConfig.links.github}
              target="_blank"
              rel="noopener noreferrer"
              className={secondaryButton}
            >
              GitHub <span aria-hidden="true">↗</span>
            </a>
            <a
              href={siteConfig.links.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className={secondaryButton}
            >
              LinkedIn <span aria-hidden="true">↗</span>
            </a>
            <a
              href={siteConfig.links.email}
              className="px-2 py-2 text-muted hover:text-text transition-colors underline decoration-border underline-offset-[4px] hover:decoration-primary"
            >
              Email
            </a>
          </div>

          <div className="pt-4 space-y-2.5">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
              Core stack
            </p>
            <ul className="flex flex-wrap gap-2" aria-label="Core technologies">
              {CORE_STACK.map((tech) => (
                <li
                  key={tech}
                  className="font-mono text-[12px] text-text/85 bg-surface/80 border border-border/80 rounded-md px-2.5 py-1"
                >
                  {tech}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <div className="max-w-[720px] mx-auto px-6 pb-20 space-y-20">
        {/* 2. Focus */}
        <section aria-labelledby="focus-heading" className="space-y-6">
          <SectionHeader id="focus-heading" index="01" title="What I work on" />
          <ul className="grid gap-3 sm:grid-cols-3">
            {FOCUS_AREAS.map((area) => (
              <li
                key={area.title}
                className="rounded-xl border border-border/80 bg-surface/40 p-4 space-y-1.5"
              >
                <h3 className="text-[15px] font-semibold text-text">
                  {area.title}
                </h3>
                <p className="text-[14px] leading-[1.6] text-muted">
                  {area.body}
                </p>
              </li>
            ))}
          </ul>
        </section>

        {/* 3. Work */}
        <section id="work" aria-labelledby="work-heading" className="space-y-6">
          <SectionHeader
            id="work-heading"
            index="02"
            title="Selected work"
            meta={`${projects.length} projects`}
          />

          <ol className="space-y-4">
            {projects.map((project, i) => (
              <li key={project.title}>
                <article className="group relative border border-border/80 bg-surface/40 hover:border-primary/40 hover:bg-surface/80 rounded-xl p-5 sm:p-6 transition-colors space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-baseline gap-3 min-w-0">
                      <span
                        className="font-mono text-[12px] text-muted tabular-nums"
                        aria-hidden="true"
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <div className="space-y-0.5 min-w-0">
                        <h3 className="text-[18px] leading-[1.35] font-semibold text-text group-hover:text-primary transition-colors">
                          {project.title}
                        </h3>
                        {project.subtitle && (
                          <p className="font-mono text-[12px] text-muted">
                            {project.subtitle}
                          </p>
                        )}
                      </div>
                    </div>
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${project.title} repository on GitHub`}
                      className="font-mono text-[12px] text-muted hover:text-primary border border-border/80 hover:border-primary/50 bg-bg/60 rounded-md px-2.5 py-1 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2 after:absolute after:inset-0 after:rounded-xl after:content-['']"
                    >
                      Repo ↗
                    </a>
                  </div>

                  <p className="text-[15px] text-muted leading-[1.65] sm:pl-8">
                    {project.description}
                  </p>

                  {project.bullets.length > 0 && (
                    <ul className="space-y-1.5 sm:pl-8">
                      {project.bullets.map((bullet) => (
                        <li
                          key={bullet}
                          className="relative pl-4 text-[14px] leading-[1.6] text-text/80 before:absolute before:left-0 before:top-[0.6em] before:h-1 before:w-1 before:rounded-full before:bg-primary before:content-['']"
                        >
                          {bullet}
                        </li>
                      ))}
                    </ul>
                  )}

                  <ul
                    className="flex flex-wrap gap-1.5 pt-0.5 sm:pl-8"
                    aria-label={`${project.title} stack`}
                  >
                    {project.stack.map((item) => (
                      <li
                        key={item}
                        className="font-mono text-[11px] text-muted bg-bg/70 border border-border/70 rounded px-2 py-0.5"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </article>
              </li>
            ))}
          </ol>
        </section>

        {/* 4. Contact */}
        <section id="contact" aria-labelledby="contact-heading" className="space-y-6">
          <SectionHeader index="03" title="Contact" />

          <div className="space-y-2">
            <h3
              id="contact-heading"
              className="text-[26px] sm:text-[30px] leading-[1.2] tracking-[-0.02em] font-semibold text-text"
            >
              Let&apos;s build something reliable.
            </h3>
            <p className="text-base text-muted leading-[1.65] max-w-[58ch]">
              Building something interesting? I&apos;m open to backend
              engineering opportunities and collaborations — send a note and
              I&apos;ll get back to you.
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
