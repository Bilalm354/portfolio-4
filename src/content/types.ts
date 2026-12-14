export interface Link {
  label: string;
  href: string;
}

export interface Highlight {
  title: string;
  body: string;
}

export interface Project {
  slug: string;
  name: string;
  /** One line shown on cards. */
  tagline: string;
  /** Year range shown on cards, e.g. "2026" or "2024 – now". */
  period: string;
  /** Short paragraph that opens the project page. */
  summary: string;
  /** One concrete result shown on the card, e.g. size, load time or users. Facts only. */
  result?: string;
  stack: string[];
  highlights: Highlight[];
  live?: Link;
  source?: Link;
  /** Hidden from the site until it is ready (e.g. not deployed yet). */
  draft?: boolean;
}

export interface Role {
  title: string;
  company: string;
  product: string;
  period: string;
  points: string[];
}

export interface SkillGroup {
  name: string;
  items: string[];
}
