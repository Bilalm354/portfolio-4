import { describe, expect, it } from "vitest";
import { experience } from "@/content/experience";
import { projects } from "@/content/projects";
import { buildDocs } from "@/lib/ask/docs";
import { buildExhibits, exhibitIndexForDoc, groupRoles, hallEndZ, HALL, yearsOf } from "@/lib/gallery/exhibits";
import { assessSupport } from "@/lib/gallery/support";

const exhibits = buildExhibits();

describe("gallery exhibits", () => {
  it("tours the entrance, every project, every product worked on, then the AI kiosk", () => {
    expect(exhibits[0].kind).toBe("intro");
    expect(exhibits.at(-1)?.kind).toBe("ai");
    expect(exhibits.filter((e) => e.kind === "project")).toHaveLength(projects.length);
    expect(exhibits.filter((e) => e.kind === "work")).toHaveLength(groupRoles(experience).length);
  });

  it("has unique ids and walks steadily down the hall", () => {
    expect(new Set(exhibits.map((e) => e.id)).size).toBe(exhibits.length);
    const zs = exhibits.map((e) => e.camera.position[2]);
    for (let i = 1; i < zs.length; i++) expect(zs[i]).toBeLessThanOrEqual(zs[i - 1] + 0.001);
  });

  it("keeps every exhibit and camera inside the hall", () => {
    const end = hallEndZ(exhibits);
    for (const e of exhibits) {
      for (const [x, , z] of [e.position, e.camera.position]) {
        expect(Math.abs(x), e.id).toBeLessThanOrEqual(HALL.width / 2);
        expect(z, e.id).toBeLessThanOrEqual(HALL.startZ);
        expect(z, e.id).toBeGreaterThan(end);
      }
    }
  });

  it("gives every project a screenshot", () => {
    for (const e of exhibits.filter((x) => x.kind === "project")) expect(e.image).toMatch(/^\/gallery\/.+\.webp$/);
  });

  it("finds the exhibit for every project and work answer from Ask", () => {
    for (const doc of buildDocs().filter((d) => d.id.startsWith("project-") || d.id.startsWith("role-"))) {
      expect(exhibitIndexForDoc(exhibits, doc.id), doc.id).toBeGreaterThan(0);
    }
    expect(exhibitIndexForDoc(exhibits, "contact")).toBe(-1);
  });

  it("shows year ranges", () => {
    expect(yearsOf([{ title: "", company: "", product: "", period: "Jun 2022 – Jun 2024", points: [] }])).toBe(
      "2022 – 2024",
    );
    expect(yearsOf([{ title: "", company: "", product: "", period: "Jan 2026 – now", points: [] }])).toBe("2026 – now");
  });
});

describe("gallery support", () => {
  it("offers only the regular site without WebGL", () => {
    expect(assessSupport({ webgl: false, reducedMotion: false }).level).toBe("none");
  });

  it("warns on reduced motion or a low-end device", () => {
    expect(assessSupport({ webgl: true, reducedMotion: true }).level).toBe("limited");
    expect(assessSupport({ webgl: true, reducedMotion: false, deviceMemory: 2 }).level).toBe("limited");
    expect(assessSupport({ webgl: true, reducedMotion: false, cores: 2 }).level).toBe("limited");
  });

  it("opens straight away on a capable device", () => {
    expect(assessSupport({ webgl: true, reducedMotion: false, deviceMemory: 8, cores: 8 }).level).toBe("ok");
  });
});
