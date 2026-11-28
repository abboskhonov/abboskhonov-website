import { Command, Mount, Subscription, UiSchema } from "@effect/ui"
import { Html, HtmlCommand } from "@effect/ui/html"
import { Schema, Stream } from "effect"
import { cn } from "../lib/cn.ts"
import { ChevronLeft, ChevronRight, Close } from "./icons.ts"

const GalleryMessage = UiSchema.TaggedEnum({
  ScrolledCarousel: { index: Schema.Number },
  ClickedPrevious: {},
  ClickedNext: {},
  ClickedDot: { index: Schema.Number },
  ClickedImage: { index: Schema.Number },
  ClickedClose: {},
  ClickedViewerPrevious: {},
  ClickedViewerNext: {},
  PressedKey: { key: Schema.String }
})
type GalleryMessage = typeof GalleryMessage.Type

// Each slide is reachable by ref, so arrows and dots can scroll to it.
const Slide = Html.ref("GallerySlide", "div")

// The carousel scrolls natively (swipe, trackpad, snap). This mount reports
// which slide is centered as the user scrolls.
const TrackCarousel = Mount.makeStream("TrackCarousel", {}, (node: HTMLDivElement) =>
  Stream.fromEventListener<Event>(node, "scroll", { passive: true }).pipe(
    Stream.map(() => Math.round(node.scrollLeft / Math.max(1, node.clientWidth))),
    Stream.changes
  )
)

const scrollTo = (index: number, behavior: "smooth" | "instant" = "smooth") =>
  HtmlCommand.ScrollIntoView.make({ ref: Slide.at(index), options: { behavior, block: "nearest", inline: "center" } }).pipe(
    Command.asNoop
  )

const wrap = (index: number, length: number) => (index + length) % length

const GalleryDef = Html.component({
  name: "Gallery",
  props: Schema.Struct({ images: Schema.Array(Schema.String), alt: Schema.String }),
  model: Schema.Struct({ active: Schema.Number, viewer: Schema.NullOr(Schema.Number) }),
  message: GalleryMessage
})

// Update slices: shared by the buttons and the keyboard, run with $.combine.
const viewerPrevious = GalleryDef.update(($) =>
  $.model.viewer === null ? $.model : $.evolve({ viewer: wrap($.model.viewer - 1, $.props.images.length) })
)
const viewerNext = GalleryDef.update(($) =>
  $.model.viewer === null ? $.model : $.evolve({ viewer: wrap($.model.viewer + 1, $.props.images.length) })
)
// Closing lands the carousel on the image the viewer showed, so it morphs
// back into place.
const closeViewer = GalleryDef.update(($) => {
  const index = $.model.viewer ?? $.model.active
  return $.evolve({ viewer: null, active: index }).run(scrollTo(index, "instant")).viewTransition(["lightbox"])
})

