import { handleDynamic } from "../src/server/dynamic.ts"

interface Env {
  readonly ASSETS: { fetch(request: Request): Promise<Response> }
}

// Agents and the activity API first; everything else is a prerendered page
// or asset, served straight from dist/ (404.html for unknown paths).
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const dynamic = await handleDynamic(request)
    if (dynamic !== undefined) return dynamic
    const response = await env.ASSETS.fetch(request)
    // The same page URL answers markdown to `Accept: text/markdown`, so a
    // shared cache must not hand this HTML to an agent.
    if (!response.headers.get("Content-Type")?.includes("text/html")) return response
    const withVary = new Response(response.body, response)
    withVary.headers.append("Vary", "Accept")
    return withVary
  }
}
