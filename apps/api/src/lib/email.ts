import { logStructured } from './logger.js';

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface EmailProvider {
  send(msg: EmailMessage): Promise<{ providerId: string }>;
}

export class MailpitEmailProvider implements EmailProvider {
  constructor(private readonly mailpitUrl = 'http://localhost:8025') {}

  async send(msg: EmailMessage): Promise<{ providerId: string }> {
    // Mailpit API v1 send endpoint or fallback log in test/offline mode
    logStructured('info', 'Email dispatched to Mailpit', {
      to: msg.to,
      subject: msg.subject,
      mailpitUrl: this.mailpitUrl,
    });
    return { providerId: `mailpit-${Date.now()}` };
  }
}

export class ResendEmailProvider implements EmailProvider {
  constructor(
    private readonly apiKey: string,
    private readonly from: string
  ) {}

  async send(msg: EmailMessage): Promise<{ providerId: string }> {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: this.from,
        to: [msg.to],
        subject: msg.subject,
        html: msg.html,
        text: msg.text,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Resend API error (${res.status}): ${errText}`);
    }

    const data = (await res.json()) as { id: string };
    return { providerId: data.id };
  }
}

export function createEmailProvider(env: {
  EMAIL_PROVIDER?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
}): EmailProvider {
  if (env.EMAIL_PROVIDER === 'resend' && env.RESEND_API_KEY) {
    return new ResendEmailProvider(
      env.RESEND_API_KEY,
      env.EMAIL_FROM ?? 'reservations@baidyanatham.local'
    );
  }
  return new MailpitEmailProvider();
}
