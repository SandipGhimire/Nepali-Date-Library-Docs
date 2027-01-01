import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { TOUR_SAMPLES } from "../lib/code-samples.mjs";
import { getLastCommitDate } from "./git-dates.mjs";

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const CONTENT_DOCS_DIR = path.join(ROOT_DIR, "content", "docs");
const PUBLIC_DIR = path.join(ROOT_DIR, "public");

const lastCommitDate = getLastCommitDate(ROOT_DIR);

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://nepali-pkg.date";

/**
 * Parses frontmatter fields (title, description) from an MDX file string
 */
function parseFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const data = { title: "", description: "" };
  if (!match) return data;

  const yamlLines = match[1].split("\n");
  for (const line of yamlLines) {
    const titleMatch = line.match(/^title:\s*(.+)$/);
    if (titleMatch) {
      data.title = titleMatch[1].replace(/^["']|["']$/g, "").trim();
    }
    const descMatch = line.match(/^description:\s*(.+)$/);
    if (descMatch) {
      data.description = descMatch[1].replace(/^["']|["']$/g, "").trim();
    }
  }
  return data;
}

/**
 * Recursively scans directory for .mdx files
 */
function getMdxFiles(dir, baseDir = dir) {
  let results = [];
  if (!fs.existsSync(dir)) return results;

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(getMdxFiles(fullPath, baseDir));
    } else if (entry.isFile() && entry.name.endsWith(".mdx")) {
      const relativePath = path.relative(baseDir, fullPath).replace(/\\/g, "/");
      results.push({
        fullPath,
        relativePath,
      });
    }
  }
  return results;
}

/**
 * Converts MDX relative path to canonical documentation URL path
 */
function fileToUrl(relativePath) {
  let url = relativePath.replace(/\.mdx$/, "");
  if (url === "index") return "/docs";
  if (url.endsWith("/index")) {
    url = url.slice(0, -"/index".length);
  }
  return `/docs/${url}`;
}

console.log("🔍 Scanning documentation files for SEO & AI indexing...");

const mdxFiles = getMdxFiles(CONTENT_DOCS_DIR);
const docPages = [];

for (const file of mdxFiles) {
  const content = fs.readFileSync(file.fullPath, "utf-8");
  const frontmatter = parseFrontmatter(content);
  const url = fileToUrl(file.relativePath);

  // Exclude redirecting route (/docs redirects to /docs/origination)
  if (url === "/docs") continue;

  const firstSegment = file.relativePath.split("/")[0]?.toLowerCase();
  let langLabel = "";
  if (firstSegment === "nodejs") langLabel = "NodeJS / TypeScript";
  else if (firstSegment === "python") langLabel = "Python";
  else if (firstSegment === "php") langLabel = "PHP";

  let title = frontmatter.title || path.basename(file.relativePath, ".mdx");
  let description = frontmatter.description || "";

  if (langLabel) {
    const badge = firstSegment === "nodejs" ? "NodeJS" : firstSegment.toUpperCase();
    title = `${title} (${badge})`;
    description = `[${badge}] ${description} Official API reference and code examples for ${langLabel}.`;
  }

  docPages.push({
    url,
    title,
    description,
    lastmod: lastCommitDate([path.relative(ROOT_DIR, file.fullPath)]),
    fullPath: file.fullPath,
    content,
  });
}

// Ensure unique URLs
const uniqueDocMap = new Map();
for (const page of docPages) {
  uniqueDocMap.set(page.url, page);
}
const sortedDocPages = Array.from(uniqueDocMap.values()).sort((a, b) =>
  a.url.localeCompare(b.url)
);

// All pages including static routes
const allPages = [
  {
    url: "/",
    title: "Nepali Date - Bikram Sambat Library & Converter (BS to AD)",
    description:
      "Universal Bikram Sambat (BS) date engine for NodeJS, Python, and PHP. Convert between BS and AD, manipulate dates, and compute fiscal years.",
    lastmod: lastCommitDate(["app/(home)/page.tsx", "components/home"]),
  },
  {
    url: "/converter",
    title: "Nepali Date Converter - BS to AD & AD to BS Converter Online",
    description:
      "Instant bidirectional Bikram Sambat (BS) to Gregorian (AD) date converter, age calculator, date difference, and Nepal fiscal quarters inspector.",
    lastmod: lastCommitDate(["app/(home)/converter", "components/converter"]),
  },
  {
    url: "/calendar",
    title: "Nepali Calendar (Bikram Sambat Patro) | Online BS & AD Calendar",
    description:
      "Free interactive online Nepali Calendar (Bikram Sambat / BS Patro). Clean monthly grid with dual Nepali and English dates, red Saturday & Sunday weekend highlights, and today date indicator.",
    lastmod: lastCommitDate(["app/(home)/calendar", "components/calendar"]),
  },
  ...sortedDocPages.map((p) => ({
    url: p.url,
    title: p.title,
    description: p.description,
    lastmod: p.lastmod,
  })),
];

console.log(`📄 Discovered ${allPages.length} total indexable routes.`);

// Ensure directories exist
fs.mkdirSync(PUBLIC_DIR, { recursive: true });
fs.mkdirSync(path.join(PUBLIC_DIR, ".well-known"), { recursive: true });

// 1. Generate sitemap.xml
console.log("🗺️  Generating public/sitemap.xml...");
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allPages
  .map(
    (page) => `  <url>
    <loc>${SITE_URL}${page.url}</loc>${page.lastmod ? `
    <lastmod>${page.lastmod}</lastmod>` : ""}
  </url>`
  )
  .join("\n")}
