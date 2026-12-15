import { ImageResponse } from "next/og";
import { ogFonts } from "@/lib/og-fonts";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#1a3470",
          color: "#ffffff",
          borderRadius: 38,
          fontFamily: "Newsreader",
          fontSize: 88,
          fontWeight: 500,
          letterSpacing: -3,
        }}
      >
        BM
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Newsreader", data: ogFonts.newsreader, style: "normal", weight: 500 }],
    },
  );
}
