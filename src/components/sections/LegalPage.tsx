"use client";

import { useRef } from "react";
import { PageHero } from "@/components/sections/PageHero";
import { usePageSection } from "@/content/usePageSection";
import type { LegalPageContent } from "@/content/legal";
import {
  ARTICLE_PROSE_CLASSES,
  useArticleToc,
  withHeadingIds,
} from "@/utils/article";
import type { HeadingTag } from "@/store/useCMSStore";

function formatLastUpdated(dateStr: string): string {
  if (!dateStr || !dateStr.trim()) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr.trim();
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

interface LegalPageProps {
  storeKey: "privacyPolicyData" | "termsOfUseData";
  defaults: LegalPageContent;
  headingTag?: HeadingTag;
}

export function LegalPage({
  storeKey,
  defaults,
  headingTag = "h1",
}: LegalPageProps) {
  const content = usePageSection(storeKey, "LegalPage", defaults);

  const rawHtml = content.body || "";
  const html = withHeadingIds(rawHtml.replace(/&nbsp;/g, " "));

  const articleRef = useRef<HTMLDivElement>(null);
  const { toc, active, scrollTo } = useArticleToc(articleRef, html);

  const formattedDate = formatLastUpdated(content.lastUpdated || "");
  const heroFacts = formattedDate ? [`Last updated ${formattedDate}`] : [];

  return (
    <>
      <PageHero
        compact
        label={content.label || "Legal"}
        top={content.title || ""}
        highlight={content.highlight || ""}
        description={
          content.description ? <p>{content.description}</p> : undefined
        }
        secondary={{ label: "Read document", href: "#document" }}
        image={
          content.imageUrl
            ? {
                src: content.imageUrl,
                alt: "",
              }
            : undefined
        }
        facts={heroFacts}
        headingTag={headingTag}
      />

      <section
        id="document"
        className="bg-[#F4F1EA] text-[#0B0F29] px-5 md:px-10 py-16 md:py-24 scroll-mt-20"
      >
        <div className="max-w-[1600px] mx-auto grid lg:grid-cols-12 gap-10 lg:gap-16">
          <aside className="hidden lg:block lg:col-span-3">
            {toc.length > 0 && (
              <nav className="sticky top-28" aria-label="In this document">
                <p className="text-[11px] uppercase tracking-[0.25em] text-[#0B0F29]/65">
                  (In this document)
                </p>
                <ol className="mt-6 border-l border-[#0B0F29]/10">
                  {toc.map((t, i) => (
                    <li key={t.id}>
                      <a
                        href={`#${t.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          scrollTo(t.id);
                        }}
                        className={
                          active === t.id
                            ? "-ml-px flex gap-3 border-l-2 border-[#B8932A] pl-4 py-2 text-sm font-medium text-[#0B0F29]"
                            : "-ml-px flex gap-3 border-l-2 border-transparent pl-4 py-2 text-sm text-[#0B0F29]/55 hover:text-[#0B0F29] transition-colors"
                        }
                      >
                        <span className="font-serif italic text-xs text-[#B8932A] pt-0.5">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        {t.label}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}
          </aside>

          <article className="lg:col-span-8 xl:col-span-7 min-w-0">
            {html.trim() ? (
              <div
                ref={articleRef}
                className={ARTICLE_PROSE_CLASSES}
                dangerouslySetInnerHTML={{ __html: html }}
              />
            ) : (
              <div className="py-16 text-center text-[#0B0F29]/60 italic font-medium">
                This page is being updated.
              </div>
            )}
          </article>
        </div>
      </section>
    </>
  );
}
