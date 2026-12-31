import { ImageResponse } from "next/og";
import { profile } from "@/content/profile";
import { getProject, projects } from "@/content/projects";
import { projectResult } from "@/lib/bin-day-stats";
import { ogFonts } from "@/lib/og-fonts";

export const alt = "Project case study";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export default async function OpengraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProject(slug);

  if (!project) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "76px 80px",
            background: "#ffffff",
            color: "#0d1b3e",
            fontFamily: "Inter",
          }}
        >
          <div style={{ display: "flex", fontFamily: "Inter", fontSize: 26, color: "#1a3470", letterSpacing: 3.5 }}>
            {profile.role.toUpperCase()}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ fontFamily: "Newsreader", fontWeight: 500, fontSize: 92 }}>{profile.name}</div>
            <div style={{ fontFamily: "Newsreader", fontWeight: 500, fontSize: 36, color: "#4b5a78", maxWidth: 980 }}>
              {profile.headline}
            </div>
          </div>
          <div style={{ display: "flex", fontFamily: "Inter", fontSize: 26, color: "#4b5a78" }}>www.bilalminhas.com</div>
        </div>
      ),
      {
        ...size,
        fonts: [
          { name: "Newsreader", data: ogFonts.newsreader, style: "normal", weight: 500 },
          { name: "Inter", data: ogFonts.inter, style: "normal", weight: 400 },
        ],
      },
    );
  }

  const result = await projectResult(project);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "#ffffff",
          color: "#0d1b3e",
          fontFamily: "Inter",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", fontFamily: "Inter", fontSize: 24, color: "#1a3470", letterSpacing: 3 }}>
            {`PROJECT · ${project.period.toUpperCase()}`}
          </div>
          <div style={{ display: "flex", fontFamily: "Inter", fontSize: 24, color: "#4b5a78" }}>{profile.name}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontFamily: "Newsreader", fontWeight: 500, fontSize: 84, lineHeight: 1.05, letterSpacing: -1 }}>
            {project.name}
          </div>
          <div
            style={{
              fontFamily: "Newsreader",
              fontWeight: 500,
              fontSize: 34,
              lineHeight: 1.35,
              color: "#4b5a78",
              maxWidth: 980,
            }}
          >
            {project.tagline}
          </div>
          {result && (
            <div
              style={{
                display: "flex",
                alignSelf: "flex-start",
                marginTop: 6,
                padding: "12px 18px",
                background: "#f6f8fc",
                border: "1px solid #d5dfef",
                borderRadius: 10,
                fontFamily: "Inter",
                fontSize: 23,
                color: "#0d1b3e",
              }}
            >
              {result}
            </div>
          )}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", gap: 10 }}>
            {project.stack.slice(0, 4).map((tech) => (
              <div
                key={tech}
                style={{
                  display: "flex",
                  padding: "8px 18px",
                  borderRadius: 999,
                  background: "#e9eef8",
                  color: "#0d1b3e",
                  fontFamily: "Inter",
                  fontSize: 20,
                }}
              >
                {tech}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", fontFamily: "Inter", fontSize: 22, color: "#4b5a78" }}>
            {`www.bilalminhas.com/projects/${project.slug}`}
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Newsreader", data: ogFonts.newsreader, style: "normal", weight: 500 },
        { name: "Inter", data: ogFonts.inter, style: "normal", weight: 400 },
      ],
    },
  );
}