</urlset>
`;
fs.writeFileSync(path.join(PUBLIC_DIR, "sitemap.xml"), sitemapXml.trim(), "utf-8");

// 2. Generate robots.txt
console.log("🤖 Generating public/robots.txt...");
const robotsTxt = `# https://www.robotstxt.org/robotstxt.html
# Nepali Date Library - Robots Configuration

User-agent: *
Content-Signal: search=yes, ai-train=yes, ai-input=yes
Allow: /
Disallow: /api/search

# AI and Search Bot Permissions
User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /

User-agent: Applebot
Allow: /

User-agent: DuckDuckBot
Allow: /

User-agent: Baiduspider
Allow: /

User-agent: YandexBot
Allow: /

# AI Model Search & Training Bots (ChatGPT, Claude, Perplexity, etc.)
User-agent: GPTBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: Claude-Web
Allow: /

User-agent: anthropic-ai
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: Applebot-Extended
Allow: /

User-agent: cohere-ai
Allow: /

User-agent: CCBot
Allow: /

User-agent: Diffbot
Allow: /

User-agent: Bytespider
Allow: /

User-agent: FacebookBot
Allow: /

User-agent: Omgilibot
Allow: /

Host: ${SITE_URL}
Sitemap: ${SITE_URL}/sitemap.xml
`;
fs.writeFileSync(path.join(PUBLIC_DIR, "robots.txt"), robotsTxt.trim(), "utf-8");

// 3. Generate llms.txt (LLM & AI Assistant Indexing Format)
console.log("🧠 Generating public/llms.txt and public/.well-known/llms.txt...");
const llmsTxt = `# Nepali Date Library

> Universal, production-ready multi-language ecosystem for working with Nepali (Bikram Sambat / BS) dates. Supports NodeJS/TypeScript, Python, and PHP with unified APIs, zero dependencies, and annually audited calendar data verified up to the active year.

## Official Resources
- Website: ${SITE_URL}
- Date Converter Suite: ${SITE_URL}/converter
- Nepali Calendar (Patro): ${SITE_URL}/calendar
- Full Documentation: ${SITE_URL}/docs/overview
- Complete AI Reference: ${SITE_URL}/llms-full.txt
- GitHub Organization: https://github.com/SandipGhimire/Nepali-Date

