import { profile } from "@/content/profile";
import { skills } from "@/content/skills";

export function buildPersonJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.name,
    jobTitle: profile.role,
    url: profile.siteUrl,
    email: `mailto:${profile.email}`,
    description: profile.intro,
    sameAs: [profile.github, profile.linkedin],
    knowsAbout: skills.flatMap((group) => group.items),
    alumniOf: [
      { "@type": "CollegeOrUniversity", name: "University of Leeds" },
      { "@type": "CollegeOrUniversity", name: "University of Sheffield" },
    ],
  };
}
