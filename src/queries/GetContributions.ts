import { Query } from "@effect/ui"
import { Effect, Schema } from "effect"
import { Activity } from "../lib/contributions.ts"

// The last year of GitHub activity, from the site's own /api/contributions
// (the worker holds the GitHub token). A failure resolves to no data, and
// the section hides itself, as the original site did.
export class GetContributions extends Query.Service<GetContributions>()("github/GetContributions", {
  success: Schema.Array(Activity),
  staleTime: "1 hour"
}) {
  static readonly layer = this.toLayer(() =>
    Effect.tryPromise(() =>
      fetch("/api/contributions").then((response) => {
        if (!response.ok) throw new Error(String(response.status))
        return response.json()
      })
    ).pipe(
      Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(Activity))),
      Effect.orElseSucceed((): ReadonlyArray<Activity> => [])
    )
  )
}
