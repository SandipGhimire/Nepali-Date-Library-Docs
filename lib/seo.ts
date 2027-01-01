import npmPackage from "nepali-date-library/package.json" with { type: "json" };

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://nepali-pkg.date";

export const SITE_NAME = "Nepali Date Library";

export const DEFAULT_TITLE = "Nepali Date Library & Converter - BS to AD, AD to BS";

export const DEFAULT_DESCRIPTION =
  "Convert Nepali dates (Bikram Sambat) to English and back, online or in code. Free library for Node.js, Python and PHP with fiscal year support.";

export const OG_SIZE = { width: 1200, height: 630 };

/** Social image for a page path: "/", "/converter" or "/docs/...". Drawn by app/og/[...slug]/route.tsx. */
export function getOgImage(path: string, alt: string) {
  return { url: `${SITE_URL}/og${path === "/" ? "/home" : path}.png`, ...OG_SIZE, alt };
}

export const AUTHOR_INFO = {
  name: "Sandip Ghimire",
  url: "https://github.com/SandipGhimire",
  twitter: "@sandipghimire",
};

/**
 * Generates JSON-LD schema for WebSite
 */
export function getWebSiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    alternateName: ["Nepali Date", "Nepali Package Date", "nepali-pkg.date"],
    url: SITE_URL,
    description: DEFAULT_DESCRIPTION,
    inLanguage: "en",
    publisher: {
      "@type": "Person",
      name: AUTHOR_INFO.name,
      url: AUTHOR_INFO.url,
    },
  };
}

/**
 * Generates JSON-LD schema for SoftwareApplication / Multi-language Ecosystem
 */
export function getSoftwareApplicationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE_NAME,
    alternateName: ["Nepali Date", "Nepali Package Date", "nepali-date-library"],
    operatingSystem: "Cross-platform (NodeJS, Python, PHP, Browser)",
    applicationCategory: "DeveloperApplication",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    description: DEFAULT_DESCRIPTION,
    url: SITE_URL,
    softwareVersion: npmPackage.version,
    license: "https://opensource.org/licenses/MIT",
    author: {
      "@type": "Person",
      name: AUTHOR_INFO.name,
      url: AUTHOR_INFO.url,
    },
    programmingLanguage: [
      "TypeScript",
      "JavaScript",
      "Python",
      "PHP",
    ],
  };
}

/**
 * Generates JSON-LD schema for the interactive Nepali Date Converter WebApp
 */
export function getConverterWebAppSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Nepali Date Converter & Bikram Sambat Tools",
    url: `${SITE_URL}/converter`,
    description:
      "Free interactive online Nepali Date Converter. Instant BS to AD and AD to BS conversion, Nepali age calculation, date arithmetic, and fiscal year quarter breakdown.",
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "All Web Browsers",
    browserRequirements: "Requires JavaScript",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    featureList: [
      "Bikram Sambat (BS) to Gregorian (AD) Date Conversion",
      "Gregorian (AD) to Bikram Sambat (BS) Date Conversion",
      "Nepali Date Difference Calculator",
      "Exact Age Calculator in Nepali Years, Months, and Days",
      "Date Arithmetic (Add/Subtract days, months, years)",
      "Nepal Government Fiscal Year & Quarter Inspector",
    ],
  };
}

/**
 * Generates JSON-LD schema for the interactive Nepali Calendar WebApp
 */
export function getCalendarWebAppSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Nepali Calendar - Online Bikram Sambat (BS) Patro",
    url: `${SITE_URL}/calendar`,
    description:
      "Free interactive online Nepali Calendar (Bikram Sambat / BS Patro). View monthly calendar grid with English and Nepali dates, Saturday weekend holidays, and today highlights.",
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "All Web Browsers",
    browserRequirements: "Requires JavaScript",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    featureList: [
      "Bikram Sambat (BS) Monthly Calendar Grid",
      "Corresponding Gregorian (AD) Date Overlay",
      "Saturday and Sunday Weekend Red Highlights",
      "Today Date Indicator in Devanagari",
      "Nepali Government Fiscal Year (Aarthik Barsha) Details",
      "Quick Navigation across 1976 to 2100 BS",
    ],
  };
}

/**
 * FAQ Schema for high-ranking AI and search snippets
 */
export function getFAQSchema(
  faqs: Array<{ question: string; answer: string }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

/**
 * BreadcrumbList schema for documentation hierarchy
 */
export function getBreadcrumbSchema(
  items: Array<{ name: string; url: string }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url.startsWith("http") ? item.url : `${SITE_URL}${item.url}`,
    })),
  };
}

/**
 * TechArticle / API Reference schema for individual documentation pages
 */
export function getTechArticleSchema({
  title,
  description,
  url,
  language,
}: {
  title: string;
  description?: string;
  url: string;
  language?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: title,
    description: description || DEFAULT_DESCRIPTION,
    url: url.startsWith("http") ? url : `${SITE_URL}${url}`,
    inLanguage: "en",
    author: {
      "@type": "Person",
      name: AUTHOR_INFO.name,
      url: AUTHOR_INFO.url,
    },
    publisher: {
      "@type": "Person",
      name: AUTHOR_INFO.name,
      url: AUTHOR_INFO.url,
    },
    about: {
      "@type": "SoftwareApplication",
      name: language ? `Nepali Date Library (${language})` : SITE_NAME,
    },
  };
}

