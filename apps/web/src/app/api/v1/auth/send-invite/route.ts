import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { setHotelManagerEmail } from "@/lib/auth/password-store";

const InviteSchema = z.object({
  propertySlug: z.string().min(1),
  propertyName: z.string().optional(),
  managerEmail: z.string().email(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = InviteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Valid propertySlug and managerEmail are required." },
        { status: 400 }
      );
    }

    const { propertySlug, propertyName, managerEmail } = parsed.data;
    const normalizedEmail = managerEmail.trim().toLowerCase();
    setHotelManagerEmail(propertySlug, normalizedEmail);

    const origin =
      process.env.APP_URL ||
      req.nextUrl.origin ||
      "http://localhost:3000";
    const setupUrl = `${origin}/login?role=hotel_manager&propertySlug=${encodeURIComponent(
      propertySlug
    )}&email=${encodeURIComponent(normalizedEmail)}&setup=1`;

    let emailSent = false;
    const resendKey = process.env.RESEND_API_KEY;
    if (resendKey) {
      const emailRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM || "noreply@hotelflow.io",
          to: [normalizedEmail],
          subject: `Set your Hotel Manager password for ${propertyName || propertySlug}`,
          html: `<p>Welcome to HotelFlow!</p><p>Your hotel <strong>${
            propertyName || propertySlug
          }</strong> has been onboarded (Property Id: <code>${propertySlug}</code>).</p><p><a href="${setupUrl}">Click here to set your Hotel Manager password</a> and sign in.</p>`,
        }),
      });
      emailSent = emailRes.ok;
    } else {
      console.info(`[HotelFlow Invite] To: ${normalizedEmail} | Setup URL: ${setupUrl}`);
    }

    return NextResponse.json({
      data: {
        managerEmail: normalizedEmail,
        setupUrl,
        emailSent,
      },
    });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
