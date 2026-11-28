import { Component, Mount, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Activity as Day, demoContributions, formatDay, groupByWeeks, monthLabels } from "../lib/contributions.ts"
import { cn } from "../lib/cn.ts"
import { GetContributions } from "../queries/GetContributions.ts"

// 53 weeks × (8 + 2) − 2 = 528px: a year fits the column at native size.
const WEEKS = 53
const BLOCK = 8
const GAP = 2
const LABEL_HEIGHT = 24

const LEVEL_FILL = cn(
  'data-[level="0"]:fill-neutral-100 dark:data-[level="0"]:fill-neutral-900',
  'data-[level="1"]:fill-neutral-200 dark:data-[level="1"]:fill-neutral-800',
  'data-[level="2"]:fill-neutral-300 dark:data-[level="2"]:fill-neutral-700',
  'data-[level="3"]:fill-neutral-400 dark:data-[level="3"]:fill-neutral-600',
  'data-[level="4"]:fill-neutral-600 dark:data-[level="4"]:fill-neutral-400'
)

// On narrow screens the graph scrolls; start at the most recent weeks.
const ScrollToEnd = Mount.make("ScrollToEnd", {}, (node: HTMLElement) =>
  Effect.sync(() => {
    node.scrollLeft = node.scrollWidth
  }).pipe(Effect.as(Component.noop))
)

const ActivityMessage = UiSchema.TaggedEnum({
  HoveredDay: { day: Day },
  LeftGraph: {}
})
type ActivityMessage = typeof ActivityMessage.Type

// The graph itself: a view function, so the server's loading fallback and
// the live component draw the same markup.
export const ActivityGraph = <M>(
  h: Html.H<M>,
  options: {
    readonly data: ReadonlyArray<Day>
    readonly loading: boolean
    readonly hovered: Day | null
    readonly onHover?: (day: Day) => M
    readonly onLeave?: M
  }
) => {
  const weeks = groupByWeeks(options.data).slice(-WEEKS)
  const labels = monthLabels(weeks)
  const total = options.data.reduce((sum, day) => sum + day.count, 0)
  const width = weeks.length * (BLOCK + GAP) - GAP
  const height = LABEL_HEIGHT + 7 * (BLOCK + GAP) - GAP
  const svg = h.svg
    .class("block")
    .attrs({ width: String(width), height: String(height), viewBox: `0 0 ${width} ${height}`, role: "img", "aria-label": "GitHub contributions in the last year" })
  return h.section.class("mt-14").children(
    h.h2.class("text-neutral-900 dark:text-neutral-200").children("github"),
    h.div.class("mt-4").children(
      h.div
        .class(cn(
          "scrollbar-none overflow-x-auto transition-[filter,opacity] duration-700 ease-out motion-reduce:transition-none",
          options.loading && "pointer-events-none opacity-70 blur-[2px]"
        ))
        .attr("aria-busy", String(options.loading))
        .onMount(ScrollToEnd({}))
        .children(
          (options.onLeave === undefined ? svg : svg.on("mouseleave", options.onLeave)).children(
            h.g.class("fill-neutral-500 text-sm").children(
              labels.map(({ label, weekIndex }) =>
                h.svgText.attrs({ x: String(weekIndex * (BLOCK + GAP)), y: "0", "dominant-baseline": "hanging" }).children(label)
              )
            ),
            weeks.flatMap((week, w) =>
              week.map((day, d) => {
                if (day === undefined) return null
                const rect = h.rect
                  .class(LEVEL_FILL, "transition-[fill] duration-700 ease-out motion-reduce:transition-none")
                  .attrs({
                    x: String(w * (BLOCK + GAP)),
                    y: String(LABEL_HEIGHT + d * (BLOCK + GAP)),
                    width: String(BLOCK),
                    height: String(BLOCK),
                    rx: "2",
                    "data-level": String(day.level)
                  })
                return options.onHover === undefined ? rect : rect.on("mouseenter", options.onHover(day))
              })
            )
          )
        ),
      h.p
        .class(cn("mt-3 text-neutral-500 tabular-nums", !options.loading && "animate-[resolve-in_700ms_ease-out] motion-reduce:animate-none"))
        .children(
          options.loading
            ? " "
            : options.hovered !== null
              ? `${options.hovered.count} ${options.hovered.count === 1 ? "contribution" : "contributions"} on ${formatDay(options.hovered.date)}`
              : `${total.toLocaleString("en-US")} contributions in the last year`
        )
    )
  )
}

// What the server renders, and what shows while the browser fetches.
export const ActivityLoading = <M>(h: Html.H<M>) =>
  ActivityGraph(h, { data: demoContributions, loading: true, hovered: null })

export const ActivityNoDeps = Html.component({
  name: "Activity",
  model: Schema.Struct({ hovered: Schema.NullOr(Day) }),
  message: ActivityMessage,
  queries: { contributions: { query: GetContributions, args: () => ({}) } }
}).make({
  init: () => ({ hovered: null }),
  update: {
    HoveredDay: ($, { day }) => $.evolve({ hovered: day }),
    LeftGraph: ($) => $.evolve({ hovered: null })
  },
  view: (h, model) =>
    AsyncResult.match(h.queries.contributions, {
      onInitial: () => ActivityLoading(h),
      onFailure: () => h.div.class("hidden"),
      // Hidden rather than showing an error when GitHub data is unavailable.
      onSuccess: ({ value }) =>
        value.length === 0
          ? h.div.class("hidden")
          : ActivityGraph<ActivityMessage>(h, {
            data: value,
            loading: false,
            hovered: model.hovered,
            onHover: (day) => ActivityMessage.HoveredDay({ day }),
            onLeave: ActivityMessage.LeftGraph()
          })
    })
})

// `server: false`: GitHub is never fetched during prerender. The server
// renders the caller's fallback (the blurred stand-in) and the browser
// builds this component fresh, then fetches.
export const Activity = ActivityNoDeps.pipe(Component.provide(GetContributions.layer, { server: false }))
