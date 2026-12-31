import type { Metadata } from "next";
import { getAllPosts } from "@/lib/content";
import BlogList from "@/components/BlogList";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Writing on electronics, software architecture, backend engineering, psychology, and learning in public.",
  alternates: {
    canonical: `${SITE_URL}/blog`,
  },
  openGraph: {
    title: "Blog | Abdulrahmon Sulaimon",
    description:
      "Writing on electronics, software architecture, backend engineering, psychology, and learning in public.",
    url: `${SITE_URL}/blog`,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Blog | Abdulrahmon Sulaimon",
    description:
      "Writing on electronics, software architecture, backend engineering, psychology, and learning in public.",
  },
};

export default function BlogPage() {
  const posts = getAllPosts();

  return (
    <div className="w-full max-w-[720px] mx-auto px-6 py-14 sm:py-16">
      <header className="mb-8 space-y-3">
        <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-primary">
          Writing
        </p>
        <h1 className="text-[36px] sm:text-[44px] font-semibold leading-[1.1] tracking-[-0.025em] text-text">
          Blog
        </h1>
        <p className="text-muted text-base sm:text-[17px] leading-[1.65] max-w-[58ch]">
          Notes on electronics, software architecture, backend engineering,
          psychology, and learning in public.
        </p>
      </header>

      <BlogList posts={posts} />
    </div>
  );
}
