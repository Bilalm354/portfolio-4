export const profile = {
  name: "Bilal Minhas",
  role: "Full-Stack & Mobile Software Engineer",
  location: "Remote, UK",
  email: "bilalm354@gmail.com",
  github: "https://github.com/bilalm354",
  linkedin: "https://www.linkedin.com/in/bilal-minhas-29380b168",
  siteUrl: "https://www.bilalminhas.com",
  /** Short path on this site; next.config.ts redirects it to the PDF export of the CV Google Doc. */
  cv: "/cv",
  cvPdf: "https://docs.google.com/document/d/1FHzaHQE2R8jK0bv6rl2TZqD8Hq2swN-KYv-3TuFMG74/export?format=pdf",
  headline: "I build reliable web and mobile apps with coding agents",
  intro:
    "I've spent six years building web and mobile apps with TypeScript, React, React Native and AWS, mostly in fintech. At the moment I'm one of three developers on the MyNPF loan management app at Novuna Personal Finance. I like working closely with product and support teams, and I use agentic development with Claude Code and GitHub Copilot day to day.",
  stats: [
    { value: "6 years", label: "production web and mobile" },
    { value: "550,000", label: "registered app users" },
    { value: "£1.7B+", label: "annual lending division" },
  ],
  about: [
    "I started in mechanical engineering, taught myself web development through FreeCodeCamp, and moved into software at Wren Kitchens, working on a 3D and VR kitchen planner. Since 2022 I have been at Novuna Personal Finance, growing from UI developer to subject matter expert for personal lending and now one of three developers on the MyNPF app.",
    "How I work with coding agents: I write the plan and the AGENTS.md project instructions, split the work into small tasks with hand-off notes, and let CI check each change with lint, types, tests and evals. The agents do much of the typing; I make the decisions and review the result.",
    "I enjoy the quieter parts of the job too: good tests, calm releases, and documentation that helps the support team.",
  ],
  education: [
    "MSc Engineering, Technology and Business Management, University of Leeds (2019)",
    "BEng Mechanical Engineering, University of Sheffield (2018)",
    "AWS Certified Cloud Practitioner (2022)",
    "Full Stack Web Development, FreeCodeCamp (2020)",
  ],
} as const;
