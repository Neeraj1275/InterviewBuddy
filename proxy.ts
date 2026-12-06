import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest } from "next/server";
import { perMinute } from "@/lib/ratelimit";

const isPublic = createRouteMatcher(["/", "/sign-in(.*)", "/sign-up(.*)"]);
// Optional extra allowed origin (e.g. a custom domain). Same-site requests are always allowed.
const EXTRA = (process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/$/, "");

function isAllowed(req: NextRequest, origin: string) {
  try {
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? req.nextUrl.host;
    return new URL(origin).host === host || (!!EXTRA && origin === EXTRA);
  } catch {
    return false;
  }
}

const corsFor = (origin: string) => ({
  "Access-Control-Allow-Origin": origin,
  Vary: "Origin",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
});

export default clerkMiddleware(async (auth, req) => {
  const isApi = req.nextUrl.pathname.startsWith("/api");
  const origin = req.headers.get("origin");

  // CORS: only our own site (same host, works on localhost, Vercel previews and production)
  if (isApi && origin) {
    if (!isAllowed(req, origin)) return new NextResponse("Forbidden origin", { status: 403 });
    if (req.method === "OPTIONS") return new NextResponse(null, { status: 204, headers: corsFor(origin) });
  }

  // Auth: everything except landing + sign-in/up needs a session
  if (!isPublic(req)) await auth.protect();

  // Rate limit: burst control per user on every API call
  if (isApi) {
    const { userId } = await auth();
    const key = userId ?? req.headers.get("x-forwarded-for") ?? "anon";
    const { success } = await perMinute.limit(key);
    if (!success) return new NextResponse("Too many requests", { status: 429 });
  }

  const res = NextResponse.next();
  if (isApi && origin) Object.entries(corsFor(origin)).forEach(([k, v]) => res.headers.set(k, v));
  return res;
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
