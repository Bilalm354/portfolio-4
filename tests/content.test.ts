import { describe, expect, it } from "vitest";
import { experience } from "@/content/experience";
import { profile } from "@/content/profile";
import { getProject, projects } from "@/content/projects";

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

  it("keeps drafts off the site", () => {
    expect(getProject("ai-print-shop")).toBeUndefined();
  });

  it("keeps cards short enough to scan", () => {
    for (const project of projects) expect(project.tagline.length, project.slug).toBeLessThanOrEqual(90);
  });

  it("lists experience newest first", () => {
    expect(experience[0].period).toMatch(/now/);
  });

  it("never shows a phone number", () => {
    const everything = JSON.stringify({ profile, projects, experience });
    expect(everything).not.toMatch(/\+?44\s?7\d{3}|07\d{3}\s?\d{6}/);
  });
});
