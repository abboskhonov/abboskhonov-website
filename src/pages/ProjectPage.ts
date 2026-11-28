import { Subscription, UiSchema } from "@effect/ui"
import { Html, HtmlHead } from "@effect/ui/html"
import { Schema, Stream } from "effect"
import { Footer } from "../components/Footer.ts"
import { Gallery } from "../components/Gallery.ts"
import { ArrowLeft, Close } from "../components/icons.ts"
import { PageColumn, SectionBlock, TextLink } from "../components/text.ts"
import { COVER_SIZES, getProject, type Project, projectImageProps, smallestCopy } from "../data/projects.ts"
import { SITE_URL } from "../data/site.ts"
import { PreloadImage } from "../lib/preload.ts"
import { pageHead } from "../lib/seo.ts"
import { AppRoute } from "../routes.ts"
import { NotFoundContent } from "./NotFoundPage.ts"

const ProjectMessage = UiSchema.TaggedEnum({
  ClickedCover: {},
  ClickedCloseCover: {},
  PressedEscape: {},
  HoveredCover: {}
})
type H = Html.H<typeof ProjectMessage.Type>

export const ProjectPage = Html.component({
  name: "ProjectPage",
  props: Schema.Struct({ projectId: Schema.String }),
  model: Schema.Struct({ coverOpen: Schema.Boolean }),
  message: ProjectMessage
}).make({
  init: () => ({ coverOpen: false }),
  update: {
    // The cover morphs between the page and the lightbox.
    ClickedCover: ($) => $.evolve({ coverOpen: true }).viewTransition(["lightbox"]),
    ClickedCloseCover: ($) => $.evolve({ coverOpen: false }).viewTransition(["lightbox"]),
    PressedEscape: ($) => ($.model.coverOpen ? $.evolve({ coverOpen: false }).viewTransition(["lightbox"]) : $.model),
    // Fetch the full-size cover before the lightbox needs it.
    HoveredCover: ($) => {
      const image = getProject($.props.projectId)?.image
      return image === undefined ? $.model : $.run(PreloadImage.make({ src: image }))
    }
  },
  subscriptions: ({ model }) =>
    model.coverOpen
      ? [
        Subscription.make(
          "cover-escape",
          Stream.suspend(() => Stream.fromEventListener<KeyboardEvent>(document, "keydown")).pipe(
            Stream.filter((e) => e.key === "Escape"),
            Stream.map(() => ProjectMessage.PressedEscape())
          )
        )
      ]
      : [],
  head: ({ props }) => {
    const project = getProject(props.projectId)
    if (project === undefined) {
      return pageHead({ title: "404 — Page not found", description: "The requested page could not be found.", path: `/projects/${props.projectId}` })
    }
    const path = `/projects/${project.id}`
    return [
      ...pageHead({
        title: `${project.name} — Abror Abboskhonov`,
        description: project.metaDescription,
        path,
        type: "article",
        image: `${SITE_URL}${project.ogImage ?? project.image ?? "/og-image.png"}`,
        markdown: `${path}.md`
      }),
      HtmlHead.jsonLd({
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: project.name,
        description: project.metaDescription,
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Cross-platform",
        author: { "@type": "Person", name: "Abror Abboskhonov", url: SITE_URL }
      })
    ]
  },
  view: (h, model) => {
    const project = getProject(h.props.projectId)
    if (project === undefined) return NotFoundContent(h)
    const links = [
      project.github !== undefined && { label: "github", href: project.github },
      project.npm !== undefined && { label: "npm", href: project.npm },
      project.live !== undefined && { label: "live site", href: project.live }
    ].filter((link) => link !== false)

    return PageColumn(h, [
      h.a
        .attr("href", AppRoute.print(AppRoute.Home()))
        .class("inline-flex items-center gap-1.5 transition-colors hover:text-neutral-900 dark:hover:text-neutral-200")
        .children(ArrowLeft(h), "back"),
      // Same text as the homepage card, so the morph is a pure move.
      h.header.class("mt-10").children(
        h.h1
          .class("w-fit text-neutral-900 lowercase dark:text-neutral-200")
          .style({ viewTransitionName: `project-title-${project.id}`, viewTransitionClass: "project-morph" } as never)
          .children(project.name),
        h.p
          .class("w-fit lowercase")
          .style({ viewTransitionName: `project-desc-${project.id}`, viewTransitionClass: "project-morph" } as never)
          .children(project.tagline.replace(/\.$/, "")),
        links.length > 0 && h.div.class("mt-4 flex flex-wrap gap-x-4 gap-y-1").children(links.map((l) => TextLink(h, l.href, l.label)))
      ),
      project.image !== undefined && Cover(h, project, model.coverOpen),
      model.coverOpen && project.image !== undefined && CoverLightbox(h, project),
      h.p.class("mt-8 text-neutral-900 dark:text-neutral-200").children(project.description),
      SectionBlock(h, "stack", h.p.children(project.stack.join(" · "))),
      SectionBlock(
        h,
        "features",
        h.ul.class("space-y-2").children(
          project.features.map((feature) =>
            h.li.class("flex").children(
              h.span.class("w-6 shrink-0").children("–"),
              h.span.class("text-neutral-900 dark:text-neutral-200").children(feature)
            )
          )
        )
      ),
      project.quickStart !== undefined && project.quickStart.length > 0 && QuickStart(h, project.quickStart),
      project.gallery !== undefined && project.gallery.length > 0 &&
        SectionBlock(h, "gallery", Gallery(h, { key: project.id, props: { images: project.gallery, alt: `${project.name} screenshot` } })),
      Footer(h, {})
    ])
  }
})

