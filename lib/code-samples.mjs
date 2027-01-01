/**
 * Code samples shown on the home page, in llms.txt and in Markdown responses.
 * This is the only copy: tests/samples.test.mjs runs every one against the real libraries.
 */

/** @typedef {"ts" | "python" | "php"} SampleLanguage */

/** Full tour used on the home page and in llms.txt. @type {Record<SampleLanguage, string>} */
export const TOUR_SAMPLES = {
  ts: `import { NepaliDate } from "nepali-date-library";

// 1. Current Nepali date
const today = new NepaliDate();
console.log(today.format("YYYY-MM-DD"));

// 2. Convert from Gregorian (AD)
const bsDate = new NepaliDate(new Date("2024-10-15"));
console.log(bsDate.format("YYYY-MM-DD")); // 2081-06-29

// 3. Date arithmetic (returns a new date)
const later = bsDate.addDays(30);
console.log(later.format("YYYY-MM-DD")); // 2081-07-29

// 4. Fiscal year quarter
console.log(bsDate.getCurrentFiscalYearQuarter()); // 1`,
  python: `from datetime import datetime
from nepali_date_library import NepaliDate

# 1. Current Nepali date
today = NepaliDate()
print(today.format("YYYY-MM-DD"))

# 2. Convert from Gregorian (AD)
bs_date = NepaliDate(datetime(2024, 10, 15))
print(bs_date.format("YYYY-MM-DD"))  # 2081-06-29

# 3. Date arithmetic (returns a new date)
later = bs_date.add_days(30)
print(later.format("YYYY-MM-DD"))  # 2081-07-29

# 4. Fiscal year quarter
print(bs_date.fiscal_quarter())  # 1`,
  php: `<?php
use NepaliDateLibrary\\NepaliDate;

// 1. Current Nepali date
$today = new NepaliDate();
echo $today->format("YYYY-MM-DD"), PHP_EOL;

// 2. Convert from Gregorian (AD)
$bsDate = new NepaliDate(new DateTime("2024-10-15"));
echo $bsDate->format("YYYY-MM-DD"), PHP_EOL; // 2081-06-29

// 3. Date arithmetic (returns a new date)
$later = $bsDate->addDays(30);
echo $later->format("YYYY-MM-DD"), PHP_EOL; // 2081-07-29

// 4. Fiscal year quarter
echo $bsDate->getCurrentFiscalYearQuarter(), PHP_EOL; // 1`,
};

/**
 * Short BS to AD conversion.
 * @param {string} bs BS date, "YYYY-MM-DD"
 * @param {string} ad The same day in AD, "YYYY-MM-DD"
 * @returns {Record<SampleLanguage, string>}
 */
export function conversionSamples(bs, ad) {
  return {
    ts: `import { BStoAD } from "nepali-date-library";

console.log(BStoAD("${bs}"));
// ${ad}`,
    python: `from nepali_date_library import BStoAD

print(BStoAD("${bs}"))
# ${ad}`,
    php: `<?php
use function NepaliDateLibrary\\BStoAD;

echo BStoAD("${bs}");
// ${ad}`,
  };
}
