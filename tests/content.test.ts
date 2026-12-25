import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { experience } from "@/content/experience";
import { profile } from "@/content/profile";
import { getProject, projectImage, projects } from "@/content/projects";
import { buildPersonJsonLd } from "@/lib/jsonld";

describe("content", () => {
  it("has unique, URL-safe project slugs", () => {
    const slugs = projects.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("gives every published project a live link, a stack and highlights", () => {
    for (const project of projects) {
      expect(project.live?.href, project.slug).toMatch(/^https:\/\//);
      expect(project.stack.length, project.slug).toBeGreaterThan(0);
      expect(project.highlights.length, project.slug).toBeGreaterThan(0);
    }
  });

  it("gives every published project a screenshot on disk", () => {
    for (const project of projects) {
      const file = path.join(process.cwd(), "public", projectImage(project.slug));
      expect(existsSync(file), file).toBe(true);
    }
  });

  it("keeps drafts off the site", () => {
    expect(projects.filter((project) => project.draft)).toEqual([]);
    expect(getProject("no-such-project")).toBeUndefined();
  });

  it("keeps cards short enough to scan", () => {
    for (const project of projects) expect(project.tagline.length, project.slug).toBeLessThanOrEqual(90);
  });

  it("lists experience newest first", () => {
    expect(experience[0].period).toMatch(/now/);
  });

  it("only puts figures and tools in the gallery that the role's own points mention", () => {
    for (const role of experience) {
      const text = role.points.join(" ").toLowerCase();
      for (const figure of role.figures ?? []) {
        if (/^\d/.test(figure.value)) expect(text, role.title).toContain(figure.value.toLowerCase());
      }
      for (const tool of role.stack ?? []) expect(text, role.title).toContain(tool.toLowerCase());
    }
  });

  it("never shows a phone number", () => {
    const everything = JSON.stringify({ profile, projects, experience });
    expect(everything).not.toMatch(/\+?44\s?7\d{3}|07\d{3}\s?\d{6}/);
  });

  it("builds valid Person JSON-LD without phone numbers", () => {
    const jsonLd = buildPersonJsonLd();
    expect(jsonLd["@context"]).toBe("https://schema.org");
    expect(jsonLd["@type"]).toBe("Person");
    expect(jsonLd.name).toBe(profile.name);
    expect(jsonLd.url).toBe(profile.siteUrl);
    expect(jsonLd.sameAs).toEqual([profile.github, profile.linkedin]);
    expect(jsonLd.knowsAbout.length).toBeGreaterThan(0);
    expect(JSON.stringify(jsonLd)).not.toMatch(/\+?44\s?7\d{3}|07\d{3}\s?\d{6}/);
  });
});
