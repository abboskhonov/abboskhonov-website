import { Router } from "@effect/ui"
import { BrowserRouter, HtmlHydrate } from "@effect/ui/html"
import { Effect } from "effect"
import { App } from "./App.ts"
import { AppRoute } from "./routes.ts"

// Every page arrives as prerendered HTML. Hydration adopts those nodes and
// the server's state instead of rebuilding the page.
const hydrate = Effect.gen(function* () {
  const state = JSON.parse(document.getElementById("state")?.textContent ?? "{}")
  const root = yield* HtmlHydrate.hydrateEffect(App, Router.props(AppRoute), document.getElementById("app")!, state)
  yield* root.adopted
  return yield* Effect.never
}).pipe(Effect.scoped, Effect.provide(BrowserRouter.layer({ routes: AppRoute })))

Effect.runFork(hydrate)
