import { experience } from "@/content/experience";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import type { Figure, Role } from "@/content/types";
import { projectDocPrefix, roleDocPrefix } from "@/lib/ask/docs";

export type Vec3 = [number, number, number];

export type ExhibitKind = "intro" | "project" | "work" | "ai";
export type RoomId = "lobby" | "projects" | "work";

export interface ExhibitLink {
  label: string;
  href: string;
  /** Opens another site in a new tab. */
  external?: boolean;
}

export interface Exhibit {
  id: string;
  kind: ExhibitKind;
  room: RoomId;
  /** Small label above the title, e.g. "Project" or "2022 – 2026". */
  eyebrow: string;
  title: string;
  subtitle: string;
  /** Plaque text: short paragraphs. */
  body: string[];
  tags: string[];
  /** Screenshot shown on a project's screen. */
  image?: string;
  links: ExhibitLink[];
  /** Work only: the number wall and the object on the plinth. */
  figures?: Figure[];
  symbol?: Role["symbol"];
  /** Where the exhibit stands, and which way it faces (radians about the y axis). */
  position: Vec3;
  rotationY: number;
  /** Where the camera stops to look at it. */
  camera: { position: Vec3; target: Vec3 };
  /** Ask passages whose id starts with one of these belong to this exhibit. */
  askPrefixes: string[];
}

/**
 * Rooms are boxes on the floor plan. The lobby is at the front (+z); the Projects and Work rooms
 * sit behind it, side by side (Work on the left), each reached through one doorway in the lobby's back wall (z = 0).
 */
export interface Room {
  id: RoomId;
  name: string;
  x: [number, number];
  z: [number, number];
  /** The centre of this room's doorway on the z = 0 wall; the lobby has none of its own. */
  doorX?: number;
}

export interface Gallery {
  rooms: Room[];
  exhibits: Exhibit[];
}

export const WALL_HEIGHT = 6;
export const DOOR = { width: 3.2, height: 3.8 } as const;

/** The height of the centre of a project's framed screenshot. */
export const FRAME_Y = 1.9;
const ROOM_WIDTH = 13;
const LOBBY_DEPTH = 15;
const WALL_INSET = 0.08;
const PROJECT_SPACING = 8;
const WORK_SPACING = 6;
/** How far the camera stands from the wall it looks at, in metres. */
const PROJECT_VIEW = 4.4;
const WORK_VIEW = 7.2;
/** How far from the doorway wall the first exhibit hangs. */
const FIRST_STOP = 5;

/**
 * Where the i-th of n exhibits hangs: down the first wall (away from the door), then back along
 * the other. Neighbours on the tour then share a wall, so moving between them is a short slide
 * with no turn, and only the one turn across the room needs a fade.
 */
export function wallSlot(i: number, n: number): { firstWall: boolean; slot: number } {
  const perWall = Math.ceil(n / 2);
  return i < perWall ? { firstWall: true, slot: i } : { firstWall: false, slot: 2 * perWall - 1 - i };
}

function introExhibit(): Exhibit {
  return {
    id: "intro",
    kind: "intro",
    room: "lobby",
    eyebrow: "Gallery",
    title: profile.name,
    subtitle: profile.role,
    body: [profile.headline, "Pick a room from the tabs at the top, or step through with the arrows. Click anything in the rooms to go to it."],
    tags: [],
    links: [],
    position: [0, 0, LOBBY_DEPTH - 1],
    rotationY: 0,
    camera: { position: [0, 1.75, LOBBY_DEPTH - 0.6], target: [0, 1.7, 0] },
    askPrefixes: ["about-"],
  };
}

/** A side room's tour starts down its outer wall: the left one for the room on the left. */
const startsLeft = (room: Room) => room.x[0] < 0;

function projectExhibits(room: Room): Exhibit[] {
  return projects.map((project, i) => {
    const { firstWall, slot } = wallSlot(i, projects.length);
    const left = firstWall === startsLeft(room);
    const z = -FIRST_STOP - slot * PROJECT_SPACING;
    const x = left ? room.x[0] + WALL_INSET : room.x[1] - WALL_INSET;
    const links: ExhibitLink[] = [{ label: "Read the case study", href: `/projects/${project.slug}` }];
    if (project.live) links.push({ ...project.live, external: true });
    return {
      id: `project-${project.slug}`,
      kind: "project",
      room: "projects",
      eyebrow: `Project · ${project.period}`,
      title: project.name,
      subtitle: project.tagline,
      body: [project.summary],
      tags: project.stack.slice(0, 5),
      image: `/gallery/${project.slug}.webp`,
      links,
      position: [x, 0, z],
      rotationY: left ? Math.PI / 2 : -Math.PI / 2,
      // Level with the frame's centre, so it is seen square-on.
      camera: { position: [x + (left ? PROJECT_VIEW : -PROJECT_VIEW), FRAME_Y, z], target: [x, FRAME_Y, z] },
      askPrefixes: [projectDocPrefix(project.slug)],
    };
  });
}

