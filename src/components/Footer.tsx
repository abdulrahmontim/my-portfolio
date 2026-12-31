import Link from "next/link";
import { SOCIAL_LINKS, EMAIL_LINK } from "@/lib/site";

const linkClass =
  "text-muted hover:text-primary transition-colors focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2 rounded-sm";

export default function Footer() {
  return (
    <footer className="w-full border-t border-border/80 mt-auto">
      <div className="max-w-[720px] mx-auto px-6 py-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div className="space-y-1.5">
            <p className="text-text font-medium">Abdulrahmon Sulaimon</p>
            <p className="text-sm text-muted">
              Backend Software Engineer · Python, FastAPI, Django
            </p>
          </div>
          <nav aria-label="Social links">
            <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
              {SOCIAL_LINKS.map((link) => (
                <li key={link.name}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClass}
                  >
                    {link.name}
                  </a>
                </li>
              ))}
              <li>
                <a href={EMAIL_LINK} className={linkClass}>
                  Email
                </a>
              </li>
            </ul>
          </nav>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-6 border-t border-border/60 font-mono text-[12px] text-muted">
          <div className="flex items-center gap-3">
            <span>&copy; 2026 Abdulrahmon Sulaimon</span>
            <span aria-hidden="true" className="text-border">
              /
            </span>
            <Link href="/privacy" className={linkClass}>
              Privacy Policy
            </Link>
            <span aria-hidden="true" className="text-border">
              /
            </span>
            <Link href="/rss.xml" className={linkClass}>
              RSS
            </Link>
          </div>
          <a href="#main-content" className={linkClass}>
            Back to top &uarr;
          </a>
        </div>
      </div>
    </footer>
  );
}
