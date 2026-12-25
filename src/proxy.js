import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";

export async function proxy(request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

  if (!url.startsWith("https://") || anonKey.length <= 20) {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  // Always call getUser() (never getSession()) to securely validate & refresh the JWT
  try {
    await supabase.auth.getUser();
  } catch {
    // Non-fatal if Supabase is temporarily unreachable
  }

  const pathname = request.nextUrl.pathname;
  if (pathname === "/library" || pathname.startsWith("/auth/")) {
    supabaseResponse.headers.set("Cache-Control", "private, no-store, max-age=0");
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|api/proxy-epub|api/catalog|icons/|logo\\.png|sw\\.js|manifest\\.webmanifest|robots\\.txt|sitemap\\.xml|icon\\.png|apple-icon\\.png|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
