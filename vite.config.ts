import { plugin as effectUiServer } from "@effect/ui/html/HtmlServerVite"
import tailwindcss from "@tailwindcss/vite"
import { existsSync, readFileSync } from "node:fs"
import { defineConfig } from "vite"

// The dev server reads secrets from the same .dev.vars file wrangler uses,
// so GITHUB_TOKEN works in `pnpm dev` and `wrangler dev` alike.
if (existsSync(".dev.vars")) {
  for (const line of readFileSync(".dev.vars", "utf8").split("\n")) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?(.*?)"?\s*$/)
    if (match && process.env[match[1]!] === undefined) process.env[match[1]!] = match[2]!
  }
}

// HtmlServerVite renders every page on the server in `vite dev`, and in
// `vite build` prerenders the paths src/entry.server.ts lists into dist/.
export default defineConfig({
  plugins: [tailwindcss(), effectUiServer({ entry: "/src/entry.server.ts" })]
})
