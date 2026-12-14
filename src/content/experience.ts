import type { Role } from "./types";

export const experience: Role[] = [
  {
    title: "Mobile & Full Stack Engineer",
    company: "Novuna Personal Finance",
    product: "MyNPF loan management app",
    period: "Jan 2026 – now",
    stack: ["React Native", "Expo", "Axe DevTools"],
    figures: [
      { value: "550,000", label: "registered users" },
      { value: "2 million", label: "API requests a month" },
    ],
    symbol: "phone",
    points: [
      "One of three developers building the React Native / Expo app for web, iOS and Android: 550,000 registered users, 80,000 monthly actives and about 2 million API requests a month.",
      "Migrated customer journeys from the legacy Java/Angular app to React Native with Expo API routes; the app store rating rose from 1.9 to 2.5 stars.",
      "Built onboarding and loan-management journeys for a division lending £1.7B+ a year to 1M+ customers, integrating Qualtrics, Global Payments and ClearScore (now Aro).",
      "Added Axe DevTools accessibility (WCAG) checks to CI, wrote release runbooks and ran 2 production releases end to end.",
    ],
  },
  {
    title: "Full Stack Software Engineer",
    company: "Novuna Personal Finance",
    product: "Personal lending platform",
    period: "Jun 2024 – Jan 2026",
    stack: ["AWS EventBridge", "SQS", "Node.js"],
    figures: [
      { value: "225,000+", label: "applications" },
      { value: "100+", label: "production incidents resolved" },
    ],
    symbol: "queue",
    points: [
      "Helped move loan processing from polling to an event-driven design on AWS EventBridge, SQS and Node.js, so applications queue during downstream outages instead of being lost, across portals handling 225,000+ applications and 52,000 paid-out loans.",
      "Subject matter expert for personal lending: resolved 100+ production incidents through root-cause analysis with application and customer support teams.",
      "Planned GDPR data retention (hard and soft deletes) with product, compliance and engineering leads, then built it on AWS EventBridge and SQS.",
      "Mentored and onboarded two developers from junior to mid-level over a year.",
      "Ran 12 production releases, wrote documentation used across development, testing and support, and built Teams alerts for build and deployment status.",
    ],
  },
  {
    title: "UI Developer",
    company: "Novuna Personal Finance",
    product: "Personal lending platform",
    period: "Jun 2022 – Jun 2024",
    stack: ["React", "Redux", "TypeScript", "Jest", "TestCafe"],
    points: [
      "Built reusable React, Redux and TypeScript components for digital lending products, and reviewed pull requests across projects.",
      "Set up the Jest unit and TestCafe end-to-end suites to catch regressions before release.",
      "Turned business requirements into technical plans with product owners, BAs and UX; voted Top Teammate in a department of 30+ engineers.",
    ],
  },
  {
    title: "Software Engineer",
    company: "Wren Kitchens",
    product: "3D/VR kitchen planner",
    period: "Apr 2021 – Jun 2022",
    stack: ["C#", "Unity", "WebSocket"],
    figures: [{ value: "Web ↔ 3D", label: "planner and renderer kept in sync" }],
    symbol: "kitchen",
    points: [
      "Maintained the 3D/VR kitchen design tool in C# and Unity, and built WebSocket channels to keep the web planner and the 3D renderer in sync.",
    ],
  },
  {
    title: "Junior Software Engineer",
    company: "Wren Kitchens",
    product: "3D/VR kitchen planner",
    period: "Feb 2020 – Apr 2021",
    stack: ["TypeScript", "React"],
    points: [
      "Refactored a legacy JavaScript canvas codebase to TypeScript and built React product-selection and checkout journeys.",
    ],
  },
];
