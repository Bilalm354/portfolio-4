import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Gallery from "@/components/gallery/Gallery";

export const metadata: Metadata = {
  title: "Gallery",
  description: "Walk through my projects and work in a calm 3D gallery that runs in your browser.",
};

export default function GalleryPage() {
  return (
    <Suspense
      fallback={
        <div className="container" style={{ paddingBlock: "6rem" }}>
          <p className="muted">Opening the gallery… It needs JavaScript and 3D graphics.</p>
          <p>
            <Link href="/">Go to the regular site</Link>
          </p>
        </div>
      }
    >
      <Gallery />
    </Suspense>
  );
}
