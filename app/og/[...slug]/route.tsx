import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import { docsSource } from "@/lib/source";
import { STATIC_OG, type OgText } from "@/lib/og";
import { OG_SIZE } from "@/lib/seo";

// Drawn on first request, then served from the cache.
export const dynamic = "force-static";

export function generateStaticParams() {
  return [];
}

const LANGUAGES: Record<string, string> = { nodejs: "Node.js / TypeScript", python: "Python", php: "PHP" };

function getText(slug: string[]): OgText | undefined {
  const last = slug[slug.length - 1];
  if (!last.endsWith(".png")) return undefined;

  const path = [...slug.slice(0, -1), last.slice(0, -".png".length)];
  if (path.length === 1 && Object.hasOwn(STATIC_OG, path[0])) return STATIC_OG[path[0]];
  if (path[0] !== "docs" || path.length < 2) return undefined;

  const page = docsSource.getPage(path.slice(1));
  return page && { title: page.data.title, subtitle: LANGUAGES[path[1]] ?? "Documentation" };
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string[] }> }) {
  const text = getText((await params).slug);
  if (!text) notFound();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: "#171715",
          color: "#ffffff",
          borderBottom: "16px solid #E1804B",
        }}
      >
        <div style={{ display: "flex", fontSize: 36, color: "#E1804B" }}>Nepali Date</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: text.title.length > 28 ? 64 : 88 }}>{text.title}</div>
          <div style={{ display: "flex", marginTop: 24, fontSize: 38, color: "#C9C5BC" }}>{text.subtitle}</div>
        </div>
        <div style={{ display: "flex", fontSize: 32, color: "#C9C5BC" }}>nepali-pkg.date</div>
      </div>
    ),
    OG_SIZE,
  );
}
