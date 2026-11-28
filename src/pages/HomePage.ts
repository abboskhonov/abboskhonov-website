import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Activity, ActivityLoading } from "../components/Activity.ts"
import { ChatButton } from "../components/ChatButton.ts"
import { Footer } from "../components/Footer.ts"
import { PageColumn, TextLink } from "../components/text.ts"
import { coverSource, getProject, type Project, projectImageProps, projects } from "../data/projects.ts"
import { DESCRIPTION, socialLinks, timeline } from "../data/site.ts"
import { PreloadImage } from "../lib/preload.ts"
import { pageHead } from "../lib/seo.ts"
import { AppRoute } from "../routes.ts"

const HomeMessage = UiSchema.TaggedEnum({ HoveredProject: { projectId: Schema.String } })
type H = Html.H<typeof HomeMessage.Type>

const ProjectCard = (h: H, project: Project) => {
  const image = projectImageProps(project)
  return h.a
    .attr("href", AppRoute.print(AppRoute.Project({ params: { projectId: project.id } })))
    .class("group block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-500")
    // Hovering starts loading the project page's cover early. App also waits
    // for it before showing the page.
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
      const project = getProject(projectId)
      const source = project === undefined ? undefined : coverSource(project)
      return source?.src === undefined ? $.model : $.run(PreloadImage.make({ ...source, src: source.src }))
    }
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
