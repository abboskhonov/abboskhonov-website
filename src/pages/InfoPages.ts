import type { View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ArrowLeft } from "../components/icons.ts"
import { pageHead } from "../lib/seo.ts"
import { AppRoute } from "../routes.ts"

const link = "text-neutral-900 underline decoration-neutral-300 underline-offset-[3px] transition-colors hover:decoration-neutral-900 dark:text-neutral-200 dark:decoration-neutral-700 dark:hover:decoration-neutral-200"

const A = <M>(h: Html.H<M>, href: string, label: string) => h.a.class(link).attr("href", href).children(label)

// The shared layout of the About, Contact and Privacy pages.
const InfoPage = <M, C extends View.Input<M, any>>(h: Html.H<M>, title: string, intro: string, children: C) =>
  h.div
    .class("flex min-h-svh justify-center bg-white text-lg leading-[1.7] text-neutral-600 transition-colors duration-300 dark:bg-[#0a0a0a] dark:text-neutral-400")
    .children(
      h.main.class("w-full max-w-prose px-6 py-24 md:py-32").children(
        h.a
          .attr("href", AppRoute.print(AppRoute.Home()))
          .class("mb-16 inline-flex items-center gap-1 text-neutral-500 transition-colors hover:text-neutral-700 dark:hover:text-neutral-300")
          .children(ArrowLeft(h, "h-4 w-4"), "Home"),
        h.header.class("mb-10").children(
          h.h1.class("mb-3 text-2xl font-semibold text-neutral-900 dark:text-neutral-100").children(title),
          h.p.class("text-neutral-500").children(intro)
        ),
        h.div.class("space-y-6").children(children),
        h.footer.class("mt-16 flex flex-wrap gap-4 border-t border-neutral-200 pt-8 text-sm dark:border-neutral-800").children(
          A(h, AppRoute.print(AppRoute.About()), "About"),
          A(h, AppRoute.print(AppRoute.Contact()), "Contact"),
          A(h, AppRoute.print(AppRoute.Privacy()), "Privacy"),
          A(h, "/llms.txt", "llms.txt")
        )
      )
    )

const project = (id: string) => AppRoute.print(AppRoute.Project({ params: { projectId: id } }))

export const AboutPage = Html.component({ name: "AboutPage", model: Schema.Null, message: Schema.Never }).make({
  init: () => null,
  update: ($) => $.model,
  head: () =>
    pageHead({
      title: "About — Abror Abboskhonov",
      description:
        "About Abror Abboskhonov, a software engineer in Tashkent building thoughtful frontend systems, full-stack products, developer tools, and AI applications.",
      path: "/about",
      markdown: "/about.md"
    }),
  view: (h) =>
    InfoPage(h, "About", "I build useful software with a focus on clarity, speed, and dependable details.", [
      h.p.children(
        "I’m Abror Abboskhonov, a software engineer based in Tashkent, Uzbekistan. I work across frontend engineering and full-stack product development, with particular interest in developer tools, AI products, local-first software, and interfaces that make complicated workflows feel straightforward. I care about accessible structure, responsive performance, maintainable TypeScript, and design decisions that support the job a person is trying to finish."
      ),
      h.p.children(
        "I’m currently a founding engineer at Allline, where I build agentic customer-support tools. My strongest work happens in small teams that ship frequently, talk directly about tradeoffs, and keep improving the details after the first release."
      ),
      h.p.children(
        "My independent projects include ",
        A(h, project("whisply"), "Whisply"),
        ", ",
        A(h, project("tasteui"), "TasteUI"),
        ", ",
        A(h, project("pi-streak"), "pi-streak"),
        ", and ",
        A(h, project("hermium"), "Hermium"),
        ". Together they reflect the kind of engineering I enjoy: practical tools, direct ownership, careful UI, and technology chosen to serve the product rather than impress by itself."
      )
    ])
})

export const ContactPage = Html.component({ name: "ContactPage", model: Schema.Null, message: Schema.Never }).make({
  init: () => null,
  update: ($) => $.model,
  head: () =>
    pageHead({
      title: "Contact — Abror Abboskhonov",
      description:
        "Contact Abror Abboskhonov about software engineering, frontend systems, full-stack product work, developer tools, and AI applications.",
      path: "/contact",
      markdown: "/contact.md"
    }),
  view: (h) =>
    InfoPage(h, "Contact", "The best way to reach me is by email or Telegram.", [
      h.p.children(
        "Contact me about software engineering roles, focused product work, technical collaboration, or questions about one of my open-source projects. I’m most useful on small teams building frontend-heavy products, full-stack TypeScript applications, developer tools, voice interfaces, or AI-assisted workflows. A helpful first message includes what you are building, the problem you want to solve, the expected scope, and any relevant timeline or technical constraints."
      ),
      h.p.children(
        "Email is the most reliable channel: ",
        A(h, "mailto:abboskhonow@gmail.com", "abboskhonow@gmail.com"),
        ". You can also message me on ",
        A(h, "https://t.me/abboskhonow", "Telegram"),
        ", review my work on ",
        A(h, "https://github.com/abboskhonov", "GitHub"),
        ", or connect through ",
        A(h, "https://www.linkedin.com/in/abboskhonov", "LinkedIn"),
        ". These are my canonical public contact profiles; messages claiming to be me from unrelated accounts should be treated cautiously."
      ),
      h.p.children(
        "I’m based in Tashkent, Uzbekistan, and can collaborate remotely across time zones. Please do not send unsolicited bulk sales messages, credential requests, private customer data, or confidential material in an initial message. For security reports concerning one of my public repositories, identify the affected repository and describe a safe way to reproduce the issue without publishing an active exploit."
      )
    ])
})

export const PrivacyPage = Html.component({ name: "PrivacyPage", model: Schema.Null, message: Schema.Never }).make({
  init: () => null,
  update: ($) => $.model,
  head: () =>
    pageHead({
      title: "Privacy — Abror Abboskhonov",
      description:
        "Privacy information for abboskhonov.uz, including hosting, GitHub activity, theme preferences, external links, and the Allline support widget.",
      path: "/privacy",
      markdown: "/privacy.md"
    }),
  view: (h) =>
    InfoPage(h, "Privacy", "This page explains the limited data involved when you visit abboskhonov.uz.", [
      h.p.children(
        "This is a personal portfolio, not an account-based service. The site does not ask you to create an account, submit payment information, or provide personal details to view its public pages. The interface stores your light or dark theme preference in your browser’s local storage so the choice can persist between visits. That preference stays in your browser unless browser settings, extensions, or synchronization features move it elsewhere."
      ),
      h.p.children(
        "The site is delivered through Cloudflare, which may process standard request information such as IP address, user agent, requested URL, timing, and security signals to serve and protect the website. The activity section requests public contribution information from GitHub on the server and does not require access to a visitor’s GitHub account. Normal infrastructure logs may be retained temporarily for reliability, abuse prevention, and debugging."
      ),
      h.p.children(
        "An Allline customer-support widget is loaded on the site. If you interact with that widget, Allline may process the messages and technical metadata needed to provide the conversation. External links—including GitHub, Telegram, LinkedIn, X, npm, and project websites—are governed by those services’ own privacy practices after you leave this domain. Avoid placing secrets or sensitive personal data into messages. For privacy questions or deletion requests relating to a conversation you sent, email ",
        A(h, "mailto:abboskhonow@gmail.com", "abboskhonow@gmail.com"),
        " with enough context to locate the request."
      ),
      h.p.children("Last updated: September 13, 2026.")
    ])
})

