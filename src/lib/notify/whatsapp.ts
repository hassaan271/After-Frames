import "server-only";
import { notifyEnv, whatsappReady } from "./env";
import type { SendResult } from "./email";

const API = "https://graph.facebook.com/v21.0";

/**
 * Sends a WhatsApp message to the admin's number via the WhatsApp Business Cloud API.
 *
 * WhatsApp only allows free-form text if the recipient messaged your business number
 * in the last 24 hours. Otherwise an approved *template* is required, so set
 * WHATSAPP_TEMPLATE_NAME to a template with {{1}} = the alert text.
 */
export async function sendWhatsAppAlert(text: string): Promise<SendResult> {
  if (!whatsappReady()) return { ok: false, skipped: true, error: "WhatsApp not configured" };

  const message = notifyEnv.whatsappTemplate
    ? {
        type: "template",
        template: {
          name: notifyEnv.whatsappTemplate,
          language: { code: notifyEnv.whatsappTemplateLang },
          components: [{ type: "body", parameters: [{ type: "text", text: text.slice(0, 1000) }] }],
        },
      }
    : { type: "text", text: { preview_url: false, body: text.slice(0, 4000) } };

  try {
    const res = await fetch(`${API}/${notifyEnv.whatsappPhoneId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${notifyEnv.whatsappToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", to: notifyEnv.whatsappAlertTo, ...message }),
    });
    const json = (await res.json().catch(() => ({}))) as { messages?: { id: string }[]; error?: { message?: string } };
    if (!res.ok) return { ok: false, error: json.error?.message ?? `WhatsApp API error ${res.status}` };
    return { ok: true, id: json.messages?.[0]?.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "WhatsApp failed" };
  }
}
