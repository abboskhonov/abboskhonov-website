import { Effect } from "effect"
import { getContributions } from "./github.ts"
import { markdownForPath, markdownNotFound } from "./markdown.ts"

// Everything that isn't a prerendered page: the GitHub activity API and the
// markdown views for agents. Shared by the Cloudflare Worker and `vite dev`.
// Returns undefined for requests the static site should answer.
export const handleDynamic = (request: Request): Promise<Response | undefined> => {
  const url = new URL(request.url)
  if (request.method !== "GET" && request.method !== "HEAD") return Promise.resolve(undefined)

  if (url.pathname === "/api/contributions") {
    return Effect.runPromise(
      getContributions.pipe(
        Effect.match({
          onSuccess: (data) =>
            Response.json(data, { headers: { "Cache-Control": "public, max-age=3600" } }),
          // Never cached, so a failure isn't stuck at the edge.
          onFailure: (error) => Response.json({ error: error.reason }, { status: 502 })
        })
      )
    )
  }

  const wantsMarkdown = request.headers.get("Accept")?.includes("text/markdown") === true
  const isAgentPath = url.pathname.endsWith(".md") || url.pathname === "/llms.txt"
  if (!wantsMarkdown && !isAgentPath) return Promise.resolve(undefined)

  const markdown = markdownForPath(url.pathname)
  const headers = new Headers({
    "Cache-Control": "public, max-age=300",
    "Content-Type": url.pathname === "/llms.txt" ? "text/plain; charset=utf-8" : "text/markdown; charset=utf-8",
    Vary: "Accept"
  })
  return Promise.resolve(
    new Response(request.method === "HEAD" ? null : (markdown ?? markdownNotFound()), {
      status: markdown === null ? 404 : 200,
      headers
    })
  )
}
