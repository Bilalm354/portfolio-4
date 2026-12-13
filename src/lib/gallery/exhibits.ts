import { experience } from "@/content/experience";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import type { Role } from "@/content/types";
import { projectDocPrefix, roleDocPrefix } from "@/lib/ask/docs";

export type Vec3 = [number, number, number];

export type ExhibitKind = "intro" | "project" | "work" | "ai";

export interface Exhibit {
  id: string;
  kind: ExhibitKind;
  /** Small label above the title, e.g. "Project" or "2022 – 2026". */
  eyebrow: string;
  title: string;
  subtitle: string;
  /** Plaque text: short paragraphs. */
  body: string[];
  tags: string[];
  /** Screenshot shown on a project's screen. */
  image?: string;
  link?: { label: string; href: string };
  /** Where the exhibit stands, and which way it faces (radians about the y axis). */
  position: Vec3;
  rotationY: number;
  /** Where the camera stops to look at it. */
  camera: { position: Vec3; target: Vec3 };
  /** Ask passages whose id starts with one of these belong to this exhibit. */
  askPrefixes: string[];
}

/** The hall runs from the entrance at +z towards -z. */
export const HALL = { width: 10, height: 4.2, startZ: 6 } as const;

const EYE = 1.6;
const WALL_X = HALL.width / 2 - 0.08;
const PROJECT_SPACING = 7.5;
const WORK_SPACING = 6;

function introExhibit(): Exhibit {
  return {
    id: "intro",
    kind: "intro",
    eyebrow: "Gallery",
    title: profile.name,
    subtitle: profile.role,
    body: [profile.headline, "Walk through with the arrows, swipe, or click an exhibit."],
    tags: [],
    position: [0, 0, 4],
    rotationY: 0,
    camera: { position: [0, 1.75, 5], target: [0, 1.4, -12] },
    askPrefixes: ["about-"],
  };
}

function projectExhibits(): Exhibit[] {
  return projects.map((project, i) => {
    const left = i % 2 === 0;
    const z = -3 - Math.floor(i / 2) * PROJECT_SPACING;
    const x = left ? -WALL_X : WALL_X;
    return {
      id: `project-${project.slug}`,
      kind: "project",
      eyebrow: `Project · ${project.period}`,
      title: project.name,
      subtitle: project.tagline,
      body: [project.summary],
      tags: project.stack.slice(0, 5),
      image: `/gallery/${project.slug}.webp`,
      link: { label: "Read the case study", href: `/projects/${project.slug}` },
      position: [x, 0, z],
      rotationY: left ? Math.PI / 2 : -Math.PI / 2,
      camera: { position: [left ? -0.6 : 0.6, EYE, z], target: [x, EYE + 0.15, z] },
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

function workExhibits(firstZ: number): Exhibit[] {
  return groupRoles(experience).map((roles, i) => {
    const [latest] = roles;
    const left = i % 2 === 1;
    const x = left ? -2.2 : 2.2;
    const z = firstZ - i * WORK_SPACING;
    return {
      id: `work-${i}`,
      kind: "work",
      eyebrow: `Work · ${yearsOf(roles)}`,
      title: latest.product,
      // Oldest title first, so a promotion reads left to right.
      subtitle: `${latest.company} · ${roles
        .map((r) => r.title)
        .reverse()
        .join(" → ")}`,
      body: roles.flatMap((r) => r.points).slice(0, 3),
      tags: [],
      position: [x, 0, z],
      rotationY: 0,
      camera: { position: [x * 0.35, 1.75, z + 3.1], target: [x, 1.05, z] },
      askPrefixes: roles.map(roleDocPrefix),
    };
  });
}

function aiExhibit(z: number): Exhibit {
  return {
    id: "ai",
    kind: "ai",
    eyebrow: "AI kiosk",
    title: "Ask about my work",
    subtitle: "A small AI model that runs on your device",
    body: [
      "Questions are answered by semantic search over this site, computed in your browser. Nothing is sent to a server, and it costs nothing to run.",
    ],
    tags: ["transformers.js", "Embeddings", "Evals in CI"],
    link: { label: "How this site works", href: "/how-it-works" },
    position: [0, 0, z],
    rotationY: 0,
    camera: { position: [0, EYE, z + 3.4], target: [0, 1.45, z] },
    askPrefixes: ["skills-ai"],
  };
}

/** Every stop on the tour, in order: entrance, projects, work, then the AI kiosk. */
export function buildExhibits(): Exhibit[] {
  const projectStops = projectExhibits();
  const lastProjectZ = Math.min(0, ...projectStops.map((e) => e.position[2]));
  const workStops = workExhibits(lastProjectZ - 6.5);
  const lastWorkZ = Math.min(lastProjectZ, ...workStops.map((e) => e.position[2]));
  return [introExhibit(), ...projectStops, ...workStops, aiExhibit(lastWorkZ - 6.5)];
}

/** The far end of the hall, just behind the last exhibit. */
export const hallEndZ = (exhibits: Exhibit[]) => Math.min(...exhibits.map((e) => e.position[2])) - 2.5;

/** The exhibit an Ask answer comes from, if it has one. */
export function exhibitIndexForDoc(exhibits: Exhibit[], docId: string): number {
  return exhibits.findIndex((exhibit) => exhibit.askPrefixes.some((prefix) => docId.startsWith(prefix)));
}
