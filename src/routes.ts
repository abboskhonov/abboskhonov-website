import { Route } from "@effect/ui"
import { Schema } from "effect"

// Typed routes. Links are always printed with AppRoute.print(...).
export const AppRoute = Route.union({
  Home: Route.make("/"),
  About: Route.make("/about"),
  Contact: Route.make("/contact"),
  Privacy: Route.make("/privacy"),
  Project: Route.make("/projects/:projectId", { params: { projectId: Schema.String } }),
  NotFound: Route.make("/*")
})
export type AppRoute = typeof AppRoute.Type
