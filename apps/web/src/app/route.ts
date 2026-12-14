import { homePage } from "@/home/page";

// The homepage: one static HTML document on the design kit in public/assets (see src/home/page.ts for why it is
// not a React page). The year in the footer is read per request, so it never goes stale.
export function GET() {
  return new Response(homePage({ year: new Date().getFullYear() }), {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
