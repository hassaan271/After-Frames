"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { sendHotLeadAlert } from "@/lib/automations/jobs";
import { createServiceClient } from "@/lib/supabase/service";
import { enquirySchema, type EnquiryFields, type EnquiryState } from "./schema";
import { isHotScore, scoreLead } from "./scoring";

const MIN_FILL_MS = 3000; // bots submit instantly

/**
 * Enquiry form → lead.
 * Validates input, blocks simple bots, calculates the score on the
 * server (from site.config.ts) and saves the lead with the secret key.
 */
export async function submitEnquiry(
  _prev: EnquiryState,
  formData: FormData,
): Promise<EnquiryState> {
  const raw = Object.fromEntries(
    (["name", "email", "whatsapp", "service", "budget_range", "timeline", "description"] as const).map(
      (k) => [k, String(formData.get(k) ?? "")],
    ),
  ) as Record<EnquiryFields, string>;

  // Honeypot + timing check: pretend success so bots don't retry.
  const honeypot = String(formData.get("company_website") ?? "");
  const elapsed = Number(formData.get("elapsed_ms") || NaN);
  if (honeypot || (Number.isFinite(elapsed) && elapsed < MIN_FILL_MS)) {
    return { status: "success", name: raw.name.trim().split(" ")[0] };
  }

  const parsed = enquirySchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<EnquiryFields, string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as EnquiryFields;
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors, values: raw };
  }

  const supabase = createServiceClient();
  if (!supabase) {
    console.error("[enquiry] Supabase is not configured: set SUPABASE_SECRET_KEY");
    return {
      status: "error",
      message: "Sorry, our form isn't connected yet. Please email or WhatsApp us instead.",
      values: raw,
    };
  }

  const h = await headers();
  const lead = parsed.data;
  const { budgetScore, timelineScore, score } = scoreLead(lead.budget_range, lead.timeline);
  const country = h.get("x-vercel-ip-country");

  const { data: saved, error } = await supabase.from("leads").insert({
    name: lead.name,
    email: lead.email.toLowerCase(),
    whatsapp: lead.whatsapp,
    service: lead.service,
    budget_range: lead.budget_range,
    timeline: lead.timeline,
    description: lead.description,
    country: country && /^[A-Z]{2}$/.test(country) ? country : null,
    source: {
      referrer: h.get("referer"),
      utm_source: formData.get("utm_source") || null,
      utm_medium: formData.get("utm_medium") || null,
      utm_campaign: formData.get("utm_campaign") || null,
    },
    budget_score: budgetScore,
    timeline_score: timelineScore,
    score,
    position: -Date.now(), // newest first in the New column
  }).select("id").single();

  if (error) {
    console.error("[enquiry] insert failed:", error.message);
    return {
      status: "error",
      message: "Something went wrong while sending your enquiry. Please try again.",
      values: raw,
    };
  }

  // Hot lead → alert the team after the response is sent (the daily job retries if this fails).
  if (isHotScore(score) && saved) {
    after(() => sendHotLeadAlert(saved.id).catch((e) => console.error("[hot alert]", e)));
  }
  return { status: "success", name: lead.name.split(" ")[0] };
}
