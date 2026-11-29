export const SITE_URL = "https://abboskhonov.uz"
export const SITE_NAME = "Abror Abboskhonov"
export const DESCRIPTION =
  "Founding Engineer at Allline. Building frontend interfaces, full-stack applications, and the tools people use. Based in Tashkent, Uzbekistan."
export const OG_IMAGE = `${SITE_URL}/og-image.png`

export const socialLinks = [
  { label: "github", href: "https://github.com/abboskhonov" },
  { label: "telegram", href: "https://t.me/abboskhonow" },
  { label: "x", href: "https://x.com/abboskhonovv" },
  { label: "linkedin", href: "https://www.linkedin.com/in/abboskhonov" },
  { label: "email", href: "mailto:abboskhonow@gmail.com" }
] as const

// Each entry is text with an optional link in the middle.
export interface TimelineEntry {
  readonly period: string
  readonly before: string
  readonly link?: { readonly label: string; readonly href: string }
  readonly after?: string
}

export const timeline: ReadonlyArray<TimelineEntry> = [
  { period: "aug 2026 – now", before: "founding engineer at ", link: { label: "allline", href: "https://allline.app" } },
  {
    period: "nov 2025 – jul 2026",
    before: "software engineer at etamin, building ",
    link: { label: "biruniy.uz", href: "https://biruniy.uz" }
  },
  { period: "may 2025 – nov 2025", before: "frontend developer at cognilabs" }
]

export const personSchema = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Abror Abboskhonov",
  jobTitle: "Founding Engineer",
  description: DESCRIPTION,
  url: SITE_URL,
  email: "mailto:abboskhonow@gmail.com",
  address: { "@type": "PostalAddress", addressLocality: "Tashkent", addressCountry: "UZ" },
  sameAs: ["https://github.com/abboskhonov", "https://www.linkedin.com/in/abboskhonov", "https://x.com/abboskhonovv"],
  worksFor: { "@type": "Organization", name: "Allline", url: "https://allline.app" }
} as const
