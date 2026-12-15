import { ImageResponse } from "next/og";
import { profile } from "@/content/profile";
import { ogFonts } from "@/lib/og-fonts";

export const alt = `${profile.name}, ${profile.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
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
          <div style={{ fontFamily: "Newsreader", fontWeight: 500, fontSize: 92, lineHeight: 1.05, letterSpacing: -1 }}>
            {profile.name}
          </div>
          <div
            style={{
              fontFamily: "Newsreader",
              fontWeight: 500,
              fontSize: 36,
              lineHeight: 1.35,
              color: "#4b5a78",
              maxWidth: 980,
            }}
          >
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
