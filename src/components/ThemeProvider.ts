import { Command, Component, Subscription, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Schema, Stream } from "effect"

export const Theme = Schema.Literals(["dark", "light"])
export type Theme = typeof Theme.Type

export const ThemeMessage = UiSchema.TaggedEnum({
  ToggledTheme: {},
  PressedThemeKey: {},
  ObservedTheme: { theme: Theme }
})

// Switches the theme in one frame: without the temporary style, every
// element with a color transition would fade on its own schedule.
const ApplyTheme = Command.make("ApplyTheme", { args: { theme: Theme } }, ({ theme }) =>
  Effect.sync(() => {
    const root = document.documentElement
    const style = document.createElement("style")
    style.textContent = "*,*::before,*::after{transition:none!important;animation:none!important}"
    document.head.appendChild(style)
    root.classList.toggle("dark", theme === "dark")
    root.style.colorScheme = theme
    try {
      localStorage.setItem("theme", theme)
    } catch {
      // Private mode: the theme still applies for this visit.
    }
    void getComputedStyle(root).opacity
    requestAnimationFrame(() => style.remove())
    return Component.noop
  })
)

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement ||
  (target instanceof HTMLElement && target.isContentEditable)

// Owns the theme and shares it with everything below it. Readers (the
// footer) read `theme` and send `ToggledTheme`.
export const ThemeProvider = Html.component({
  name: "ThemeProvider",
  model: Schema.Struct({ theme: Theme }),
  message: ThemeMessage,
  shares: {
    value: ({ model }) => ({ theme: model.theme }),
    receives: ["ToggledTheme"]
  },
  restore: false
}).make({
  // The server and the first client render agree on "dark"; the
  // subscription below then reports what the inline script in index.html
  // actually applied before paint.
  init: () => ({ theme: "dark" as const }),
  update: ($, message) => {
    if (message._tag === "ObservedTheme") return $.evolve({ theme: message.theme })
    const next = $.model.theme === "dark" ? "light" : "dark"
    return $.evolve({ theme: next }).run(ApplyTheme.make({ theme: next }))
  },
  subscriptions: () => [
    Subscription.make(
      "observed-theme",
      Stream.suspend(() =>
        Stream.succeed(document.documentElement.classList.contains("dark") ? ("dark" as const) : ("light" as const))
      ).pipe(Stream.map((theme) => ThemeMessage.ObservedTheme({ theme })))
    ),
    // "D" toggles the theme anywhere except while typing.
    Subscription.make(
      "theme-shortcut",
      Stream.suspend(() => Stream.fromEventListener<KeyboardEvent>(document, "keydown")).pipe(
        Stream.filter((e) => (e.key === "d" || e.key === "D") && !e.metaKey && !e.ctrlKey && !e.altKey && !isTyping(e.target)),
        Stream.tap((e) => Effect.sync(() => e.preventDefault())),
        Stream.map(() => ThemeMessage.PressedThemeKey())
      )
    )
  ]
})