export const Gallery = GalleryDef.make({
  init: () => ({ active: 0, viewer: null }),
  update: {
    ScrolledCarousel: ($, { index }) => $.evolve({ active: index }),
    ClickedPrevious: ($) => $.run(scrollTo(wrap($.model.active - 1, $.props.images.length))),
    ClickedNext: ($) => $.run(scrollTo(wrap($.model.active + 1, $.props.images.length))),
    ClickedDot: ($, { index }) => $.run(scrollTo(index)),
    // Opening and closing morph the image between the page and the viewer.
    ClickedImage: ($, { index }) => $.evolve({ viewer: index }).viewTransition(["lightbox"]),
    ClickedClose: ($) => $.combine(closeViewer),
    ClickedViewerPrevious: ($) => $.combine(viewerPrevious),
    ClickedViewerNext: ($) => $.combine(viewerNext),
    PressedKey: ($, { key }) =>
      key === "Escape"
        ? $.combine(closeViewer)
        : key === "ArrowLeft"
          ? $.combine(viewerPrevious)
          : key === "ArrowRight"
            ? $.combine(viewerNext)
            : $.model
  },
  subscriptions: ({ model }) =>
    model.viewer === null
      ? []
      : [
        Subscription.make(
          "gallery-keys",
          Stream.suspend(() => Stream.fromEventListener<KeyboardEvent>(document, "keydown")).pipe(
            Stream.filter((e) => e.key === "Escape" || e.key === "ArrowLeft" || e.key === "ArrowRight"),
            Stream.map((e) => GalleryMessage.PressedKey({ key: e.key }))
          )
        )
      ],
  view: (h, model) => {
    const { alt, images } = h.props
    return h.div.class("group relative").children(
      h.div
        .class("-mx-1 flex snap-x snap-mandatory overflow-x-auto scroll-smooth scrollbar-none")
        .onMount(TrackCarousel({}).pipe(Mount.map((index) => GalleryMessage.ScrolledCarousel({ index }))))
        .children(
          images.map((src, i) =>
            h.div.key(src).ref(Slide.at(i)).class("w-full flex-shrink-0 snap-center px-1").children(
              h.button
                .class("w-full cursor-zoom-in")
                .attrs({ type: "button", "aria-label": `Open ${alt} ${i + 1}` })
                .on("click", GalleryMessage.ClickedImage({ index: i }))
                .children(
                  // Only one element may hold the shared name: while the
                  // viewer shows this image, a hidden copy keeps the layout.
                  model.viewer === i
                    ? h.img.class("invisible w-full rounded-lg border").attrs({ src, alt: "" })
                    : h.img
                      .class("w-full rounded-lg border border-neutral-200 object-cover transition-colors dark:border-neutral-800")
                      .attrs({ src, alt: `${alt} ${i + 1}`, loading: i === 0 ? "eager" : "lazy" })
                      .style({ viewTransitionName: `gallery-img-${i}`, viewTransitionClass: "image-morph" } as never)
                )
            )
          )
        ),
      images.length > 1 && [
        h.button
          .class("absolute top-1/2 left-2 -translate-y-1/2 rounded-full bg-black/60 p-1.5 text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100 hover:bg-black/80 focus-visible:opacity-100")
          .attrs({ type: "button", "aria-label": "Previous image" })
          .on("click", GalleryMessage.ClickedPrevious())
          .children(ChevronLeft(h)),
        h.button
          .class("absolute top-1/2 right-2 -translate-y-1/2 rounded-full bg-black/60 p-1.5 text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100 hover:bg-black/80 focus-visible:opacity-100")
          .attrs({ type: "button", "aria-label": "Next image" })
          .on("click", GalleryMessage.ClickedNext())
          .children(ChevronRight(h)),
        h.div.class("mt-3 flex items-center justify-center gap-1.5").children(
          images.map((_, i) =>
            h.button
              .class(cn(
                "h-1.5 rounded-full transition-all",
                i === model.active ? "w-4 bg-neutral-800 dark:bg-neutral-200" : "w-1.5 bg-neutral-300 dark:bg-neutral-700"
              ))
              .attrs({ type: "button", "aria-label": `Go to image ${i + 1}` })
              .on("click", GalleryMessage.ClickedDot({ index: i }))
          )
        )
      ],
      model.viewer !== null && Viewer(h, images, alt, model.viewer)
    )
  }
})

const viewerButton = "absolute top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-white/20"

const Viewer = (h: Html.H<GalleryMessage>, images: ReadonlyArray<string>, alt: string, index: number) =>
  h.div
    .class("fixed inset-0 z-50 flex items-center justify-center")
    .attrs({ role: "dialog", "aria-modal": "true", "aria-label": `${alt} ${index + 1}`, "data-lightbox": "" })
    .children(
      // The backdrop is a sibling layer, not an ancestor: a click on it
      // closes, and clicks on the image or buttons never reach it.
      h.div
        .class("absolute inset-0 bg-black/90 backdrop-blur-sm")
        .style({ viewTransitionName: "lightbox-backdrop" })
        .on("click", GalleryMessage.ClickedClose()),
      h.div.class("pointer-events-none relative w-full max-w-[90vw] overflow-hidden").children(
        h.div
          .class("flex transition-transform duration-300 ease-out")
          .style({ transform: `translateX(-${index * 100}%)` })
          .children(
            images.map((src, i) =>
              h.div.key(src).class("flex w-full flex-shrink-0 items-center justify-center px-2").children(
                i === index
                  ? h.img
                    .class("pointer-events-auto max-h-[85vh] max-w-full rounded-lg object-contain")
                    .attrs({ src, alt: `${alt} ${i + 1}` })
                    .style({ viewTransitionName: `gallery-img-${i}`, viewTransitionClass: "image-morph" } as never)
                  : h.img.class("max-h-[85vh] max-w-full rounded-lg object-contain").attrs({ src, alt: `${alt} ${i + 1}` })
              )
            )
          )
      ),
      h.button
        .class("absolute top-4 right-4 rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-white/20")
        .attrs({ type: "button", "aria-label": "Close viewer", autofocus: "" })
        .on("click", GalleryMessage.ClickedClose())
        .children(Close(h)),
      h.div.class("absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-white/10 px-3 py-1 text-xs text-white tabular-nums").children(
        `${index + 1} / ${images.length}`
      ),
      images.length > 1 && [
        h.button
          .class(cn(viewerButton, "left-4"))
          .attrs({ type: "button", "aria-label": "Previous image" })
          .on("click", GalleryMessage.ClickedViewerPrevious())
          .children(ChevronLeft(h, "h-6 w-6")),
        h.button
          .class(cn(viewerButton, "right-4"))
          .attrs({ type: "button", "aria-label": "Next image" })
          .on("click", GalleryMessage.ClickedViewerNext())
          .children(ChevronRight(h, "h-6 w-6"))
      ]
    )
