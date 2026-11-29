import type { Html } from "@effect/ui/html"

// Inline SVG icons (Tabler's paths), so no icon library ships to the page.
const svg = <M>(h: Html.H<M>, className: string, strokeWidth = "2") =>
  h.svg.class(className).attrs({
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": strokeWidth,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": "true"
  })

export const ArrowLeft = <M>(h: Html.H<M>, className = "h-3.5 w-3.5") =>
  svg(h, className, "1.75").children(h.path.attr("d", "M19 12H5m6 6-6-6 6-6"))
export const ChevronLeft = <M>(h: Html.H<M>, className = "h-5 w-5") =>
  svg(h, className).children(h.path.attr("d", "M15 6l-6 6l6 6"))
export const ChevronRight = <M>(h: Html.H<M>, className = "h-5 w-5") =>
  svg(h, className).children(h.path.attr("d", "M9 6l6 6l-6 6"))
export const Close = <M>(h: Html.H<M>, className = "h-5 w-5") =>
  svg(h, className).children(h.path.attr("d", "M18 6l-12 12M6 6l12 12"))
export const Moon = <M>(h: Html.H<M>, className = "h-4 w-4") =>
  svg(h, className).children(h.path.attr("d", "M12 3c.132 0 .263 0 .393 0a7.5 7.5 0 0 0 7.92 12.446a9 9 0 1 1 -8.313 -12.454z"))
export const Sun = <M>(h: Html.H<M>, className = "h-4 w-4") =>
  svg(h, className).children(
    h.circle.attrs({ cx: "12", cy: "12", r: "4" }),
    h.path.attr("d", "M3 12h1m8 -9v1m8 8h1m-9 8v1m-6.4 -15.4l.7 .7m12.1 -.7l-.7 .7m0 11.4l.7 .7m-12.1 -.7l-.7 .7")
  )
