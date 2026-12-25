import { describe, expect, it } from "vitest";
import { experience } from "@/content/experience";
import { projects } from "@/content/projects";
import { buildDocs } from "@/lib/ask/docs";
import {
  buildGallery,
  exhibitIndexForDoc,
  exhibitIndexForQuery,
  exhibitQueryFor,
  groupRoles,
  type Room,
  roomAt,
  placeIn,
  stopsIn,
  TABS,
  transitionBetween,
  type Vec3,
  wallSlot,
  yearsOf,
} from "@/lib/gallery/exhibits";
import { buildDecor, doorSpan, walkerAt } from "@/lib/gallery/decor";
import { stepCloser } from "@/lib/gallery/look";
import { assessSupport } from "@/lib/gallery/support";

const { rooms, exhibits } = buildGallery();
const roomOf = (id: string) => rooms.find((r) => r.id === id)!;
const inside = (room: Room, [x, , z]: Vec3) => x >= room.x[0] && x <= room.x[1] && z >= room.z[0] && z <= room.z[1];

describe("gallery exhibits", () => {
  it("tours the lobby, every product worked on, every project, then the AI kiosk", () => {
    expect(exhibits[0].kind).toBe("intro");
    expect(exhibits.at(-1)?.kind).toBe("ai");
    expect(exhibits.filter((e) => e.kind === "project")).toHaveLength(projects.length);
    expect(exhibits.filter((e) => e.kind === "work")).toHaveLength(groupRoles(experience).length);
    expect(exhibits.map((e) => e.room).filter((r, i, all) => r !== all[i - 1])).toEqual([
      "lobby",
      "work",
      "projects",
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

  it("hangs exhibits down one wall and back along the other", () => {
    expect([0, 1, 2, 3].map((i) => wallSlot(i, 4))).toEqual([
      { firstWall: true, slot: 0 },
      { firstWall: true, slot: 1 },
      { firstWall: false, slot: 1 },
      { firstWall: false, slot: 0 },
    ]);
    expect(wallSlot(2, 3)).toEqual({ firstWall: false, slot: 1 });
  });

  it("slides along the same wall and fade-cuts across opposite walls or rooms", () => {
    for (let i = 1; i < exhibits.length; i++) {
      const [from, to] = [exhibits[i - 1], exhibits[i]];
      const expected = from.room === to.room && from.rotationY === to.rotationY ? "walk" : "fade";
      expect(transitionBetween(from, to), `${from.id} → ${to.id}`).toBe(expected);
      expect(transitionBetween(to, from), `${to.id} → ${from.id}`).toBe(expected);
    }
    const byId = (id: string) => exhibits.find((e) => e.id === id)!;
    expect(transitionBetween(byId("work-0"), byId("work-1"))).toBe("walk");
    expect(transitionBetween(byId("work-1"), byId("work-2"))).toBe("fade");
    expect(transitionBetween(byId("project-kart-racer-3"), byId("project-bin-day"))).toBe("walk");
    expect(transitionBetween(byId("project-bin-day"), byId("project-post-game-clarity"))).toBe("walk");
    expect(transitionBetween(byId("project-post-game-clarity"), byId("project-twoway"))).toBe("fade");
    expect(transitionBetween(byId("intro"), byId("ai"))).toBe("walk");
  });

  it("puts every stop under exactly one tab, in tour order", () => {
    const all = TABS.flatMap((tab) => stopsIn(exhibits, tab.id));
    expect([...all].sort((a, b) => a - b)).toEqual(exhibits.map((_, i) => i));
    expect(stopsIn(exhibits, "projects")).toHaveLength(projects.length);
    expect(placeIn(exhibits, stopsIn(exhibits, "projects")[1])).toEqual({ tab: "projects", at: 2, of: projects.length });
    expect(placeIn(exhibits, exhibits.length - 1).tab).toBe("ask");
  });

  it("resolves URL ?exhibit queries and falls back to the lobby", () => {
    exhibits.forEach((e, i) => {
      expect(exhibitIndexForQuery(exhibits, exhibitQueryFor(e)), e.id).toBe(i);
      expect(exhibitIndexForQuery(exhibits, e.id), e.id).toBe(i);
    });
    expect(exhibitIndexForQuery(exhibits, "bin-day")).toBe(exhibits.findIndex((e) => e.id === "project-bin-day"));
    expect(exhibitIndexForQuery(exhibits, "kart-racer-3")).toBe(
      exhibits.findIndex((e) => e.id === "project-kart-racer-3"),
    );
    expect(exhibitIndexForQuery(exhibits, "work-0")).toBe(stopsIn(exhibits, "work")[0]);
    expect(exhibitIndexForQuery(exhibits, "work")).toBe(stopsIn(exhibits, "work")[0]);
    expect(exhibitIndexForQuery(exhibits, "projects")).toBe(stopsIn(exhibits, "projects")[0]);
    expect(exhibitIndexForQuery(exhibits, "ask")).toBe(stopsIn(exhibits, "ask")[0]);
    expect(exhibitIndexForQuery(exhibits, "ai")).toBe(stopsIn(exhibits, "ask")[0]);
    expect(exhibitIndexForQuery(exhibits, null)).toBe(0);
    expect(exhibitIndexForQuery(exhibits, "")).toBe(0);
    expect(exhibitIndexForQuery(exhibits, "unknown-slug")).toBe(0);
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

describe("interacting", () => {
  it("steps closer to an exhibit, staying in its room", () => {
    for (const exhibit of exhibits.filter((e) => e.kind === "project" || e.kind === "work")) {
      const near = stepCloser(exhibit.camera.position, exhibit.camera.target);
      const before = Math.hypot(...exhibit.camera.position.map((v, i) => v - exhibit.camera.target[i]));
      const after = Math.hypot(...near.map((v, i) => v - exhibit.camera.target[i]));
      expect(after).toBeLessThan(before);
      expect(inside(roomOf(exhibit.room), near)).toBe(true);
    }
  });
});

describe("room decor", () => {
  const decor = buildDecor(rooms);
  const distToSegment = ([px, pz]: [number, number], [ax, az]: [number, number], [bx, bz]: [number, number]) => {
    const [dx, dz] = [bx - ax, bz - az];
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
  };
  // Every slide the camera can take inside a room, as straight pieces on the floor plan.
  const walks = exhibits.flatMap((from) =>
    exhibits
      .filter((to) => to !== from && to.room === from.room)
      .map((to) => {
        const [fx, , fz] = from.camera.position;
        const [tx, , tz] = to.camera.position;
        return [
          [fx, fz] as [number, number],
          [tx, tz] as [number, number],
        ] as const;
      }),
  );
  const stops = exhibits.map(({ camera: { position: [x, , z] } }) => [x, z] as [number, number]);

  it("keeps people in their room and clear of the camera and the exhibits", () => {
    for (const walker of decor.walkers) {
      for (let t = 0; t < 120; t += 0.5) {
        const { x, z } = walkerAt(walker, t);
        const room = roomAt(rooms, [x, 0, z]);
        expect(room.id).toBe(walker.room);
        expect(inside(room, [x, 0, z])).toBe(true);
        for (const [a, b] of walks) expect(distToSegment([x, z], a, b)).toBeGreaterThan(1.2);
        for (const e of exhibits.filter((e) => e.kind !== "intro")) {
          expect(Math.hypot(x - e.position[0], z - e.position[2]), e.id).toBeGreaterThan(1.5);
        }
      }
    }
  });

  it("keeps plants out of doorways and away from where the camera stands", () => {
    const doors = rooms.flatMap((r) => { const span = doorSpan(r); return span ? [span] : []; });
    for (const plant of decor.plants) {
      expect(Math.abs(plant.z) < 1.5 && doors.some(([a, b]) => plant.x > a - 0.6 && plant.x < b + 0.6)).toBe(false);
      for (const stop of stops) expect(Math.hypot(plant.x - stop[0], plant.z - stop[1])).toBeGreaterThan(1.5);
    }
    expect(decor.windows.length).toBeGreaterThan(0);
    expect(decor.skylights.length).toBeGreaterThan(0);
  });
});
