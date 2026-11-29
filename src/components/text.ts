import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"

export const textLinkClass =
  "text-neutral-900 underline decoration-neutral-300 underline-offset-[3px] transition-colors hover:decoration-neutral-900 dark:text-neutral-200 dark:decoration-neutral-700 dark:hover:decoration-neutral-200"

// Internal links are plain anchors: the router intercepts them. External
// links open in a new tab.
export const TextLink = <M, C extends View.Input<M, any>>(h: Html.H<M>, href: string, children: C) =>
  h.a
    .class(textLinkClass)
    .attrs(/^https?:\/\//.test(href) ? { href, target: "_blank", rel: "noopener noreferrer" } : { href })
    .children(children)

// The shared page column: the homepage and project pages use it.
export const PageColumn = <M, C extends View.Input<M, any>>(h: Html.H<M>, children: C) =>
  h.div
    .class("flex min-h-svh justify-center bg-white text-sm leading-[23px] text-neutral-500 transition-colors duration-300 dark:bg-[#0a0a0a]")
    .children(h.main.class("w-full max-w-[580px] px-5 py-16 md:py-20").children(children))

export const SectionBlock = <M, C extends View.Input<M, any>>(h: Html.H<M>, title: string, children: C) =>
  h.section.class("mt-14").children(
    h.h2.class("mb-4 text-neutral-900 dark:text-neutral-200").children(title),
    children
  )
