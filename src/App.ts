import { Command, Router, Subscription, UiSchema } from "@effect/ui"
import { Html, HtmlHead } from "@effect/ui/html"
import { Effect, Queue, Schema, Stream } from "effect"
import { ThemeProvider } from "./components/ThemeProvider.ts"
import { coverSource, getProject } from "./data/projects.ts"
import { personSchema } from "./data/site.ts"
import { loadImage } from "./lib/preload.ts"
import { HomePage } from "./pages/HomePage.ts"
import { AboutPage, ContactPage, PrivacyPage } from "./pages/InfoPages.ts"
import { NotFoundPage } from "./pages/NotFoundPage.ts"
import { ProjectPage } from "./pages/ProjectPage.ts"
import { AppRoute } from "./routes.ts"

const AppMessage = UiSchema.TaggedEnum({
  ChangedRoute: { route: AppRoute },
  ClickedProjectLink: { projectId: Schema.String },
  LoadedProjectCover: { projectId: Schema.String }
})

// Only navigation into and out of a project page animates: the card's image,
// title and tagline morph into the project header (and back).
const transitionTypes = (from: AppRoute, to: AppRoute): ReadonlyArray<string> | null => {
  if (AppRoute.printPath(from) === AppRoute.printPath(to)) return null
  if (to._tag === "Project") return ["nav-forward"]
  if (from._tag === "Project") return ["nav-back"]
  return null
}

// Like a route loader: a click on any link to a project page (cards, text
// links) loads the page's cover first, at most 800ms, then navigates, so the
// card's image morphs into a real image instead of an empty box.
const LoadProjectCover = Command.make("LoadProjectCover", { args: { projectId: Schema.String } }, ({ projectId }) => {
  const project = getProject(projectId)
  return (project === undefined ? Effect.void : loadImage(coverSource(project))).pipe(
    Effect.as(AppMessage.LoadedProjectCover({ projectId }))
  )
})

// Plain left clicks on same-origin project links, taken over before the
// router sees them. `preventDefault` has to happen while the click is being
// dispatched, so this listener decides synchronously; modified and middle
// clicks (new tab, new window) are left to the browser.
const projectLinkClicks = Stream.callback<string>((queue) =>
  Effect.acquireRelease(
    Effect.sync(() => {
      const listener = (event: MouseEvent) => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        const anchor = (event.target as Element | null)?.closest?.("a[href]")
        if (!(anchor instanceof HTMLAnchorElement) || anchor.target !== "" || anchor.hasAttribute("download")) return
        const url = new URL(anchor.href)
        const projectId = url.origin === location.origin ? /^\/projects\/([^/.]+)$/.exec(url.pathname)?.[1] : undefined
        if (projectId === undefined || getProject(projectId) === undefined) return
        event.preventDefault()
        Queue.offerUnsafe(queue, projectId)
      }
      document.addEventListener("click", listener, true)
      return listener
    }),
    (listener) => Effect.sync(() => document.removeEventListener("click", listener, true))
  )
)

export const App = Html.component({
  name: "App",
  props: Schema.Struct({ route: AppRoute }),
  model: Schema.Struct({ route: AppRoute }),
  message: AppMessage
}).make({
  init: ($) => ({ route: $.props.route }),
  update: {
    ChangedRoute: ($, { route }) => {
      const types = transitionTypes($.model.route, route)
      return types === null ? $.evolve({ route }) : $.evolve({ route }).viewTransition([...types])
    },
    ClickedProjectLink: ($, { projectId }) => $.run(LoadProjectCover.make({ projectId })),
    LoadedProjectCover: ($, { projectId }) =>
      $.run(Router.push(AppRoute, AppRoute.Project({ params: { projectId } })).pipe(Command.asNoop))
  },
  subscriptions: ({ model }) => [
    Router.subscription(AppRoute, model.route, (route) => AppMessage.ChangedRoute({ route })),
    Subscription.make(
      "project-link-clicks",
      Stream.suspend(() => projectLinkClicks).pipe(Stream.map((projectId) => AppMessage.ClickedProjectLink({ projectId })))
    )
  ],
  head: () => [HtmlHead.lang("en"), HtmlHead.jsonLd(personSchema)],
  view: (h, { route }) =>
    ThemeProvider(h, {
      view: () =>
        AppRoute.match(route, {
          Home: (r) => HomePage(h, { key: AppRoute.printPath(r) }),
          About: (r) => AboutPage(h, { key: AppRoute.printPath(r) }),
          Contact: (r) => ContactPage(h, { key: AppRoute.printPath(r) }),
          Privacy: (r) => PrivacyPage(h, { key: AppRoute.printPath(r) }),
          Project: (r) => ProjectPage(h, { key: AppRoute.printPath(r), props: { projectId: r.params.projectId } }),
          NotFound: (r) => NotFoundPage(h, { key: AppRoute.printPath(r) })
        })
    })
})
