import { z } from "zod";
import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js/min";
import { siteConfig } from "@config";

const keys = <T extends { key: string }>(list: readonly T[]) =>
  list.map((i) => i.key) as [string, ...string[]];

/** Validation shared by the enquiry form (client) and the Server Action (server). */
export const enquirySchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(120),
  email: z.email("Please enter a valid email").trim().max(254),
  whatsapp: z
    .string()
    .trim()
    .max(25)
    .transform((value, ctx) => {
      if (!value) return null;
      const phone = parsePhoneNumberFromString(
        value,
        siteConfig.defaultPhoneCountry as CountryCode,
      );
      if (!phone || !phone.isValid()) {
        ctx.addIssue({
          code: "custom",
          message: "Please enter a valid WhatsApp number, including the country code",
        });
        return z.NEVER;
      }
      return phone.number; // E.164
    }),
  service: z.enum(keys(siteConfig.enquiryServices), { error: "Choose a service" }),
  budget_range: z.enum(keys(siteConfig.budgets), { error: "Choose a budget range" }),
  timeline: z.enum(keys(siteConfig.timelines), { error: "Choose a timeline" }),
  description: z
    .string()
    .trim()
    .min(20, "Tell us a little more (at least 20 characters)")
    .max(5000),
});

export type EnquiryInput = z.input<typeof enquirySchema>;
export type EnquiryFields = keyof EnquiryInput;

export type EnquiryState =
  | { status: "idle" }
  | { status: "success"; name: string }
  | {
      status: "error";
      message: string;
      fieldErrors?: Partial<Record<EnquiryFields, string>>;
      values?: Partial<Record<EnquiryFields, string>>;
    };
