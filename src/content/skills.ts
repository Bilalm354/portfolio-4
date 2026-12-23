import type { SkillGroup } from "./types";

export const skills: SkillGroup[] = [
  {
    name: "Frontend & mobile",
    items: ["TypeScript", "React", "React Native", "Expo / EAS", "Next.js", "Redux", "Tailwind CSS", "three.js", "Accessibility (WCAG)"],
  },
  {
    name: "Backend, cloud & databases",
    items: ["Node.js", "Express", "REST", "GraphQL", "AWS (CDK, Lambda, S3)", "EventBridge & SQS", "Serverless", "PostgreSQL", "C#"],
  },
  {
    name: "Quality & delivery",
    items: ["Jest / Vitest", "Playwright", "TestCafe", "GitHub Actions", "Bitbucket Pipelines", "Docker", "Splunk", "Release management", "Incident response"],
  },
  {
    name: "AI-assisted development",
    items: ["Claude Code", "GitHub Copilot", "Google Antigravity", "AGENTS.md / CLAUDE.md", "Agent plans & hand-offs", "LLM APIs (OpenAI, Gemini)", "In-browser models"],
  },
];