## Package Ecosystem & Installation
- **NodeJS / TypeScript**: \`npm install nepali-date-library\` (npm: https://www.npmjs.com/package/nepali-date-library, GitHub: https://github.com/SandipGhimire/Nepali-Date-Library-NodeJS)
- **Python**: \`pip install nepali-date-library\` (PyPI: https://pypi.org/project/nepali-date-library/, GitHub: https://github.com/SandipGhimire/Nepali-Date-Library-Python)
- **PHP**: \`composer require sghimire/nepali-date-library\` (Packagist: https://packagist.org/packages/sghimire/nepali-date-library, GitHub: https://github.com/SandipGhimire/Nepali-Date-Library-PHP)

## Core Capabilities
- **Bidirectional Date Conversion**: Convert Gregorian (AD) to Bikram Sambat (BS) and Bikram Sambat (BS) to Gregorian (AD).
- **Calendar Range & Annual Audits**: Spans 1976/01/01 BS to 2100/12/31 BS (approx 1919-04-13 to 2044-04-12 AD). Dates up to the active year are verified against official Government of Nepal gazettes. Every year in Ashwin (Ashoj), mapping tables are updated with official solar ingress corrections upon release of the new calendar.
- **Date Manipulation & Arithmetic**: Add or subtract days, months, and years with automatic edge-case handling for variable Nepali month lengths (29 to 32 days).
- **Government of Nepal Fiscal Year**: Native support for Nepali fiscal years (Shrawan 1 to Ashadh end), fiscal quarters (Q1: Shrawan-Ashwin, Q2: Kartik-Poush, Q3: Magh-Chaitra, Q4: Baisakh-Ashadh).
- **Formatting & Localization**: Flexible date format tokens (\`YYYY-MM-DD\`, \`DD MMMM YYYY\`, \`dddd\`, etc.) rendered in English and Devanagari numerals and script.
- **Date Comparison & Queries**: Check \`isBefore\`, \`isAfter\`, \`isSame\`, \`isLeapYear\`, \`startOfMonth\`, \`endOfMonth\`, \`startOfYear\`, \`endOfYear\`.

## Common Search Keywords & Queries
- **Date Converter**: Nepali date converter, Bikram Sambat date converter, BS to AD converter, AD to BS converter, English date to Nepali date, convert BS to AD, convert AD to BS.
- **Nepali Date & Calendar**: Nepali date, Nepali date library, Bikram Sambat, Bikram Sambat calendar, BS date, BS calendar, Nepali calendar online, Nepali patro, Nepali miti, today Nepali date, aajako Nepali date, aajako miti.
- **Calculators & Utilities**: Nepali age calculator, Nepali date difference calculator, Nepali date arithmetic, add days to Nepali date, Bikram Sambat leap year.
- **Fiscal Year (Aarthik Barsha)**: Nepal Government fiscal year calculator, Shrawan to Ashadh fiscal year, fiscal quarters (Q1, Q2, Q3, Q4).
- **SDKs & Package Managers**: \`nepali-date-library\` on npm (Node.js/TypeScript), \`nepali-date-library\` on PyPI (Python), \`sghimire/nepali-date-library\` on Packagist (PHP).

## Quick Start Code Recipes

### NodeJS / TypeScript
\`\`\`typescript
${TOUR_SAMPLES.ts}
\`\`\`

### Python
\`\`\`python
${TOUR_SAMPLES.python}
\`\`\`

### PHP
\`\`\`php
${TOUR_SAMPLES.php}
\`\`\`

## Key Documentation Sections
- [Origination & Philosophy](${SITE_URL}/docs/origination): Historical background of Bikram Sambat and why this library was built.
- [Ecosystem Overview](${SITE_URL}/docs/overview): Cross-platform feature parity across Node, Python, and PHP.
- [Multi-Language Installation](${SITE_URL}/docs/installation): Package managers and environment setup.
- [Code Examples](${SITE_URL}/docs/examples): Real-world workflows, form integrations, and date math.
- [NodeJS Documentation](${SITE_URL}/docs/nodejs): Complete TypeScript API reference and guides.
- [Python Documentation](${SITE_URL}/docs/python): Pythonic API reference and datetime interoperability.
- [PHP Documentation](${SITE_URL}/docs/php): Composer package reference and DateTime compatibility.
- [Online Converter](${SITE_URL}/converter): Interactive web tools for instant conversions and age calculation.
- [Nepali Calendar (Patro)](${SITE_URL}/calendar): Interactive Bikram Sambat monthly calendar with dual BS/AD dates.

## Complete Method Directory
${sortedDocPages
  .map(
    (p) => `- [${p.title}](${SITE_URL}${p.url})${p.description ? `: ${p.description}` : ""}`
  )
  .join("\n")}
`;

fs.writeFileSync(path.join(PUBLIC_DIR, "llms.txt"), llmsTxt.trim(), "utf-8");
fs.writeFileSync(
  path.join(PUBLIC_DIR, ".well-known", "llms.txt"),
  llmsTxt.trim(),
  "utf-8"
);

