import { handleDynamic } from "../src/server/dynamic.ts"

interface Env {
  readonly ASSETS: { fetch(request: Request): Promise<Response> }
}

// Agents and the activity API first; everything else is a prerendered page
// or asset, served straight from dist/ (404.html for unknown paths).
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return (await handleDynamic(request)) ?? env.ASSETS.fetch(request)
  }
}
