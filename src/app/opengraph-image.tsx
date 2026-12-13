import { ImageResponse } from "next/og";
import { profile } from "@/content/profile";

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
          padding: "80px",
          background: "#f7f5f0",
          color: "#1c1d1a",
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 28, color: "#3d6b5c", letterSpacing: 4 }}>
          {profile.role.toUpperCase()}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 96 }}>{profile.name}</div>
          <div style={{ fontSize: 40, color: "#6a6b65", maxWidth: 950 }}>{profile.headline}</div>
        </div>
        <div style={{ display: "flex", fontSize: 28, color: "#6a6b65" }}>bilalminhas.com</div>
      </div>
    ),
    size,
  );
}
