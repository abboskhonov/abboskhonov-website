import { Config, Duration, Effect, Redacted, Schedule, Schema } from "effect"
import type { Activity } from "../lib/contributions.ts"

export class GithubError extends Schema.TaggedError<GithubError>()("GithubError", {
  reason: Schema.String
}) {}

// Only the fields we read; Schema rejects anything else that's malformed.
const ContributionsResponse = Schema.Struct({
  // GitHub sends `data: null` with `errors` (rate limits, bad variables).
  data: Schema.optional(Schema.NullOr(Schema.Struct({
    user: Schema.NullOr(Schema.Struct({
      contributionsCollection: Schema.Struct({
        contributionCalendar: Schema.Struct({
          weeks: Schema.Array(Schema.Struct({
            contributionDays: Schema.Array(Schema.Struct({ date: Schema.String, contributionCount: Schema.Number }))
          }))
        })
      })
    }))
  }))),
  errors: Schema.optional(Schema.Array(Schema.Struct({ message: Schema.String })))
})

const QUERY = `
  query($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      contributionsCollection(from: $from, to: $to) {
        contributionCalendar {
          weeks { contributionDays { date contributionCount } }
        }
      }
    }
  }
`

// Levels follow quartiles of active days, like GitHub's own graph.
const toActivities = (days: ReadonlyArray<{ date: string; contributionCount: number }>): ReadonlyArray<Activity> => {
  const active = days.map((d) => d.contributionCount).filter((c) => c > 0).sort((a, b) => a - b)
  const at = (q: number) => active[Math.floor((active.length - 1) * q)] ?? Infinity
  const thresholds = active.length === 0 ? [Infinity, Infinity, Infinity] : [at(0.25), at(0.5), at(0.75)]
  return days.map((day) => ({
    date: day.date,
    count: day.contributionCount,
    level: day.contributionCount === 0 ? 0 : 1 + thresholds.filter((t) => day.contributionCount > t).length
  }))
}

const fetchContributions = Effect.gen(function* () {
  const token = yield* Config.Redacted("GITHUB_TOKEN").pipe(
    Effect.mapError(() => new GithubError({ reason: "GITHUB_TOKEN is not set" }))
  )
  const login = yield* Config.String("GITHUB_LOGIN").pipe(
    Config.withDefault("abboskhonov"),
    Effect.mapError(() => new GithubError({ reason: "GITHUB_LOGIN is invalid" }))
  )
  const to = new Date()
  const from = new Date(to.getTime() - 364 * 86_400_000)

  const json = yield* Effect.tryPromise({
    try: () =>
      fetch("https://api.github.com/graphql", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${Redacted.value(token)}`,
          "Content-Type": "application/json",
          "User-Agent": "abboskhonov-website"
        },
        body: JSON.stringify({ query: QUERY, variables: { login, from: from.toISOString(), to: to.toISOString() } })
      }).then((response) => {
        if (!response.ok) throw new Error(`GitHub API ${response.status} ${response.statusText}`)
        return response.json()
      }),
    catch: (cause) => new GithubError({ reason: String(cause) })
  }).pipe(
    Effect.timeout(Duration.seconds(8)),
    Effect.retry({ times: 2, schedule: Schedule.exponential("200 millis") }),
    Effect.mapError((e) => (e instanceof GithubError ? e : new GithubError({ reason: "GitHub timed out" })))
  )

  const body = yield* Schema.decodeUnknownEffect(ContributionsResponse)(json).pipe(
    Effect.mapError((e) => new GithubError({ reason: `Unexpected GitHub response: ${e.message}` }))
  )
  if (body.errors !== undefined && body.errors.length > 0) {
    return yield* new GithubError({ reason: body.errors.map((e) => e.message).join(", ") })
  }
  const weeks = body.data?.user?.contributionsCollection.contributionCalendar.weeks ?? []
  return toActivities(weeks.flatMap((week) => week.contributionDays))
})

// One cached result per isolate for an hour, so page views don't hit GitHub.
let cached: { readonly data: ReadonlyArray<Activity>; readonly expiresAt: number } | undefined

export const getContributions: Effect.Effect<ReadonlyArray<Activity>, GithubError> = Effect.suspend(() =>
  cached !== undefined && Date.now() < cached.expiresAt
    ? Effect.succeed(cached.data)
    : fetchContributions.pipe(
      Effect.tap((data) => Effect.sync(() => (cached = { data, expiresAt: Date.now() + 3_600_000 })))
    )
)
