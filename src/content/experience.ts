import type { Role } from "./types";

export const experience: Role[] = [
  {
    title: "Mobile & Full Stack Engineer",
    company: "Novuna Personal Finance",
    product: "MyNPF loan management app",
    period: "Jan 2026 – now",
    points: [
      "Architected the React Native / Expo app for web, iOS and Android: 550,000 registered users, 80,000 monthly actives, about 2 million API requests a month.",
      "Led the migration from a legacy Java/Angular app that sat at 1.9 stars in the app stores.",
      "Built onboarding and loan-management journeys for a division lending £1.7B+ a year, integrating Qualtrics, Global Payments and ClearScore (now Aro).",
      "Put Axe accessibility checks into CI and ran 14 production releases across 5 connected systems with zero downtime.",
    ],
  },
  {
    title: "Full Stack Software Engineer",
    company: "Novuna Personal Finance",
    product: "Personal lending platform",
    period: "Jun 2024 – Jan 2026",
    points: [
      "Moved loan processing from polling to an event-driven design on AWS EventBridge and SQS queues: over 40% less database load, and no lost applications during downstream outages.",
      "Subject matter expert for personal lending: resolved 100+ production incidents with root-cause fixes.",
      "Led the design and sign-off of GDPR-compliant data retention across product, compliance and engineering.",
      "Mentored two developers from junior to mid-level over a year.",
    ],
  },
  {
    title: "UI Developer",
    company: "Novuna Personal Finance",
    product: "Personal lending platform",
    period: "Jun 2022 – Jun 2024",
    points: [
      "Built reusable React, Redux and TypeScript components for the lending journeys.",
      "Set up the Jest unit and TestCafe end-to-end suites.",
      "Voted Top Teammate in a department of 30+ engineers.",
    ],
  },
  {
    title: "Software Engineer",
    company: "Wren Kitchens",
    product: "3D/VR kitchen planner",
    period: "Feb 2020 – Jun 2022",
    points: [
      "Kept the web planner and the Unity 3D/VR renderer in sync over WebSockets.",
      "Refactored a legacy JavaScript canvas codebase to TypeScript and built React product-selection and checkout journeys.",
    ],
  },
];
