import { describe, expect, it } from "vitest";
import { experience } from "@/content/experience";
import { projects } from "@/content/projects";
import { buildDocs } from "@/lib/ask/docs";
import {
  buildGallery,
  exhibitIndexForDoc,
  groupRoles,
  type Room,
  roomAt,
  travelPath,
  type Vec3,
  yearsOf,
} from "@/lib/gallery/exhibits";
import { assessSupport } from "@/lib/gallery/support";

const { rooms, exhibits } = buildGallery();
const roomOf = (id: string) => rooms.find((r) => r.id === id)!;
const inside = (room: Room, [x, , z]: Vec3) => x >= room.x[0] && x <= room.x[1] && z >= room.z[0] && z <= room.z[1];

describe("gallery exhibits", () => {
  it("tours the lobby, every project, every product worked on, then the AI kiosk", () => {
    expect(exhibits[0].kind).toBe("intro");
    expect(exhibits.at(-1)?.kind).toBe("ai");
    expect(exhibits.filter((e) => e.kind === "project")).toHaveLength(projects.length);
    expect(exhibits.filter((e) => e.kind === "work")).toHaveLength(groupRoles(experience).length);
    expect(exhibits.map((e) => e.room).filter((r, i, all) => r !== all[i - 1])).toEqual([
      "lobby",
      "projects",
      "work",
      "lobby",
    ]);
  });

  it("has unique ids", () => {
    expect(new Set(exhibits.map((e) => e.id)).size).toBe(exhibits.length);
  });

  it("keeps every exhibit and its camera inside its own room", () => {
    for (const e of exhibits) {
      const room = roomOf(e.room);
      expect(inside(room, e.position), e.id).toBe(true);
      expect(inside(room, e.camera.position), e.id).toBe(true);
      expect(roomAt(rooms, e.camera.position).id, e.id).toBe(e.room);
    }
  });

  it("walks between rooms only through doorways", () => {
    for (const from of exhibits) {
      for (const to of exhibits) {
        const path = travelPath(rooms, from.camera.position, to.camera.position);
        for (let i = 1; i < path.length; i++) {
          const [a, b] = [path[i - 1], path[i]];
          // A step that crosses the wall line z = 0 must do so straight through a doorway.
          if (Math.sign(a[2]) !== Math.sign(b[2])) {
            expect(a[0], `${from.id} → ${to.id}`).toBe(b[0]);
            const door = rooms.find((r) => r.doorX === a[0]);
            expect(door, `${from.id} → ${to.id}`).toBeDefined();
          }
        }
      }
    }
  });

  it("gives every project a case study and a link to try it", () => {
    for (const e of exhibits.filter((x) => x.kind === "project")) {
      expect(e.links[0].href).toMatch(/^\/projects\//);
      expect(e.links.some((l) => l.external && l.href.startsWith("https://")), e.id).toBe(true);
    }
  });

  it("gives every work exhibit an object and a number wall", () => {
    for (const e of exhibits.filter((x) => x.kind === "work")) {
      expect(e.symbol, e.id).toBeDefined();
      expect(e.figures?.length, e.id).toBeGreaterThan(0);
      expect(e.tags.length, e.id).toBeGreaterThan(0);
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
