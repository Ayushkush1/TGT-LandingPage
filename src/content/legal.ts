/**
 * Zero-downtime static fallbacks for legal pages (/privacy-policy, /terms-of-use).
 * Used when the CMS is unreachable or before the admin publishes content.
 */
export interface LegalPageContent {
  label: string;
  title: string;
  highlight: string;
  description: string;
  lastUpdated: string;
  imageUrl?: string;
  body: string;
}

export const privacyPolicyDefault: LegalPageContent = {
  label: "Legal",
  title: "Privacy",
  highlight: "Policy",
  description: "",
  lastUpdated: "",
  imageUrl: "",
  body: "",
};

export const termsOfUseDefault: LegalPageContent = {
  label: "Legal",
  title: "Terms of",
  highlight: "Use",
  description: "",
  lastUpdated: "",
  imageUrl: "",
  body: "",
};