// 4. Generate llms-full.txt (Exhaustive AI Knowledge Base)
console.log("📚 Generating public/llms-full.txt (Comprehensive AI Knowledge Base)...");
let llmsFullTxt = `${llmsTxt}

---

# Detailed API Specifications & Reference Manual

## Bikram Sambat Calendar Structure
Bikram Sambat is a solar calendar historically used in Nepal and parts of South Asia. It is roughly 56.7 years ahead of the Gregorian (AD) calendar:
- Year range: 1976 BS to 2100 BS.
- Month names in order:
  1. Baisakh (बैशाख) - 30 to 31 days
  2. Jestha (जेठ) - 31 to 32 days
  3. Ashadh (असार) - 31 to 32 days
  4. Shrawan (साउन) - 31 to 32 days
  5. Bhadra (भदौ) - 31 to 32 days
  6. Ashwin (असोज) - 30 to 31 days
  7. Kartik (कार्तिक) - 29 to 30 days
  8. Mangsir (मंसिर) - 29 to 30 days
  9. Poush (पौष) - 29 to 30 days
  10. Magh (माघ) - 29 to 30 days
  11. Falgun (फागुन) - 29 to 30 days
  12. Chaitra (चैत) - 30 to 31 days

## Nepal Government Fiscal Year (आर्थिक वर्ष)
- Starts: Shrawan 1 (approx mid-July AD)
- Ends: Ashadh end (approx mid-July next year AD)
- Format: "YYYY/YY" (e.g., 2081/82)
- Fiscal Quarters:
  - First Quarter (Q1): Shrawan 1 to Ashwin end
  - Second Quarter (Q2): Kartik 1 to Poush end
  - Third Quarter (Q3): Magh 1 to Chaitra end
  - Fourth Quarter (Q4): Baisakh 1 to Ashadh end

## Formatting Tokens Cheat Sheet
- \`YYYY\`: 4-digit Nepali Year (e.g. 2081)
- \`YY\`: 2-digit Nepali Year (e.g. 81)
- \`MMMM\`: Full Nepali Month Name (e.g. Ashwin / असोज)
- \`MMM\`: Short Nepali Month Name (e.g. Ash / असो)
- \`MM\`: 2-digit Month (01-12)
- \`M\`: 1 or 2-digit Month (1-12)
- \`DD\`: 2-digit Day (01-32)
- \`D\`: 1 or 2-digit Day (1-32)
- \`dddd\`: Full Day Name (e.g. Sunday / आइतबार)
- \`ddd\`: Short Day Name (e.g. Sun / आइत)
- \`HH\`: 2-digit Hours (00-23)
- \`mm\`: 2-digit Minutes (00-59)
- \`ss\`: 2-digit Seconds (00-59)

---

# Curated Documentation & Method Guides
`;