const coverAttrs = (project: Project) => {
  const image = projectImageProps(project)
  return {
    src: image.src!,
    srcset: image.srcSet,
    sizes: COVER_SIZES,
    width: image.width === undefined ? undefined : String(image.width),
    height: image.height === undefined ? undefined : String(image.height)
  }
}

const Cover = (h: H, project: Project, open: boolean) => {
  const attrs = coverAttrs(project)
  return h.section.class("mt-8").children(
    h.div
      .style({ viewTransitionName: `project-image-${project.id}`, viewTransitionClass: "project-morph project-image" } as never)
      .children(
        h.button
          .class("w-full cursor-zoom-in")
          .attrs({ type: "button", "aria-label": `Open ${project.name} demo` })
          .on("click", ProjectMessage.ClickedCover())
          .on("mouseenter", ProjectMessage.HoveredCover())
          .on("focus", ProjectMessage.HoveredCover())
          .children(
            // Only one element may hold the shared name at a time.
            open
              ? h.img.class("invisible w-full rounded-lg border").attrs({ ...attrs, alt: "" })
              : h.img
                .class("w-full rounded-lg border border-neutral-200 bg-cover dark:border-neutral-800")
                .attrs({ ...attrs, alt: `${project.name} demo`, fetchpriority: "high" })
                // The copy the homepage card already loaded shows while the
                // cover loads, so the morph never lands on an empty box.
                .style({
                  backgroundImage: `url("${smallestCopy(project)}")`,
                  viewTransitionName: `cover-${project.id}`,
                  viewTransitionClass: "image-morph"
                } as never)
          )
      )
  )
}

const CoverLightbox = (h: H, project: Project) => {
  const [width, height] = project.imageSize ?? [16, 9]
  const pageCover = coverAttrs(project)
  return h.div
    .class("fixed inset-0 z-50 flex items-center justify-center")
    .attrs({ role: "dialog", "aria-modal": "true", "aria-label": `${project.name} demo`, "data-lightbox": "" })
    .children(
      h.div
        .class("absolute inset-0 bg-black/90 backdrop-blur-sm")
        .style({ viewTransitionName: "lightbox-backdrop" })
        .on("click", ProjectMessage.ClickedCloseCover()),
      // Sized up front, so the box is right before the full image arrives.
      h.div
        .class("relative overflow-hidden rounded-lg")
        .style({
          aspectRatio: `${width} / ${height}`,
          width: `min(90vw, 90vh * ${width / height})`,
          viewTransitionName: `cover-${project.id}`,
          viewTransitionClass: "image-morph"
        } as never)
        .children(
          // Same srcset and sizes as the page cover, so the browser reuses
          // exactly the copy the page shows while the full image loads.
          h.img.class("absolute inset-0 h-full w-full object-contain").attrs({ ...pageCover, alt: "" }),
          h.img.class("relative h-full w-full object-contain").attrs({ src: project.image!, alt: `${project.name} demo` })
        ),
      h.button
        .class("absolute top-4 right-4 rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-white/20")
        .attrs({ type: "button", "aria-label": "Close viewer", autofocus: "" })
        .on("click", ProjectMessage.ClickedCloseCover())
        .children(Close(h))
    )
}

const QuickStart = (h: H, steps: ReadonlyArray<string>) => {
  let n = 0
  return SectionBlock(
    h,
    "quick start",
    h.ol.class("space-y-2").children(
      steps.map((step) =>
        step.startsWith("npx")
          ? h.li.class("pl-6").children(
            h.pre
              .class("overflow-x-auto rounded-md bg-neutral-100 px-3 py-2 font-mono text-[13px] text-neutral-900 dark:bg-neutral-900 dark:text-neutral-200")
              .children(h.code.children(step))
          )
          : h.li.class("flex").children(
            h.span.class("w-6 shrink-0 tabular-nums").children(String(++n)),
            h.span.class("text-neutral-900 dark:text-neutral-200").children(step)
          )
      )
    )
  )
}
