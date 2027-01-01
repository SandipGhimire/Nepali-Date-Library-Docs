import type { Metadata } from "next";
import { connection } from "next/server";
import { HomeView } from "@/components/home/home-view";
import { FAQ } from "@/components/home/faq";
import { getNepalToday } from "@/lib/nepal-date";
import {
  SITE_URL,
  SITE_NAME,
  DEFAULT_TITLE,
  DEFAULT_DESCRIPTION,
  getFAQSchema,
  getOgImage,
} from "@/lib/seo";

export const metadata: Metadata = {
  title: {
    absolute: DEFAULT_TITLE,
  },
  description: DEFAULT_DESCRIPTION,
  alternates: {
    canonical: `${SITE_URL}/`,
  },
  openGraph: {
    type: "website",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    url: `${SITE_URL}/`,
    siteName: SITE_NAME,
    images: [getOgImage("/", "Nepali Date Library")],
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [getOgImage("/", "Nepali Date Library")],
  },
};

const homeFAQs = [
  {
    question: "What is Nepali Date Library (Nepali Package Date)?",
    answer:
      "Nepali Date Library (hosted at Nepali Package Date / nepali-pkg.date) is a multi-language ecosystem for NodeJS/TypeScript, Python, and PHP engineered for working with Nepali (Bikram Sambat / BS) dates. It provides bidirectional BS-to-AD and AD-to-BS date conversion, extensible custom calendar maps, calendar arithmetic, Nepal Government fiscal year calculations, and Devanagari localization.",
  },
  {
    question: "Can I extend NepaliDate with custom calendar maps?",
    answer:
      "Yes. You can subclass NepaliDate in Node.js, Python, or PHP and override the static constants() hook using defineConstants() / NepaliConstants::define() / define_constants() to add future years, adjust month lengths, or customize localized labels.",
  },
  {
    question: "How do I convert Nepali Date (BS) to English Date (AD)?",
    answer:
      "Call BStoAD(\"2081-06-29\"), which returns \"2024-10-15\". The function has the same name in Node.js, Python and PHP, and ADtoBS() converts the other way. On a NepaliDate object, use getEnglishDate() in Node.js and PHP or get_english_date() in Python. You can also use the free online converter at /converter.",
  },
  {
    question: "What date range is supported by the Nepali Date Library?",
    answer:
      "The library supports dates from 1976/01/01 BS to 2100/12/31 BS (approximately 1919 AD to 2044 AD). Dates up to the active year are verified against official Government of Nepal publications. Each year in Ashwin (Ashoj), when the Nepal Government officially releases the upcoming calendar, our mapping tables are updated and verified with exact astronomical corrections.",
  },
  {
    question: "How does Nepal Government Fiscal Year (Aarthik Barsha) calculation work?",
    answer:
      "Nepal's fiscal year runs from 1st Shrawan through the end of Ashadh of the following year. Nepali Date Library calculates the fiscal year label (e.g., 2081/82) and all quarterly breakdowns (Q1: Shrawan-Ashwin, Q2: Kartik-Poush, Q3: Magh-Chaitra, Q4: Baisakh-Ashadh) automatically.",
  },
  {
    question: "How do I install Nepali Date Library across different programming languages?",
    answer:
      "For NodeJS/TypeScript run 'npm install nepali-date-library'. For Python run 'pip install nepali-date-library'. For PHP run 'composer require sghimire/nepali-date-library'.",
  },
];

export default async function HomePage() {
  // Render per request: a prerendered page would keep showing the build date as today.
  await connection();
  const faqSchema = getFAQSchema(homeFAQs);

  return (
    <>
      <script
        id="home-faq-schema"
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <HomeView today={getNepalToday()} faq={<FAQ items={homeFAQs} />} />
    </>
  );
}
