import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const locales = ["pt", "en"] as const;
const defaultLocale = "pt";

/** Detect the best matching locale from the Accept-Language header. */
function getLocale(request: NextRequest): string {
  const acceptLanguage = request.headers.get("accept-language") ?? "";
  // Split by comma and inspect each language tag in priority order (no q-value parsing needed
  // for a two-locale app: first tag that maps to a supported locale wins).
  const preferred = acceptLanguage
    .split(",")
    .map((s) => s.split(";")[0].trim().toLowerCase())
    .find((tag) => tag.startsWith("en") || tag.startsWith("pt"));
  if (preferred?.startsWith("en")) return "en";
  return defaultLocale;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip if the path already starts with a supported locale
  const pathnameHasLocale = locales.some(
    (locale) =>
      pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`
  );

  if (pathnameHasLocale) return NextResponse.next();

  // Redirect to the detected locale
  const locale = getLocale(request);
  request.nextUrl.pathname = `/${locale}${pathname}`;
  return NextResponse.redirect(request.nextUrl);
}

export const config = {
  matcher: [
    // Run on all paths except Next.js internals, static files, API routes,
    // and well-known files like robots.txt and sitemap.xml
    "/((?!_next/static|_next/image|favicon.ico|api/|robots\\.txt|sitemap\\.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
