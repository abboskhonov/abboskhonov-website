import { Command, Component } from "@effect/ui"
import { HtmlImages } from "@effect/ui/html"
import { Duration, Effect, Schema } from "effect"

// Loads an image the page doesn't show yet, through Effect UI's image
// loader (a detached <img> in the browser). Settles after 800ms regardless,
// so a slow network never holds a navigation for long.
export const loadImage = (source: HtmlImages.ImageSource) =>
  Effect.gen(function* () {
    const images = yield* HtmlImages.Images
    yield* images.load(source)
  }).pipe(Effect.timeout(Duration.millis(800)), Effect.ignore)

// Fire-and-forget: warm the cache on hover or focus.
export const PreloadImage = Command.make(
  "PreloadImage",
  { args: { src: Schema.String, srcSet: Schema.optional(Schema.String), sizes: Schema.optional(Schema.String) } },
  (source) => loadImage(source).pipe(Effect.as(Component.noop))
)
