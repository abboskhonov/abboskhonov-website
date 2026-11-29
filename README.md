# abboskhonov.uz

Personal site, built with [Effect UI](https://ui.effect.website) (`@effect/ui`, public preview).

- **Pages** are Effect UI components, rendered on the server in `pnpm dev` and
  prerendered to static HTML in `pnpm build` (`HtmlServerVite`), then hydrated.
- **GitHub activity** is a `Query.Service` that runs in the browser only and
  reads `/api/contributions`; the worker calls GitHub's GraphQL API as an Effect
  program (Schema-decoded, retried, cached for an hour).
- **Agents** get markdown: `/llms.txt`, `/<page>.md`, or `Accept: text/markdown`.
- **Hosting** is a Cloudflare Worker (`worker/index.ts`) in front of the static
  `dist/` assets.

```sh
pnpm install
pnpm dev        # http://localhost:3000, server-rendered
pnpm build      # client + prerendered pages in dist/
pnpm preview    # build, then run the worker locally with wrangler
pnpm deploy     # build and deploy with wrangler
```

Local secrets go in `.dev.vars` (read by both `pnpm dev` and wrangler):

```
GITHUB_TOKEN=...
```

## Layout

```
index.html               shell: static meta, theme + chat-widget scripts
src/entry.client.ts      hydrates the prerendered page
src/entry.server.ts      pages (layerHttp) + dev API routes + prerender list
src/App.ts               root: route, view transitions, ThemeProvider
src/routes.ts            typed routes
src/pages/               Home, Project, About/Contact/Privacy, NotFound
src/components/          ThemeProvider (shared state), Footer (clock), ChatButton,
                         Activity (GitHub graph), Gallery (carousel + lightbox)
src/queries/             GetContributions
src/server/              GitHub Effect, markdown for agents, dynamic handler
src/data/                projects, site info
worker/index.ts          Cloudflare Worker
```
