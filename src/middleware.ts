import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

async function readToken(req: NextRequest) {
  const secret = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;
  // Over https Auth.js names its cookie "__Secure-authjs.session-token", locally "authjs.session-token".
  return (
    (await getToken({ req, secret, secureCookie: true })) ?? (await getToken({ req, secret, secureCookie: false }))
  );
}

export default async function middleware(req: NextRequest) {
  const { pathname, searchParams, origin } = req.nextUrl;
  const token = await readToken(req);

  if (pathname === "/login") {
    if (token?.role && !searchParams.has("session")) {
      return NextResponse.redirect(new URL(`/${token.role.toLowerCase()}`, origin));
    }
    return NextResponse.next();
  }

  if (!token?.role) {
    const loginUrl = new URL("/login", origin);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const home = `/${token.role.toLowerCase()}`;
  const isOwnArea = pathname === home || pathname.startsWith(`${home}/`) || pathname.startsWith("/account");
  return isOwnArea ? NextResponse.next() : NextResponse.redirect(new URL(home, origin));
}

export const config = {
  matcher: ["/admin/:path*", "/faculty/:path*", "/student/:path*", "/account/:path*", "/login"],
};
