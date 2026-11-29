import { Head } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"

export const NotFoundContent = <M>(h: Html.H<M>) =>
  h.main.class("container mx-auto max-w-prose p-6 pt-16 text-neutral-600 dark:text-neutral-400").children(
    h.h1.class("text-neutral-900 dark:text-neutral-100").children("404 — Page not found"),
    h.p.children("The requested page could not be found."),
    h.p.children(
      "Return to the ",
      h.a.class("underline").attr("href", "/").children("homepage"),
      ", browse the ",
      h.a.class("underline").attr("href", "/sitemap.xml").children("sitemap"),
      ", or read the ",
      h.a.class("underline").attr("href", "/llms.txt").children("agent-friendly site index"),
      "."
    )
  )

export const NotFoundPage = Html.component({
  name: "NotFoundPage",
  model: Schema.Null,
  message: Schema.Never
}).make({
  init: () => null,
  update: ($) => $.model,
  head: () => [Head.title("404 — Page not found")],
  view: (h) => NotFoundContent(h)
})
