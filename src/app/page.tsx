import Image from "next/image";
import Link from "next/link";
import { experience } from "@/content/experience";
import { profile } from "@/content/profile";
import { projectImage, projects } from "@/content/projects";
import { skills } from "@/content/skills";
import type { Role } from "@/content/types";
import Ask from "@/components/Ask";
import { projectResult } from "@/lib/council-count";
import { buildPersonJsonLd } from "@/lib/jsonld";
import styles from "./home.module.css";

/** Consecutive roles at the same company, so each company is shown once. */
const companies = experience.reduce<{ company: string; roles: Role[] }[]>((groups, role) => {
  const last = groups.at(-1);
  if (last?.company === role.company) last.roles.push(role);
  else groups.push({ company: role.company, roles: [role] });
  return groups;
}, []);

/** "Jun 2022 – now" from the oldest role's start and the newest role's end. */
const span = (roles: Role[]) => `${roles.at(-1)!.period.split(" – ")[0]} – ${roles[0].period.split(" – ")[1]}`;

export default async function Home() {
  const personJsonLd = buildPersonJsonLd();
  const cards = await Promise.all(projects.map(async (project) => ({ ...project, result: await projectResult(project) })));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c") }}
      />
      <section className={`container ${styles.hero} fade-in`} aria-labelledby="hero-title">
        <p className="eyebrow">
          {profile.role} · {profile.location}
        </p>
        <h1 id="hero-title" className={styles.headline}>
          {profile.headline}
        </h1>
        <p className={styles.intro}>{profile.intro}</p>
        <ul className={styles.stats} aria-label="Key numbers">
          {profile.stats.map((stat) => (
            <li key={stat.label} className={styles.stat}>
              <span className={styles.statValue}>{stat.value}</span>
              <span className={styles.statLabel}>{stat.label}</span>
            </li>
          ))}
        </ul>
        <div className="actions">
          <a className="button primary" href={`mailto:${profile.email}`}>
            Get in touch
          </a>
          <a className="button" href={profile.cv}>
            CV
          </a>
          <a className="button" href={profile.github}>
            GitHub
          </a>
          <a className="button" href={profile.linkedin}>
            LinkedIn
          </a>
        </div>
        <p className={styles.galleryLink}>
          <Link href="/gallery">Or walk through my work in a 3D gallery →</Link>
        </p>
      </section>

      <section className={`container ${styles.section}`} aria-label="Ask about my work">
        <Ask />
      </section>

      <section id="experience" className={`container ${styles.section}`} aria-labelledby="experience-title">
        <div className={styles.sectionHead}>
          <h2 id="experience-title">Experience</h2>
          <p className="muted">Six years of production software.</p>
        </div>
        <ol className={styles.timeline}>
          {companies.map(({ company, roles }) => (
            <li key={company + roles[0].period} className={styles.company}>
              <div className={styles.companyHead}>
                <h3 className={styles.companyName}>{company}</h3>
                <p className={styles.period}>{span(roles)}</p>
              </div>
              <ol className={styles.roles}>
                {roles.map((role) => (
                  <li key={role.period} className={styles.role}>
                    <h4 className={styles.roleTitle}>{role.title}</h4>
                    <p className={styles.roleMeta}>
                      {role.product} · <span className={styles.period}>{role.period}</span>
                    </p>
                    <ul className={styles.points}>
                      {role.points.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                    {role.stack && role.stack.length > 0 && (
                      <ul className={`tags ${styles.roleTags}`} aria-label="Tech stack">
                        {role.stack.map((tech) => (
                          <li key={tech}>{tech}</li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ol>
      </section>

      <section id="projects" className={`container ${styles.section}`} aria-labelledby="projects-title">
        <div className={styles.sectionHead}>
          <h2 id="projects-title">Projects</h2>
          <p className="muted">Things I built in my own time. All of them are live.</p>
        </div>
        <ul className={styles.projectGrid}>
          {cards.map((project) => (
            <li key={project.slug} className={styles.projectCard}>
              <div className={styles.thumb}>
                <Image
                  src={projectImage(project.slug)}
                  alt={`${project.name} screenshot`}
                  width={1280}
                  height={800}
                  sizes="(max-width: 52rem) 100vw, 480px"
                  className={styles.thumbImg}
                />
              </div>
              <p className={styles.period}>{project.period}</p>
              <h3>
                <Link href={`/projects/${project.slug}`} className={styles.cardLink}>
                  {project.name}
                </Link>
              </h3>
              <p className={styles.tagline}>{project.tagline}</p>
              {project.result && <p className={styles.result}>{project.result}</p>}
              <ul className={`tags ${styles.cardTags}`} aria-label="Tech stack">
                {project.stack.slice(0, 4).map((tech) => (
                  <li key={tech}>{tech}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </section>

      <section id="skills" className={`container ${styles.section}`} aria-labelledby="skills-title">
        <div className={styles.sectionHead}>
          <h2 id="skills-title">Skills</h2>
        </div>
        <ul className={styles.skillGrid}>
          {skills.map((group) => (
            <li key={group.name} className={styles.skillGroup}>
              <h3>{group.name}</h3>
              <ul className="tags">
                {group.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </section>

      <section id="about" className={`container ${styles.section}`} aria-labelledby="about-title">
        <div className={styles.sectionHead}>
          <h2 id="about-title">About</h2>
        </div>
        <div className={styles.about}>
          <div className={styles.prose}>
            {profile.about.map((paragraph) => (
              <p key={paragraph}>
                {paragraph}
                {paragraph.startsWith("How I work with coding agents:") && (
                  <>
                    {" "}
                    <Link href="/how-it-works#how-i-build">Read how I build with agents →</Link>
                  </>
                )}
              </p>
            ))}
          </div>
          <aside className={styles.educationCard} aria-labelledby="education-title">
            <h3 id="education-title" className={styles.educationTitle}>
              Education &amp; certifications
            </h3>
            <ul className={styles.education}>
              {profile.education.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </aside>
        </div>
      </section>

      <section id="contact" className={`container ${styles.section} ${styles.contact}`} aria-labelledby="contact-title">
        <h2 id="contact-title">Say hello</h2>
        <p className="muted">
          I&apos;m open to full-stack and mobile software engineering roles. Email is the best way to reach me.
        </p>
        <div className="actions">
          <a className="button primary" href={`mailto:${profile.email}`}>
            {profile.email}
          </a>
          <a className="button" href={profile.cv}>
            CV (PDF)
          </a>
          <a className="button" href={profile.github}>
            GitHub
          </a>
          <a className="button" href={profile.linkedin}>
            LinkedIn
          </a>
        </div>
      </section>
    </>
  );
}
