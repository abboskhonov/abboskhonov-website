import { Head } from "@effect/ui"
import { HtmlHead } from "@effect/ui/html"
import { OG_IMAGE, SITE_URL } from "../data/site.ts"

// Per-page head entries. Static tags (icons, author, robots...) live in
// index.html; everything that varies by page comes from here and is
// prerendered into each page's HTML for crawlers and link previews.
export const pageHead = (options: {
  readonly title: string
  readonly description: string
  readonly path: string
  readonly image?: string
  readonly type?: "website" | "article"
  readonly markdown?: string
}) => {
  const url = `${SITE_URL}${options.path === "/" ? "" : options.path}`
  const image = options.image ?? OG_IMAGE
  return [
    Head.title(options.title),
    HtmlHead.meta({ name: "description", content: options.description }),
    HtmlHead.meta({ property: "og:type", content: options.type ?? "website" }),
    HtmlHead.meta({ property: "og:title", content: options.title }),
    HtmlHead.meta({ property: "og:description", content: options.description }),
    HtmlHead.meta({ property: "og:image", content: image }),
    HtmlHead.meta({ property: "og:url", content: url }),
    HtmlHead.meta({ name: "twitter:title", content: options.title }),
    HtmlHead.meta({ name: "twitter:description", content: options.description }),
    HtmlHead.meta({ name: "twitter:image", content: image }),
    HtmlHead.link({ rel: "canonical", href: url }),
    ...(options.markdown === undefined
      ? []
      : [HtmlHead.link({ rel: "alternate", type: "text/markdown", href: `${SITE_URL}${options.markdown}` })])
  ]
}
