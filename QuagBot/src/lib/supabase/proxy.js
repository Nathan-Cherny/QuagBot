import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import { needsMfa } from "./mfa";

// Pages anyone can see without logging in.
const PUBLIC_PATHS = ["/login", "/signup", "/about"]; // "/teacherdash"

export async function updateSession(request) {
  // The snapshot is decoded entirely in the browser; no account or AI service is needed.
  if (request.nextUrl.pathname === '/share') return NextResponse.next({ request });

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Don't put code between createServerClient and getClaims — it can cause
  // random logouts. getClaims verifies the JWT and refreshes it if needed.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;

  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.some((p) => path === p || path.startsWith(p + "/"));

  if (!user && path.startsWith('/api/')) {
    const unauthorized = NextResponse.json({ error: 'Please sign in again to use AI chat.' }, { status: 401 });
    response.cookies.getAll().forEach((cookie) => unauthorized.cookies.set(cookie));
    return unauthorized;
  }

  if (!user && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // Logged in with password but MFA code not entered yet: only /mfa is allowed.
  const mfaPending = await needsMfa(supabase, user);

  if (mfaPending && path.startsWith("/api/")) {
    const unauthorized = NextResponse.json(
      { error: "Enter your two-factor code to continue.", mfaRequired: true },
      { status: 401 }
    );
    response.cookies.getAll().forEach((cookie) => unauthorized.cookies.set(cookie));
    return unauthorized;
  }

  if (mfaPending && path !== "/mfa") {
    const url = request.nextUrl.clone();
    url.pathname = "/mfa";
    return redirectWithCookies(url, response);
  }

  if (user && !mfaPending && (path === "/login" || path === "/signup" || path === "/mfa")) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return redirectWithCookies(url, response);
  }

  // Must return this exact response so refreshed auth cookies reach the browser.
  return response;
}

// Redirects must carry any refreshed auth cookies too, or the user gets logged out.
function redirectWithCookies(url, response) {
  const redirect = NextResponse.redirect(url);
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}
