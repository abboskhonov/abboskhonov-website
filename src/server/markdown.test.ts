import { describe, expect, it } from "vitest"
import { projects } from "../data/projects.ts"
import { homepageMarkdown, llmsText, markdownForPath, projectMarkdown } from "./markdown.ts"

describe("agent-readable Markdown", () => {
  it("lists every public project on the homepage", () => {
    const markdown = homepageMarkdown()
    for (const project of projects) expect(markdown).toContain(`/projects/${project.id}`)
    expect(markdown).not.toContain("crm-cognilabs")
  })

  it("serves project Markdown from HTML and .md paths", () => {
    expect(markdownForPath("/projects/whisply")).toBe(projectMarkdown("whisply"))
    expect(markdownForPath("/projects/whisply.md")).toBe(projectMarkdown("whisply"))
    expect(markdownForPath("/projects/not-found")).toBeNull()
  })

  it("serves the page and index paths", () => {
    expect(markdownForPath("/")).toBe(homepageMarkdown())
    expect(markdownForPath("/index.md")).toBe(homepageMarkdown())
    expect(markdownForPath("/about.md")).toContain("# About Abror Abboskhonov")
    expect(markdownForPath("/nope.md")).toBeNull()
  })

  it("gives agents specific when-to-use guidance", () => {
    expect(llmsText()).toContain("## When to use this site")
  })
})
