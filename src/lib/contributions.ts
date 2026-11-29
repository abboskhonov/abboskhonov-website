import { differenceInCalendarDays, eachDayOfInterval, formatISO, getDay, getMonth, nextDay, parseISO, subWeeks } from "date-fns"
import { Schema } from "effect"

// One day of GitHub activity. A Schema, so the API response, the query cache
// and the server-rendered state all agree on its shape.
export const Activity = Schema.Struct({
  date: Schema.String,
  count: Schema.Number,
  level: Schema.Number
})
export type Activity = typeof Activity.Type

export type Week = ReadonlyArray<Activity | undefined>

export const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"] as const

// Every day between the first and last activity, with empty days filled in.
const fillHoles = (activities: ReadonlyArray<Activity>): ReadonlyArray<Activity> => {
  if (activities.length === 0) return []
  const sorted = [...activities].sort((a, b) => a.date.localeCompare(b.date))
  const byDate = new Map(activities.map((a) => [a.date, a]))
  return eachDayOfInterval({ start: parseISO(sorted[0]!.date), end: parseISO(sorted.at(-1)!.date) }).map((day) => {
    const date = formatISO(day, { representation: "date" })
    return byDate.get(date) ?? { date, count: 0, level: 0 }
  })
}

// Columns of 7 days, starting on Sunday like GitHub's graph.
export const groupByWeeks = (activities: ReadonlyArray<Activity>): ReadonlyArray<Week> => {
  const days = fillHoles(activities)
  if (days.length === 0) return []
  const first = parseISO(days[0]!.date)
  const calendarStart = getDay(first) === 0 ? first : subWeeks(nextDay(first, 0), 1)
  const padded: Array<Activity | undefined> = [
    ...new Array<undefined>(differenceInCalendarDays(first, calendarStart)).fill(undefined),
    ...days
  ]
  return Array.from({ length: Math.ceil(padded.length / 7) }, (_, w) => padded.slice(w * 7, w * 7 + 7))
}

// Month names over the first week of each month, dropping labels that would
// crowd the edges.
export const monthLabels = (weeks: ReadonlyArray<Week>) => {
  const labels: Array<{ weekIndex: number; label: string }> = []
  weeks.forEach((week, weekIndex) => {
    const first = week.find((day) => day !== undefined)
    if (first === undefined) return
    const label = MONTHS[getMonth(parseISO(first.date))]!
    if (labels.at(-1)?.label !== label) labels.push({ weekIndex, label })
  })
  return labels.filter(({ weekIndex }, i) =>
    i === 0
      ? labels[1] !== undefined && labels[1].weekIndex - weekIndex >= 3
      : i === labels.length - 1
        ? weeks.length - weekIndex >= 3
        : true
  )
}

export const formatDay = (iso: string) => {
  const [, m, d] = iso.split("-").map(Number)
  return `${MONTHS[m! - 1]} ${d}`
}

// A stand-in shown blurred while the real graph loads. Seeded and fixed to
// set dates, so the server and the browser render identical markup.
export const demoContributions: ReadonlyArray<Activity> = (() => {
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const start = Date.UTC(2025, 0, 5)
  return Array.from({ length: 371 }, (_, i) => {
    const r = random()
    const level = r < 0.3 ? 0 : r < 0.6 ? 1 : r < 0.8 ? 2 : r < 0.93 ? 3 : 4
    return { date: new Date(start + i * 86_400_000).toISOString().slice(0, 10), count: level, level }
  })
})()
