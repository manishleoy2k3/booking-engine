import { NextResponse } from "next/server";
import { getSessionContext, SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { revokeUserSessions } from "@/lib/auth/password-store";

export async function POST() {
  try {
    const { actor } = await getSessionContext();
    if (actor?.userId) {
      revokeUserSessions(actor.userId);
    }
  } catch {
    // Ignore errors during logout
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