/** Roles on the same product (e.g. two titles on one platform) share an exhibit. */
export function groupRoles(roles: Role[]): Role[][] {
  const groups = new Map<string, Role[]>();
  for (const role of roles) {
    const key = `${role.company}|${role.product}`;
    groups.set(key, [...(groups.get(key) ?? []), role]);
  }
  return [...groups.values()];
}

/** "2022 – 2026" or "2026 – now" across a group of roles. */
export function yearsOf(roles: Role[]): string {
  const years = roles.flatMap((r) => r.period.match(/\d{4}/g) ?? []).map(Number);
  const end = roles.some((r) => /now/.test(r.period)) ? "now" : String(Math.max(...years));
  return `${Math.min(...years)} – ${end}`;
}

function workExhibits(room: Room): Exhibit[] {
  const groups = groupRoles(experience);
  return groups.map((roles, i) => {
    const [latest] = roles;
    const { firstWall, slot } = wallSlot(i, groups.length);
    const right = firstWall !== startsLeft(room);
    const wallX = right ? room.x[1] : room.x[0];
    const facing = right ? -1 : 1;
    const plinthX = wallX + facing * 1.9;
    const z = -FIRST_STOP - slot * WORK_SPACING;
    return {
      id: `work-${i}`,
      kind: "work",
      room: "work",
      eyebrow: `Work · ${yearsOf(roles)}`,
      title: latest.product,
      // Oldest title first, so a promotion reads left to right.
      subtitle: `${latest.company} · ${roles
        .map((r) => r.title)
        .reverse()
        .join(" → ")}`,
      body: roles.flatMap((r) => r.points).slice(0, 3),
      tags: [...new Set(roles.flatMap((r) => r.stack ?? []))],
      links: [],
      figures: roles.flatMap((r) => r.figures ?? []),
      symbol: roles.find((r) => r.symbol)?.symbol,
      position: [plinthX, 0, z],
      rotationY: right ? -Math.PI / 2 : Math.PI / 2,
      camera: {
        // Between the object on the plinth and the figures on the wall behind it.
        position: [wallX + facing * WORK_VIEW, 1.95, z],
        target: [wallX + facing * 0.9, 1.85, z],
      },
      askPrefixes: roles.map(roleDocPrefix),
    };
  });
}

function aiExhibit(): Exhibit {
  return {
    id: "ai",
    kind: "ai",
    room: "lobby",
    eyebrow: "AI kiosk",
    title: "Ask about my work",
    subtitle: "A small AI model that runs on your device",
    body: [
      "Questions are answered by semantic search over this site, computed in your browser. Nothing is sent to a server, and it costs nothing to run.",
    ],
    tags: ["transformers.js", "Embeddings", "Evals in CI"],
    links: [{ label: "How this site works", href: "/how-it-works" }],
    position: [0, 0, 1.1],
    rotationY: 0,
    camera: { position: [0, 1.75, 6.4], target: [0, 1.55, 1.1] },
    askPrefixes: ["skills-ai"],
  };
}

const depthFor = (stops: number, spacing: number) => FIRST_STOP + Math.max(0, stops - 1) * spacing + 5;

/**
 * The whole gallery: rooms, then every stop on the tour (lobby, Work room, Projects room, back to
 * the kiosk). Professional work comes first, so the Work room is on the left.
 */
export function buildGallery(): Gallery {
  const workRoom: Room = {
    id: "work",
    name: "Work",
    x: [-ROOM_WIDTH, 0],
    z: [-depthFor(Math.ceil(groupRoles(experience).length / 2), WORK_SPACING), 0],
    doorX: -ROOM_WIDTH / 2,
  };
  const projectsRoom: Room = {
    id: "projects",
    name: "Projects",
    x: [0, ROOM_WIDTH],
    z: [-depthFor(Math.ceil(projects.length / 2), PROJECT_SPACING), 0],
    doorX: ROOM_WIDTH / 2,
  };
  const lobby: Room = { id: "lobby", name: "Lobby", x: [-ROOM_WIDTH, ROOM_WIDTH], z: [0, LOBBY_DEPTH] };
  return {
    rooms: [lobby, workRoom, projectsRoom],
    exhibits: [introExhibit(), ...workExhibits(workRoom), ...projectExhibits(projectsRoom), aiExhibit()],
  };
}

export const buildExhibits = () => buildGallery().exhibits;

