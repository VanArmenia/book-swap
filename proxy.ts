import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth/server";

const protect = auth.middleware({ loginUrl: "/login" });

// Pages anyone can open without signing in
const PUBLIC = [
  "/",
  "/login",
  "/register",
  "/books",
  "/users",
  "/privacy",
  "/terms",
  "/api/books",
  "/wishlist",
  "/api/health",
];
const isPublic = (path: string) =>
  PUBLIC.some((p) =>
    p === "/" ? path === "/" : path === p || path.startsWith(p + "/"),
  );

export default async function proxy(req: NextRequest) {
  const res = await protect(req);
  const redirectsToLogin =
    res.status >= 300 && res.status < 400 && res.headers.has("location");
  if (isPublic(req.nextUrl.pathname) && redirectsToLogin) {
    const next = NextResponse.next();
    for (const cookie of res.headers.getSetCookie())
      next.headers.append("Set-Cookie", cookie);
    return next;
  }
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/).*)"],
};
