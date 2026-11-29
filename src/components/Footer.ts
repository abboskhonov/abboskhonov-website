import { Subscription, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schedule, Schema, Stream } from "effect"
import { Moon, Sun } from "./icons.ts"
import { ThemeProvider } from "./ThemeProvider.ts"

const FooterMessage = UiSchema.TaggedEnum({
  Ticked: { time: Schema.String },
  ClickedThemeToggle: {}
})

// Tashkent is UTC+5 all year.
const tashkentTime = () => {
  const local = new Date(Date.now() + 5 * 3_600_000)
  return `${String(local.getUTCHours()).padStart(2, "0")}:${String(local.getUTCMinutes()).padStart(2, "0")}`
}

export const Footer = Html.component({
  name: "Footer",
  model: Schema.Struct({ time: Schema.String }),
  message: FooterMessage,
  reads: { theme: ThemeProvider }
}).make({
  // Empty on the server and in the first client render, then filled in.
  init: () => ({ time: "" }),
  update: {
    Ticked: ($, { time }) => ($.model.time === time ? $.model : $.evolve({ time })),
    ClickedThemeToggle: ($) => $.send(ThemeProvider, { _tag: "ToggledTheme" })
  },
  subscriptions: () => [
    Subscription.make(
      "clock",
      Stream.concat(Stream.succeed(0), Stream.fromSchedule(Schedule.spaced("1 second"))).pipe(
        Stream.map(() => FooterMessage.Ticked({ time: tashkentTime() }))
      )
    )
  ],
  view: (h, model) => {
    const dark = h.reads.theme.theme === "dark"
    return h.footer.class("mt-20 flex items-center justify-between text-neutral-500").children(
      h.p.children("tashkent, uzbekistan", model.time !== "" && h.span.class("tabular-nums").children(` · ${model.time}`)),
      h.button
        .class("-mr-2 inline-flex items-center p-2 text-neutral-500 transition-colors hover:text-neutral-800 dark:hover:text-neutral-200")
        .attrs({ type: "button", "aria-label": dark ? "Switch to light mode" : "Switch to dark mode", title: "Toggle theme (D)" })
        .on("click", FooterMessage.ClickedThemeToggle())
        .children(dark ? Moon(h) : Sun(h))
    )
  }
})
