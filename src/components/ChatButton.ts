import { Command, Component, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Schedule, Schema } from "effect"
import { textLinkClass } from "./text.ts"

declare global {
  interface Window {
    Allline?: (method: string, ...args: Array<unknown>) => void
    loadAllline?: () => void
  }
}

// The widget loads late to keep the page fast. Once it's there it handles
// clicks itself (through data-allline-launcher). A click before then loads
// it now, waits up to 10s for it, and opens the chat.
const OpenChat = Command.make("OpenChat", {}, () =>
  Effect.gen(function* () {
    if (window.Allline !== undefined) return Component.noop
    window.loadAllline?.()
    const allline = yield* Effect.suspend(() =>
      window.Allline !== undefined ? Effect.succeed(window.Allline) : Effect.fail("not loaded yet")
    ).pipe(Effect.retry({ schedule: Schedule.spaced("50 millis"), times: 200 }))
    allline("show")
    return Component.noop
  }).pipe(Effect.orElseSucceed(() => Component.noop))
)

const ChatButtonMessage = UiSchema.TaggedEnum({ ClickedChat: {} })

export const ChatButton = Html.component({
  name: "ChatButton",
  model: Schema.Null,
  message: ChatButtonMessage
}).make({
  init: () => null,
  update: { ClickedChat: ($) => $.run(OpenChat.make({})) },
  view: (h) =>
    h.button
      .class("cursor-pointer", textLinkClass)
      .attrs({ type: "button", "data-allline-launcher": "" })
      .on("click", ChatButtonMessage.ClickedChat())
      .children("chat")
})