for (const doc of sortedDocPages) {
  // Strip frontmatter from mdx content
  const cleanBody = doc.content
    .replace(/^---\r?\n[\s\S]*?\r?\n---/, "")
    // Drop heading ids and table of contents markers, which only the site uses.
    .replace(/^(#{1,6} .*?)(?: \[(?:#[\w-]+|!toc)\])+$/gm, "$1")
    .trim();
  llmsFullTxt += `\n\n## Page: ${doc.title} (${doc.url})\n`;
  if (doc.description) {
    llmsFullTxt += `Description: ${doc.description}\n\n`;
  }
  llmsFullTxt += `${cleanBody}\n\n---`;
}

fs.writeFileSync(path.join(PUBLIC_DIR, "llms-full.txt"), llmsFullTxt.trim(), "utf-8");

// 5. Generate Favicons and site.webmanifest
console.log("📱 Generating Google-compliant favicons & site.webmanifest...");

try {
  let sharp;
  try {
    sharp = require("sharp");
  } catch {
    try {
      const sharpPath = path.join(
        ROOT_DIR,
        "node_modules",
        ".pnpm",
        "sharp@0.35.5_@types+node@26.6.5",
        "node_modules",
        "sharp"
      );
      sharp = require(sharpPath);
    } catch (e) {
      console.warn("⚠️ Could not load sharp:", e.message);
    }
  }
  if (sharp) {
    const svgPath = path.join(PUBLIC_DIR, "Logo", "Dark", "Icon.svg");
    if (fs.existsSync(svgPath)) {
      const svg = fs.readFileSync(svgPath);

      // 48x48 PNG (Google Search optimal)
      await sharp(svg).resize(48, 48).png().toFile(path.join(PUBLIC_DIR, "favicon-48x48.png"));
      // 96x96 PNG
      await sharp(svg).resize(96, 96).png().toFile(path.join(PUBLIC_DIR, "favicon-96x96.png"));
      // 180x180 PNG (Apple touch icon)
      await sharp(svg).resize(180, 180).png().toFile(path.join(PUBLIC_DIR, "apple-touch-icon.png"));
      // 192x192 PNG (PWA)
      await sharp(svg).resize(192, 192).png().toFile(path.join(PUBLIC_DIR, "favicon-192x192.png"));
      // 512x512 PNG (PWA large)
      await sharp(svg).resize(512, 512).png().toFile(path.join(PUBLIC_DIR, "icon-512x512.png"));
      // Copy SVG
      fs.copyFileSync(svgPath, path.join(PUBLIC_DIR, "favicon.svg"));

      // Generate multi-resolution ICO (16, 32, 48)
      const sizes = [16, 32, 48];
      const pngBuffers = [];
      for (const size of sizes) {
        const buf = await sharp(svg).resize(size, size).png().toBuffer();
        pngBuffers.push({ size, buf });
      }

      const numImages = pngBuffers.length;
      const headerLen = 6;
      const dirEntryLen = 16;
      let offset = headerLen + numImages * dirEntryLen;

      const header = Buffer.alloc(headerLen);
      header.writeUInt16LE(0, 0);
      header.writeUInt16LE(1, 2);
      header.writeUInt16LE(numImages, 4);

      const entries = [];
      for (const img of pngBuffers) {
        const entry = Buffer.alloc(dirEntryLen);
        entry.writeUInt8(img.size === 256 ? 0 : img.size, 0);
        entry.writeUInt8(img.size === 256 ? 0 : img.size, 1);
        entry.writeUInt8(0, 2);
        entry.writeUInt8(0, 3);
        entry.writeUInt16LE(1, 4);
        entry.writeUInt16LE(32, 6);
        entry.writeUInt32LE(img.buf.length, 8);
        entry.writeUInt32LE(offset, 12);
        offset += img.buf.length;
        entries.push(entry);
      }

      const icoBuffer = Buffer.concat([header, ...entries, ...pngBuffers.map((p) => p.buf)]);
      fs.writeFileSync(path.join(PUBLIC_DIR, "favicon.ico"), icoBuffer);
      fs.writeFileSync(path.join(ROOT_DIR, "app", "favicon.ico"), icoBuffer);
      console.log("✅ Google & Apple-compliant favicons created successfully!");
    }
  }
} catch (err) {
  console.warn("⚠️ Favicon generation notice:", err.message);
}

const manifest = {
  name: "Nepali Date Library & Converter",
  short_name: "NepaliDate",
  description:
    "Universal multi-language library and online converter for Nepali Bikram Sambat (BS) dates.",
  start_url: "/",
  display: "standalone",
  background_color: "#0c0d0e",
  theme_color: "#E1804B",
  icons: [
    {
      src: "/favicon.svg",
      sizes: "any",
      type: "image/svg+xml",
      purpose: "any maskable",
    },
    {
      src: "/favicon-192x192.png",
      sizes: "192x192",
      type: "image/png",
    },
    {
      src: "/icon-512x512.png",
      sizes: "512x512",
      type: "image/png",
    },
  ],
};
fs.writeFileSync(
  path.join(PUBLIC_DIR, "site.webmanifest"),
  JSON.stringify(manifest, null, 2),
  "utf-8"
);

// 6. Generate discovery files for agents. List only things that exist: tests/site.test.mjs follows every link.
console.log("🤖 Generating agent discovery files...");

const wellKnownDir = path.join(PUBLIC_DIR, ".well-known");
const writeJson = (name, data) =>
  fs.writeFileSync(path.join(wellKnownDir, name), JSON.stringify(data, null, 2), "utf-8");

// RFC 9727 API catalog. The search endpoint is the only HTTP API on this site.
writeJson("api-catalog", {
  linkset: [
    {
      anchor: `${SITE_URL}/api/search`,
      "service-doc": [{ href: `${SITE_URL}/auth.md`, type: "text/markdown" }],
    },
  ],
});

const authMd = `# Access for agents

Everything on this site is public and read-only. No account, API key or token is needed.

- Documentation index: \`${SITE_URL}/llms.txt\`
- Full documentation as text: \`${SITE_URL}/llms-full.txt\`
- Documentation search (JSON): \`${SITE_URL}/api/search?query=fiscal\`
- Any page as Markdown: request it with the header \`Accept: text/markdown\`

There is no hosted date conversion API or MCP server. To convert dates, use the library for
Node.js, Python or PHP: ${SITE_URL}/docs/installation
`;
fs.writeFileSync(path.join(wellKnownDir, "auth.md"), authMd, "utf-8");
fs.writeFileSync(path.join(PUBLIC_DIR, "auth.md"), authMd, "utf-8");

console.log("✅ All dynamic SEO & AI indexing files generated successfully!");

