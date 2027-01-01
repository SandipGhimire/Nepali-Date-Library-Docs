const src = process.env.NEXT_PUBLIC_UMAMI_SRC;
const websiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;

/** Umami settings, or null when analytics is not configured. Events use data-umami-event attributes. */
export const ANALYTICS = src && websiteId ? { src, websiteId } : null;
