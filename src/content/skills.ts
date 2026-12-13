import type { SkillGroup } from "./types";

export const skills: SkillGroup[] = [
  {
    name: "Frontend & mobile",
    items: ["TypeScript", "React", "React Native", "Expo", "Next.js", "Redux", "three.js", "Accessibility (WCAG)"],
  },
  {
    name: "Backend & cloud",
    items: ["Node.js", "AWS (EventBridge, SQS, Lambda, CDK)", "PostgreSQL", "GraphQL", "Serverless", "C#"],
  },
  {
    name: "Quality & delivery",
    items: ["Vitest / Jest", "Playwright", "GitHub Actions", "Docker", "Release runbooks", "Incident response"],
  },
  {
    name: "AI",
    items: ["LLM APIs (Gemini, OpenAI)", "Prompt and data design", "AI-assisted delivery (Claude Code)", "In-browser models"],
  },
];
