import { experience } from "@/content/experience";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import { skills } from "@/content/skills";

/** One searchable passage of the site. Ids are stable so evals can name them. */
export interface AskDoc {
  id: string;
  /** Where the passage comes from, e.g. "Kart Racer 3" or "Novuna Personal Finance". */
  source: string;
  title: string;
  text: string;
  href: string;
}

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Ids of a role's passages start with this. The gallery uses it to find the matching exhibit. */
export const roleDocPrefix = (role: { company: string; title: string }) =>
  `role-${slugify(role.company)}-${slugify(role.title)}-`;

/** Ids of a project's passages start with this. */
export const projectDocPrefix = (slug: string) => `project-${slug}-`;

/** Splits the site's content into short passages for retrieval. */
export function buildDocs(): AskDoc[] {
  const docs: AskDoc[] = [];

  docs.push({
    id: "about-intro",
    source: "About",
    title: profile.headline,
    text: profile.intro,
    href: "/",
  });
  profile.about.forEach((paragraph, i) =>
    docs.push({ id: `about-${i}`, source: "About", title: "About me", text: paragraph, href: "/#about" }),
  );

  docs.push({
    id: "education",
    source: "Education",
    title: "Education and certifications",
    text: profile.education.join(". ") + ".",
    href: "/#about",
  });

  for (const role of experience) {
    const roleId = roleDocPrefix(role);
    role.points.forEach((point, i) =>
      docs.push({
        id: `${roleId}${i}`,
        source: role.company,
        title: `${role.title} · ${role.product} (${role.period})`,
        text: point,
        href: "/#experience",
      }),
    );
  }

  for (const project of projects) {
    const base = projectDocPrefix(project.slug).slice(0, -1);
    const href = `/projects/${project.slug}`;
    docs.push({ id: `${base}-summary`, source: project.name, title: project.tagline, text: project.summary, href });
    docs.push({
      id: `${base}-stack`,
      source: project.name,
      title: "Built with",
      text: `${project.name} is built with ${project.stack.join(", ")}.`,
      href,
    });
    project.highlights.forEach((highlight, i) =>
      docs.push({ id: `${base}-h${i}`, source: project.name, title: highlight.title, text: highlight.body, href }),
    );
  }

  for (const group of skills) {
    docs.push({
      id: `skills-${slugify(group.name)}`,
      source: "Skills",
      title: group.name,
      text: `${group.name}: ${group.items.join(", ")}.`,
      href: "/#skills",
    });
  }

  docs.push({
    id: "contact",
    source: "Contact",
    title: "How to get in touch",
    text: `Email ${profile.email}. Looking for a new role: open to full-stack and mobile software engineering jobs. CV at ${profile.siteUrl}${profile.cv}. Code is on GitHub at ${profile.github}; LinkedIn at ${profile.linkedin}.`,
    href: "/#contact",
  });

  return docs;
}

/**
 * The text that gets embedded. The title gives a short passage its context; a project's name does
 * too, but a company or section name ("About", "Skills") only pulls unrelated questions towards it.
 */
export const embeddingText = (doc: AskDoc) =>
  doc.id.startsWith("project-") ? `${doc.source}. ${doc.title}. ${doc.text}` : `${doc.title}. ${doc.text}`;
