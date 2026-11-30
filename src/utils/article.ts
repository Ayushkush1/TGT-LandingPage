"use client";

import { useEffect, useState, type RefObject } from "react";

export const ARTICLE_PROSE_CLASSES =
  "prose prose-lg max-w-none text-[#0B0F29] [&_h2]:text-3xl [&_h2]:md:text-4xl [&_h2]:font-semibold [&_h2]:tracking-[-0.03em] [&_h2]:text-[#0B0F29] [&_h2]:mt-14 [&_h2]:first-of-type:mt-0 [&_h2]:scroll-mt-28 [&_h3]:text-2xl [&_h3]:font-semibold [&_h3]:tracking-[-0.02em] [&_h3]:text-[#0B0F29] [&_h3]:mt-8 [&_h3]:scroll-mt-28 [&_p]:mt-5 [&_p]:text-lg [&_p]:leading-[1.8] [&_p]:text-[#0B0F29]/75 [&_ul]:my-5 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2 [&_ol]:my-5 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-2 [&_li]:text-lg [&_li]:leading-[1.8] [&_li]:text-[#0B0F29]/75 [&_strong]:font-semibold [&_strong]:text-[#0B0F29] [&_a]:text-[#0B0F29] [&_a]:font-medium [&_a]:underline [&_a]:decoration-[#D4AF37] [&_a]:underline-offset-4 hover:[&_a]:text-[#B8932A] [&_blockquote]:border-l-2 [&_blockquote]:border-[#D4AF37] [&_blockquote]:pl-6 [&_blockquote]:my-8 [&_blockquote]:font-serif [&_blockquote]:italic [&_blockquote]:text-2xl [&_blockquote]:text-[#0B0F29] [&_img]:rounded-[1.25rem] [&_hr]:border-[#0B0F29]/10 marker:text-[#B8932A]";

export interface TocItem {
  id: string;
  label: string;
}

/**
 * Gives every <h2>/<h3> without an id a stable `section-N` id inside the HTML string.
 * Ids added to the DOM after mount are lost whenever React re-applies the HTML,
 * which left the table of contents pointing at nothing.
 */
export function withHeadingIds(html: string): string {
  let i = 0;
  return html.replace(/<h([23])(\s[^>]*)?>/gi, (tag, level, attrs = "") => {
    i += 1;
    return /\sid\s*=/i.test(attrs)
      ? tag
      : `<h${level} id="section-${i}"${attrs}>`;
  });
}

/**
 * Builds the table of contents from the article's headings and tracks which one
 * is being read. Pass HTML through `withHeadingIds` before rendering it.
 */
export function useArticleToc(ref: RefObject<HTMLElement | null>, html: string) {
  const [toc, setToc] = useState<TocItem[]>([]);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const headings = Array.from(el.querySelectorAll<HTMLElement>("h2, h3"));
    headings.forEach((h, i) => {
      if (!h.id) h.id = `section-${i + 1}`;
    });

    const items = headings
      .map((h) => ({ id: h.id, label: h.textContent?.trim() ?? "" }))
      .filter((t) => t.label);

    setToc(items);
    setActive((current) => current ?? items[0]?.id ?? null);
  }, [ref, html]);

  useEffect(() => {
    if (!toc.length) return;

    const onScroll = () => {
      // If user reaches the bottom of the page, activate the last TOC item
      const isBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 80;
      if (isBottom) {
        setActive(toc[toc.length - 1].id);
        return;
      }

      let current: string | null = null;
      for (const t of toc) {
        const el = document.getElementById(t.id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 200) {
            current = t.id;
          }
        }
      }
      setActive(current ?? toc[0].id);
    };

    onScroll();

    window.addEventListener("scroll", onScroll, { passive: true });

    // Also bind to lenis scroll if lenis is running
    const lenis = (window as any).lenis;
    if (lenis && typeof lenis.on === "function") {
      lenis.on("scroll", onScroll);
    }

    return () => {
      window.removeEventListener("scroll", onScroll);
      if (lenis && typeof lenis.off === "function") {
        lenis.off("scroll", onScroll);
      }
    };
  }, [toc]);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;

    setActive(id);
    window.history.pushState(null, "", `#${id}`);

    const lenis = (window as any).lenis;
    if (lenis && typeof lenis.scrollTo === "function") {
      lenis.resize();
      lenis.scrollTo(el, { offset: -110, duration: 1.2, force: true });
    } else {
      const y = el.getBoundingClientRect().top + window.scrollY - 110;
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  };

  return { toc, active, setActive, scrollTo };
}
