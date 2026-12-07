import "server-only";
import { Resend } from "resend";
import { siteConfig } from "@config";
import { emailReady, notifyEnv } from "./env";

export type SendResult = { ok: true; id?: string } | { ok: false; error: string; skipped?: boolean };

let client: Resend | null = null;
const resend = () => (client ??= new Resend(notifyEnv.resendKey));

/** Sends one email through Resend. Never throws. */
export async function sendEmail(opts: {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  idempotencyKey?: string;
}): Promise<SendResult> {
  if (!emailReady()) return { ok: false, skipped: true, error: "Email not configured (RESEND_API_KEY / EMAIL_FROM)" };
  try {
    const { data, error } = await resend().emails.send(
      {
        from: notifyEnv.emailFrom,
        to: opts.to,
        subject: opts.subject,
        html: opts.html,
        text: opts.text,
        replyTo: opts.replyTo ?? siteConfig.contact.email,
      },
      opts.idempotencyKey ? { idempotencyKey: opts.idempotencyKey } : undefined,
    );
    if (error) return { ok: false, error: error.message };
    return { ok: true, id: data?.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Email failed" };
  }
}
