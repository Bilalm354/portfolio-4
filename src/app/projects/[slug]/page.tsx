import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProject, projectImage, projects } from "@/content/projects";
import styles from "./project.module.css";

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return {};
  return {
    title: project.name,
    description: project.tagline,
    openGraph: { title: project.name, description: project.tagline },
  };
}

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  const index = projects.indexOf(project);
  const next = projects[(index + 1) % projects.length];

  return (
    <article className={`container ${styles.page} fade-in`}>
      <Link href="/#projects" className={styles.back}>
        ← All projects
      </Link>

      <header className={styles.header}>
        <p className="eyebrow">{project.period}</p>
        <h1 className={styles.title}>{project.name}</h1>
        <p className={styles.tagline}>{project.tagline}</p>
        <div className="actions">
          {project.live && (
            <a className="button primary" href={project.live.href}>
              {project.live.label} ↗
            </a>
          )}
          {project.source && (
            <a className="button" href={project.source.href}>
              {project.source.label} ↗
            </a>
          )}
          <Link className="button" href={`/gallery?exhibit=${project.slug}`}>
            View in 3D gallery →
          </Link>
        </div>
      </header>

      <figure className={styles.preview}>
        <Image
          src={projectImage(project.slug)}
          alt={`${project.name} screenshot`}
          width={1280}
          height={800}
          sizes="(max-width: 48rem) 100vw, 672px"
          preload
          fetchPriority="high"
          className={styles.previewImg}
        />
      </figure>

      <p className={styles.summary}>{project.summary}</p>

      <section aria-labelledby="stack-title" className={styles.block}>
        <h2 id="stack-title" className={styles.blockTitle}>
          Built with
        </h2>
        <ul className="tags">
          {project.stack.map((tech) => (
            <li key={tech}>{tech}</li>
          ))}
        </ul>
      </section>

      {project.highlights.length > 0 && (
        <section aria-labelledby="highlights-title" className={styles.block}>
          <h2 id="highlights-title" className={styles.blockTitle}>
            Engineering highlights
          </h2>
          <dl className={styles.highlights}>
            {project.highlights.map((highlight) => (
              <div key={highlight.title}>
                <dt>{highlight.title}</dt>
                <dd>{highlight.body}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {next && next.slug !== project.slug && (
        <nav aria-label="Next project" className={styles.next}>
          <span className="muted">Next project</span>
          <Link href={`/projects/${next.slug}`}>{next.name} →</Link>
        </nav>
      )}
    </article>
  );
}
