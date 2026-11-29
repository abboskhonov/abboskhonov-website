import { layerHttp } from "@effect/ui/html/HtmlServerHttp"
import { Effect, Layer } from "effect"
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http"
import { document } from "virtual:@effect/ui/document"
import { App } from "./App.ts"
import { getProject, projects } from "./data/projects.ts"
import { AppRoute } from "./routes.ts"
import { handleDynamic } from "./server/dynamic.ts"

// The pages: HtmlServerVite renders them in `vite dev` and prerenders the
// `prerender` paths below into dist/ in `vite build`.
const Pages = layerHttp(App, {
  routes: AppRoute,
  document,
  status: (route) => (route._tag === "NotFound" || (route._tag === "Project" && getProject(route.params.projectId) === undefined) ? 404 : 200)
})

// In dev, the API and the agent markdown paths come from the same handler
// the Cloudflare Worker uses in production. (`Accept: text/markdown` on a page
// URL is answered only by the Worker, which runs before every request.)
const dynamic = (request: HttpServerRequest.HttpServerRequest) =>
  Effect.promise(() =>
    handleDynamic(new Request(new URL(request.url, "http://localhost"), { headers: request.headers as Record<string, string> }))
  ).pipe(Effect.map((response) => (response === undefined ? HttpServerResponse.empty({ status: 404 }) : HttpServerResponse.fromWeb(response))))

const Dynamic = Layer.mergeAll(
  HttpRouter.add("GET", "/api/contributions", dynamic),
  HttpRouter.add("GET", "/llms.txt", dynamic),
  HttpRouter.add("GET", "/sitemap.md", dynamic),
  HttpRouter.add("GET", "/index.md", dynamic),
  HttpRouter.add("GET", "/about.md", dynamic),
  HttpRouter.add("GET", "/contact.md", dynamic),
  HttpRouter.add("GET", "/privacy.md", dynamic),
  // Static paths, so they win over the /projects/:projectId page route.
  ...projects.map((project) => HttpRouter.add("GET", `/projects/${project.id}.md`, dynamic))
)

export default Layer.mergeAll(Pages, Dynamic)

export const prerender = [
  AppRoute.print(AppRoute.Home()),
  AppRoute.print(AppRoute.About()),
  AppRoute.print(AppRoute.Contact()),
  AppRoute.print(AppRoute.Privacy()),
  ...projects.map((project) => AppRoute.print(AppRoute.Project({ params: { projectId: project.id } }))),
  // Answers 404, which HtmlServerVite writes to 404.html.
  "/404"
]
