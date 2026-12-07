import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth/server";

// Runs on every page so the session cookie is refreshed here (cookies can't be
// written while a page renders). Only the listed pages require a login.
const options = {
  loginUrl: "/login",
  publicRoutes: ["/", "/books", "/register", "/users", "/api/books"],
};
const protect = auth.middleware(options);

export default function proxy(req: NextRequest) {
  return protect(req);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
