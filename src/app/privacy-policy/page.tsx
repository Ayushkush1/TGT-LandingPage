import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SmoothScroll } from "@/components/SmoothScroll";
import { GrowthCTA } from "@/components/sections/GrowthCTA";
import { CMSPageData } from "@/components/CMSDataInitializer";
import { RenderSchema } from "@/components/RenderSchema";
import { getPageSEO, loadPagesState, pageMetadata } from "@/lib/cms";
import { resolveHeadingTag } from "@/lib/cmsData";
import { LegalPage } from "@/components/sections/LegalPage";
import { privacyPolicyDefault } from "@/content/legal";

export const generateMetadata = (): Promise<Metadata> => pageMetadata("privacy-policy");

export default async function PrivacyPolicyPage() {
  const [seo, cms] = await Promise.all([
    getPageSEO("privacy-policy"),
    loadPagesState("privacy-policy"),
  ]);

  return (
    <CMSPageData state={cms}>
      <RenderSchema schema={seo?.schema} id="privacy-policy-schema" />
      <div className="min-h-screen bg-[#0A0A0A] font-sans selection:bg-brand-gold/20">
        <SmoothScroll />
        <Navbar />
        <main id="main-content" tabIndex={-1} className="relative z-10 focus:outline-none">
          <LegalPage
            storeKey="privacyPolicyData"
            defaults={privacyPolicyDefault}
            headingTag={resolveHeadingTag(seo?.headingOptions)}
          />
          <GrowthCTA />
        </main>
        <div className="bg-[#F4F1EA]">
          <Footer />
        </div>
      </div>
    </CMSPageData>
  );
}
