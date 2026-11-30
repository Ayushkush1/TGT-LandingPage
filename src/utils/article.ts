"use client";

import { useEffect, useState, type RefObject } from "react";

export const ARTICLE_PROSE_CLASSES =
  "prose prose-lg max-w-none prose-headings:font-semibold prose-headings:tracking-[-0.03em] prose-headings:text-[#0B0F29] prose-headings:scroll-mt-28 prose-h2:text-3xl md:prose-h2:text-4xl prose-h2:mt-16 prose-h3:text-2xl prose-p:text-[#0B0F29]/75 prose-p:leading-[1.8] prose-li:text-[#0B0F29]/75 prose-strong:text-[#0B0F29] prose-a:text-[#0B0F29] prose-a:decoration-[#D4AF37] prose-a:underline-offset-4 hover:prose-a:text-[#B8932A] prose-blockquote:border-l-[#D4AF37] prose-blockquote:font-serif prose-blockquote:italic prose-blockquote:font-normal prose-blockquote:text-2xl prose-blockquote:text-[#0B0F29] prose-img:rounded-[1.25rem] prose-hr:border-[#0B0F29]/10 marker:text-[#B8932A]";

export interface TocItem {
  id: string;
  label: string;
}

/**
 * Adds ids to the article's headings after mount (so server and client HTML match)
 * and tracks which one is being read.
 */
export function useArticleToc(ref: RefObject<HTMLElement | null>, html: string) {
  const [toc, setToc] = useState<TocItem[]>([]);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const headings = Array.from(
      ref.current?.querySelectorAll<HTMLElement>("h2, h3") ?? [],
    );
    headings.forEach((h, i) => {
      if (!h.id) h.id = `section-${i + 1}`;
    });
    setToc(
      headings
        .map((h) => ({ id: h.id, label: h.textContent?.trim() ?? "" }))
        .filter((t) => t.label),
    );
  }, [ref, html]);

  useEffect(() => {
    if (!toc.length) return;
    const onScroll = () => {
      let current: string | null = null;
      for (const t of toc) {
        const el = document.getElementById(t.id);
        if (el && el.getBoundingClientRect().top < 160) current = t.id;
      }
      setActive(current ?? toc[0].id);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [toc]);

  return { toc, active };
}
