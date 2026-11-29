import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { perMinute } from "@/lib/ratelimit";

const isPublic = createRouteMatcher(["/", "/sign-in(.*)", "/sign-up(.*)"]);
const ORIGIN = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
const cors = {
  "Access-Control-Allow-Origin": ORIGIN,
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export default clerkMiddleware(async (auth, req) => {
  const isApi = req.nextUrl.pathname.startsWith("/api");

  // CORS: only our own site may call the API
  if (isApi) {
    const origin = req.headers.get("origin");
    if (origin && origin !== ORIGIN) {
      return new NextResponse("Forbidden origin", { status: 403 });
    }
    if (req.method === "OPTIONS") {
      return new NextResponse(null, { status: 204, headers: cors });
    }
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
  if (isApi) Object.entries(cors).forEach(([k, v]) => res.headers.set(k, v));
  return res;
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
