import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  // Only reached once `authorized` (below) has already let the request through, so it
  // never needs to re-check auth itself - it just handles the setup-pseudo redirect.
  function middleware(req) {
    const token = req.nextauth.token;
    const { pathname } = req.nextUrl;

    // Redirect users who already finished onboarding away from setup-pseudo.
    if (pathname === "/auth/setup-pseudo" && token && !token.isNewUser) {
      return NextResponse.redirect(new URL("/", req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const { pathname } = req.nextUrl;

        // Routes sensibles nécessitent un token
        const protectedRoutes = [
          "/api/chat",
          "/api/image",
          "/api/collections",
          "/collections",
          "/decks",
        ];
        const isProtectedRoute = protectedRoutes.some((route) =>
          pathname.startsWith(route),
        );

        if (isProtectedRoute) {
          return !!token;
        }

        // Toutes les autres routes sont autorisées
        return true;
      },
    },
  },
);

export const config = {
  matcher: [
    // Protéger les APIs sensibles, la page collections, decks et setup-pseudo
    "/api/chat/:path*",
    "/api/image/:path*",
    "/api/collections/:path*",
    "/collections",
    "/decks/:path*",
    "/auth/setup-pseudo",
  ],
};
