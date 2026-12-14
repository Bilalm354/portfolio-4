import Link from "next/link";
import { experience } from "@/content/experience";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import { skills } from "@/content/skills";
import Ask from "@/components/Ask";
import styles from "./home.module.css";

export default function Home() {
  return (
    <>
      <section className={`container ${styles.hero} fade-in`} aria-labelledby="hero-title">
        <p className="eyebrow">
          {profile.role} · {profile.location}
        </p>
        <h1 id="hero-title" className={styles.headline}>
          {profile.headline}
        </h1>
        <p className={styles.intro}>{profile.intro}</p>
        <div className="actions">
          <a className="button primary" href={`mailto:${profile.email}`}>
            Get in touch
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

      <section id="projects" className={`container ${styles.section}`} aria-labelledby="projects-title">
        <div className={styles.sectionHead}>
          <h2 id="projects-title">Projects</h2>
          <p className="muted">Things I built in my own time. All of them are live.</p>
        </div>
        <ul className={styles.projectGrid}>
          {projects.map((project) => (
            <li key={project.slug} className={styles.projectCard}>
              <p className={styles.period}>{project.period}</p>
              <h3>
                <Link href={`/projects/${project.slug}`} className={styles.cardLink}>
                  {project.name}
                </Link>
              </h3>
              <p className={styles.tagline}>{project.tagline}</p>
              <ul className="tags" aria-label="Tech stack">
                {project.stack.slice(0, 4).map((tech) => (
                  <li key={tech}>{tech}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </section>

      <section id="experience" className={`container ${styles.section}`} aria-labelledby="experience-title">
        <div className={styles.sectionHead}>
          <h2 id="experience-title">Experience</h2>
          <p className="muted">Six years of production software.</p>
        </div>
        <ol className={styles.timeline}>
          {experience.map((role) => (
            <li key={`${role.company}-${role.period}`} className={styles.role}>
              <p className={styles.period}>{role.period}</p>
              <div>
                <h3 className={styles.roleTitle}>{role.title}</h3>
                <p className="muted">
                  {role.company} · {role.product}
                </p>
                <ul className={styles.points}>
                  {role.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="about" className={`container ${styles.section}`} aria-labelledby="about-title">
        <div className={styles.sectionHead}>
          <h2 id="about-title">About</h2>
        </div>
        <div className={styles.about}>
          <div className={styles.prose}>
            {profile.about.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            <ul className={styles.education}>
              {profile.education.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <dl className={styles.skills}>
            {skills.map((group) => (
              <div key={group.name}>
                <dt>{group.name}</dt>
                <dd>{group.items.join(", ")}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="contact" className={`container ${styles.section} ${styles.contact}`} aria-labelledby="contact-title">
        <h2 id="contact-title">Say hello</h2>
        <p className="muted">
          I&apos;m open to full-stack, mobile and AI engineering roles. Email is the best way to reach me.
        </p>
        <div className="actions">
          <a className="button primary" href={`mailto:${profile.email}`}>
            {profile.email}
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
