import { Command, Router, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Schema } from "effect"
import { Activity, ActivityLoading } from "../components/Activity.ts"
import { ChatButton } from "../components/ChatButton.ts"
import { Footer } from "../components/Footer.ts"
import { PageColumn, TextLink } from "../components/text.ts"
import { getProject, type Project, projectImageProps, projects } from "../data/projects.ts"
import { DESCRIPTION, socialLinks, timeline } from "../data/site.ts"
import { loadImage, PreloadImage } from "../lib/preload.ts"
import { pageHead } from "../lib/seo.ts"
import { AppRoute } from "../routes.ts"

export const COVER_SIZES = "(min-width: 580px) 540px, calc(100vw - 40px)"

const HomeMessage = UiSchema.TaggedEnum({
  HoveredProject: { projectId: Schema.String },
  ClickedProject: { projectId: Schema.String },
  LoadedCover: { projectId: Schema.String }
})
type H = Html.H<typeof HomeMessage.Type>

const coverSource = (projectId: string) => {
  const image = projectImageProps(getProject(projectId) ?? projects[0]!)
  return { src: image.src, srcSet: image.srcSet, sizes: COVER_SIZES }
}

// Like the original route loader: the project page's cover is loaded before
// navigating, so the card's image morphs into a real image, not an empty box.
const LoadCover = Command.make("LoadCover", { args: { projectId: Schema.String } }, ({ projectId }) =>
  loadImage(coverSource(projectId)).pipe(Effect.as(HomeMessage.LoadedCover({ projectId })))
)

const ProjectCard = (h: H, project: Project) => {
  const image = projectImageProps(project)
  return h.a
    .attr("href", AppRoute.print(AppRoute.Project({ params: { projectId: project.id } })))
    .class("group block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-500")
    // Hovering starts loading the project page's cover, so the image morph
    // lands on a loaded image.
    // A plain click waits for the cover, then navigates. Modified clicks
    // (new tab, new window) return no message, so the browser handles them.
    .on(
      "click",
      (click) =>
        click.button !== 0 || click.meta || click.ctrl || click.shift || click.alt
          ? undefined
          : HomeMessage.ClickedProject({ projectId: project.id }),
      { preventDefault: true }
    )
    .on("mouseenter", HomeMessage.HoveredProject({ projectId: project.id }))
    .on("focus", HomeMessage.HoveredProject({ projectId: project.id }))
    .children(
      // Named elements morph into the project page's header and cover.
      h.div
        .class("aspect-[16/10] overflow-hidden rounded-lg border border-neutral-200 bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900")
        .style({ viewTransitionName: `project-image-${project.id}`, viewTransitionClass: "project-morph project-image" } as never)
        .children(
          image.src !== undefined &&
            h.img.class("h-full w-full object-cover object-left-top transition-opacity group-hover:opacity-85").attrs({
              src: image.src,
              srcset: image.srcSet,
              sizes: "(min-width: 580px) 262px, calc(100vw - 40px)",
              width: image.width === undefined ? undefined : String(image.width),
              height: image.height === undefined ? undefined : String(image.height),
              alt: project.name,
              loading: "lazy",
              decoding: "async"
            })
        ),
      h.p.class("mt-2.5").children(
        h.span
          .class("text-neutral-900 lowercase dark:text-neutral-200")
          .style({ viewTransitionName: `project-title-${project.id}`, viewTransitionClass: "project-morph" } as never)
          .children(project.name)
      ),
      h.p
        .class("text-neutral-500 lowercase")
        .style({ viewTransitionName: `project-desc-${project.id}`, viewTransitionClass: "project-morph" } as never)
        .children(project.tagline.replace(/\.$/, ""))
    )
}

export const HomePage = Html.component({
  name: "HomePage",
  model: Schema.Null,
  message: HomeMessage
}).make({
  init: () => null,
  update: {
    HoveredProject: ($, { projectId }) => {
      const { sizes, src, srcSet } = coverSource(projectId)
      return src === undefined ? $.model : $.run(PreloadImage.make({ src, srcSet, sizes }))
    },
    ClickedProject: ($, { projectId }) => $.run(LoadCover.make({ projectId })),
    LoadedCover: ($, { projectId }) =>
      $.run(Router.push(AppRoute, AppRoute.Project({ params: { projectId } })).pipe(Command.asNoop))
  },
  head: () =>
    pageHead({ title: "Abror Abboskhonov — Software Engineer", description: DESCRIPTION, path: "/", markdown: "/index.md" }),
  view: (h) =>
    PageColumn(h, [
      h.header.children(
        h.h1.class("text-neutral-900 dark:text-neutral-200").children("abror abboskhonov"),
        h.p.class("text-neutral-500").children("software engineer")
      ),
      h.section.class("mt-10").children(
        h.div.class("space-y-4 text-neutral-900 dark:text-neutral-200").children(
          h.p.children(
            "i'm a software engineer based in tashkent, uzbekistan. right now i'm a founding engineer at ",
            TextLink(h, "https://allline.app", "allline"),
            ", where i build agentic customer-support tools."
          ),
          h.p.children(
            "on the side i build small tools i actually use, like ",
            TextLink(h, "/projects/whisply", "whisply"),
            " for voice dictation on linux and ",
            TextLink(h, "/projects/pi-streak", "pi-streak"),
            " for tracking my coding sessions."
          )
        ),
        h.div.class("mt-4 flex flex-wrap gap-x-4 gap-y-1").children(
          socialLinks.map((link) => TextLink(h, link.href, link.label)),
          ChatButton(h, {})
        )
      ),
      h.section.class("mt-14").children(
        h.h2.class("sr-only").children("Experience"),
        h.ol.class("space-y-3").children(
          timeline.map((entry) =>
            h.li.class("flex flex-col sm:flex-row sm:justify-between sm:gap-x-4").children(
              h.span.class("text-neutral-900 dark:text-neutral-200").children(
                entry.before,
                entry.link !== undefined && TextLink(h, entry.link.href, entry.link.label),
                entry.after ?? ""
              ),
              h.span.class("text-neutral-500 tabular-nums").children(entry.period)
            )
          )
        )
      ),
      // Browser-only: the server renders the blurred stand-in.
      Activity(h, { fallback: () => ActivityLoading(h) }),
      h.section.class("mt-14").children(
        h.h2.class("text-neutral-900 dark:text-neutral-200").children("projects"),
        h.div.class("mt-4 grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2").children(projects.map((p) => ProjectCard(h, p)))
      ),
      Footer(h, {})
    ])
})
