import { NepaliDate } from "nepali-date-library";

/** Calendar date with a 0-indexed month, like NepaliDate and Date use. */
export interface DateParts {
  year: number;
  month: number;
  day: number;
}

export interface NepalToday {
  bs: DateParts;
  ad: DateParts;
}

/**
 * Gregorian parts of a Date returned by getEnglishDate().
 * That Date is midnight UTC, so local getters give the previous day west of Greenwich.
 */
export function adParts(date: Date): DateParts {
  return { year: date.getUTCFullYear(), month: date.getUTCMonth(), day: date.getUTCDate() };
}

/** "YYYY-MM-DD" for a Date returned by getEnglishDate(). */
export function adISO(date: Date): string {
  return date.toISOString().split("T")[0];
}

/** Localised Gregorian text for a Date returned by getEnglishDate(), independent of the viewer's time zone. */
export function formatAD(date: Date, options: Intl.DateTimeFormatOptions): string {
  return date.toLocaleDateString("en-US", { ...options, timeZone: "UTC" });
}

/** NepaliDate for a Gregorian calendar date (0-indexed month), independent of the viewer's time zone. */
export function fromADParts(year: number, month: number, day: number): NepaliDate {
  return new NepaliDate(new Date(Date.UTC(year, month, day)));
}

/** Today's date in Nepal, whatever the time zone of the server or the visitor. */
export function getNepalToday(now: Date = new Date()): NepalToday {
  const date = new NepaliDate(now);
  const bs = { year: date.getYear(), month: date.getMonth(), day: date.getDate() };
  // Rebuild from the BS day: `date` still holds the exact instant, whose UTC day is yesterday until 05:45 in Nepal.
  return { bs, ad: adParts(new NepaliDate(bs.year, bs.month, bs.day).getEnglishDate()) };
}
