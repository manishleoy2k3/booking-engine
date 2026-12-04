import { NextResponse } from "next/server";
import { getSessionContext, SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { revokeUserSessions } from "@/lib/auth/password-store";
import { createSupabaseServerClient } from "@/lib/auth/supabase";

export async function POST() {
  try {
    const { actor } = await getSessionContext();
    if (actor?.userId) {
      revokeUserSessions(actor.userId);
    }
  } catch {
    // Ignore errors during logout
  }

  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    try {
      const supabase = await createSupabaseServerClient();
      await supabase.auth.signOut();
    } catch {
      // Ignore Supabase signOut errors during logout
    }
  }

  const res = NextResponse.json({ data: { loggedOut: true } });
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
