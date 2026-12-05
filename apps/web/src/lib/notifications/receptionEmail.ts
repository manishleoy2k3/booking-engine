import nodemailer from "nodemailer";

export interface ReceptionBookingEmailPayload {
  toEmail: string | null | undefined;
  propertyName: string;
  bookingReference: string;
  guestName: string;
  guestEmail: string;
  guestPhone?: string | null;
  roomTypeName: string;
  roomsCount: number;
  checkIn: string;
  checkOut: string;
  totalAmountMinor: number;
  currency: string;
  paymentMethod: string;
  paymentReference?: string | null;
}

export async function sendReceptionBookingConfirmationEmail(
  payload: ReceptionBookingEmailPayload
): Promise<void> {
  const recipient = payload.toEmail?.trim() || process.env.RECEPTION_EMAIL?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();

  if (!recipient || !smtpUser || !smtpPass) {
    console.warn(
      "[receptionEmail] Skipping email: missing recipient, SMTP_USER, or SMTP_PASS."
    );
    return;
  }

  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 587);
  const from = process.env.SMTP_FROM?.trim() || `HotelFlow <${smtpUser}>`;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  const amountFormatted = `${payload.currency} ${(payload.totalAmountMinor / 100).toLocaleString("en-IN")}`;
  const subject = `New Confirmed Booking: ${payload.bookingReference} — ${payload.guestName}`;

  const text = [
    `New Confirmed Booking at ${payload.propertyName}`,
    ``,
    `Booking Reference: ${payload.bookingReference}`,
    `Guest: ${payload.guestName} (${payload.guestEmail}${payload.guestPhone ? `, ${payload.guestPhone}` : ""})`,
    `Room: ${payload.roomTypeName} x ${payload.roomsCount}`,
    `Check-in: ${payload.checkIn}`,
    `Check-out: ${payload.checkOut}`,
    `Amount Paid: ${amountFormatted}`,
    `Payment Method: ${payload.paymentMethod}${payload.paymentReference ? ` (${payload.paymentReference})` : ""}`,
  ].join("\n");

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a;">
      <h2 style="color: #4f46e5; margin-bottom: 4px;">New Confirmed Booking</h2>
      <p style="margin-top: 0; color: #475569; font-size: 14px;">${payload.propertyName} — Reception Alert</p>
      <table style="width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 14px;">
        <tr><td style="padding: 8px 0; color: #64748b;">Reference</td><td style="padding: 8px 0; font-weight: 600;">${payload.bookingReference}</td></tr>
        <tr><td style="padding: 8px 0; color: #64748b;">Guest</td><td style="padding: 8px 0;">${payload.guestName} (${payload.guestEmail}${payload.guestPhone ? `, ${payload.guestPhone}` : ""})</td></tr>
        <tr><td style="padding: 8px 0; color: #64748b;">Room</td><td style="padding: 8px 0;">${payload.roomTypeName} × ${payload.roomsCount}</td></tr>
        <tr><td style="padding: 8px 0; color: #64748b;">Check-in</td><td style="padding: 8px 0;">${payload.checkIn}</td></tr>
        <tr><td style="padding: 8px 0; color: #64748b;">Check-out</td><td style="padding: 8px 0;">${payload.checkOut}</td></tr>
        <tr><td style="padding: 8px 0; color: #64748b;">Amount Paid</td><td style="padding: 8px 0; font-weight: 600; color: #059669;">${amountFormatted}</td></tr>
        <tr><td style="padding: 8px 0; color: #64748b;">Payment</td><td style="padding: 8px 0;">${payload.paymentMethod}${payload.paymentReference ? ` (${payload.paymentReference})` : ""}</td></tr>
      </table>
    </div>
  `;

  try {
    await transporter.sendMail({ from, to: recipient, subject, text, html });
  } catch (err) {
    console.error("[receptionEmail] Failed to send email:", err);
  }
}
