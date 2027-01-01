export interface OgText {
  title: string;
  subtitle: string;
}

/** Social image text for pages outside the docs, keyed by image name. */
export const STATIC_OG: Record<string, OgText> = {
  home: { title: "Nepali Date Library", subtitle: "Bikram Sambat dates for Node.js, Python and PHP" },
  converter: { title: "Nepali Date Converter", subtitle: "BS to AD and AD to BS, age, difference and fiscal year" },
  calendar: { title: "Nepali Calendar", subtitle: "Bikram Sambat months with English dates" },
};