/** The room a point on the floor plan is in. Doorways count as the lobby. */
export function roomAt(rooms: Room[], [x, , z]: Vec3): Room {
  return (
    rooms.find((r) => r.id !== "lobby" && x >= r.x[0] && x <= r.x[1] && z >= r.z[0] && z < -0.01) ??
    rooms.find((r) => r.id === "lobby")!
  );
}

/** Keeps a camera position inside a room, clear of its walls. */
export function clampToRoom(room: Room, [x, y, z]: Vec3, margin = 0.35): Vec3 {
  const clamp = (v: number, [lo, hi]: [number, number]) => Math.max(lo + margin, Math.min(hi - margin, v));
  return [clamp(x, room.x), y, clamp(z, room.z)];
}

/** How far inside a room, and out into the lobby, the walk passes through a doorway, in metres. */
const DOOR_STEP = { inside: 1.6, outside: 2.6 };

/** How far the camera turns between two stops, in radians, looking across the floor. */
export function turnBetween(from: Exhibit, to: Exhibit): number {
  const heading = ({ camera }: Exhibit) =>
    Math.atan2(camera.target[0] - camera.position[0], camera.target[2] - camera.position[2]);
  const d = Math.abs(heading(from) - heading(to)) % (2 * Math.PI);
  return d > Math.PI ? 2 * Math.PI - d : d;
}

/**
 * The points a walk from `start` (in room `fromRoom`) to `end` (in `toRoom`) passes through:
 * straight across a room, or out through one doorway, across the lobby and in through another.
 * Waypoints right next to the start are dropped, so a walk that is interrupted carries on smoothly.
 */
export function walkPath(rooms: Room[], fromRoom: RoomId, toRoom: RoomId, start: Vec3, end: Vec3): Vec3[] {
  const room = (id: RoomId) => rooms.find((r) => r.id === id)!;
  const through = (id: RoomId, leaving: boolean): Vec3[] => {
    const x = room(id).doorX!;
    const y = (start[1] + end[1]) / 2;
    const inside: Vec3 = [x, y, -DOOR_STEP.inside];
    const outside: Vec3 = [x, y, DOOR_STEP.outside];
    return leaving ? [inside, outside] : [outside, inside];
  };
  const middle: Vec3[] = [];
  if (fromRoom !== toRoom) {
    if (fromRoom !== "lobby") middle.push(...through(fromRoom, true));
    if (toRoom !== "lobby") middle.push(...through(toRoom, false));
  }
  const near = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]) < 0.8;
  return [start, ...middle.filter((p) => !near(p, start) && !near(p, end)), end];
}

export const pathLength = (points: Vec3[]) =>
  points.slice(1).reduce((sum, p, i) => sum + Math.hypot(...(p.map((v, k) => v - points[i][k]) as Vec3)), 0);

/** Each walk between two stops: the route its camera takes. */
export const walkBetween = (rooms: Room[], from: Exhibit, to: Exhibit) =>
  walkPath(rooms, from.room, to.room, from.camera.position, to.camera.position);

export type Transition = "walk" | "fade";

/**
 * Moves inside a room slide, so you see where you have moved to. Changing room is a quick
 * fade-cut: the owner found long walks through doorways uncomfortable.
 */
export function transitionBetween(from: Exhibit, to: Exhibit): Transition {
  return from.room === to.room ? "walk" : "fade";
}

/** The tabs along the top: the three rooms, plus the AI kiosk (which stands in the lobby). */
export type Tab = "lobby" | "projects" | "work" | "ask";
export const TABS: { id: Tab; label: string }[] = [
  { id: "lobby", label: "Lobby" },
  { id: "work", label: "Work" },
  { id: "projects", label: "Projects" },
  { id: "ask", label: "Ask" },
];

export const tabOf = (exhibit: Exhibit): Tab => (exhibit.kind === "ai" ? "ask" : exhibit.room);

/** The stops under a tab, as indexes into `exhibits`. */
export const stopsIn = (exhibits: Exhibit[], tab: Tab) =>
  exhibits.flatMap((exhibit, index) => (tabOf(exhibit) === tab ? [index] : []));

/** Where you are within a tab, e.g. { at: 1, of: 4 } for the first of four projects. */
export function placeIn(exhibits: Exhibit[], index: number): { tab: Tab; at: number; of: number } {
  const tab = tabOf(exhibits[index]);
  const stops = stopsIn(exhibits, tab);
  return { tab, at: stops.indexOf(index) + 1, of: stops.length };
}

/** The exhibit an Ask answer comes from, if it has one. */
export function exhibitIndexForDoc(exhibits: Exhibit[], docId: string): number {
  return exhibits.findIndex((exhibit) => exhibit.askPrefixes.some((prefix) => docId.startsWith(prefix)));
}
