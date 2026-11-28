import { Router, UiSchema } from "@effect/ui"
import { Html, HtmlHead } from "@effect/ui/html"
import { Schema } from "effect"
import { ThemeProvider } from "./components/ThemeProvider.ts"
import { personSchema } from "./data/site.ts"
import { HomePage } from "./pages/HomePage.ts"
import { AboutPage, ContactPage, PrivacyPage } from "./pages/InfoPages.ts"
import { NotFoundPage } from "./pages/NotFoundPage.ts"
import { ProjectPage } from "./pages/ProjectPage.ts"
import { AppRoute } from "./routes.ts"

const AppMessage = UiSchema.TaggedEnum({ ChangedRoute: { route: AppRoute } })

// Only navigation into and out of a project page animates: the card's image,
// title and tagline morph into the project header (and back).
const transitionTypes = (from: AppRoute, to: AppRoute): ReadonlyArray<string> | null => {
  if (AppRoute.printPath(from) === AppRoute.printPath(to)) return null
  if (to._tag === "Project") return ["nav-forward"]
  if (from._tag === "Project") return ["nav-back"]
  return null
}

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
    }
  },
  subscriptions: ({ model }) => [Router.subscription(AppRoute, model.route, (route) => AppMessage.ChangedRoute({ route }))],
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
