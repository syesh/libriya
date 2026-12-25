import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { sanitizeRedirectPath } from "@/lib/bookUtils";

const AUTH_CODE_REGEX = /^[a-zA-Z0-9._-]{8,256}$/;

function noStoreRedirect(url) {
  const res = NextResponse.redirect(url);
  res.headers.set("Cache-Control", "no-store, max-age=0");
  return res;
}

export async function GET(request) {
  const { searchParams, origin } = request.nextUrl;
  const rawCode = searchParams.get("code") || "";
  const nextPath = sanitizeRedirectPath(searchParams.get("next") || "/library");

  if (AUTH_CODE_REGEX.test(rawCode)) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(rawCode);
      if (!error) {
        return noStoreRedirect(`${origin}${nextPath}`);
      }
    }
  }

  return noStoreRedirect(`${origin}/?auth_error=callback_failed`);
}
