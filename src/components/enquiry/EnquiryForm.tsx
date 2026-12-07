"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { siteConfig } from "@config";
import { submitEnquiry } from "@/lib/leads/actions";
import type { EnquiryFields, EnquiryState } from "@/lib/leads/schema";
import { buttonClass, Arrow } from "@/components/ui/Button";
import { whatsappLink } from "@/lib/contact";
import { cn } from "@/lib/utils";

const initial: EnquiryState = { status: "idle" };
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign"] as const;

const inputClass =
  "w-full rounded-xl border border-line bg-surface px-4 py-3.5 text-base text-fg placeholder:text-muted/60 transition-colors focus:border-accent focus:outline-none aria-[invalid=true]:border-accent";

export function EnquiryForm({ defaultService }: { defaultService?: string }) {
  const [state, action, pending] = useActionState(submitEnquiry, initial);
  const formRef = useRef<HTMLFormElement>(null);
  const mountedAt = useRef(0);

  // Filled on the client only (keeps the page statically prerenderable).
  // Re-applied after each submit because React resets the form.
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    const set = (name: string, value: string) => {
      const input = form.elements.namedItem(name);
      if (input instanceof HTMLInputElement) input.value = value;
    };
    if (!mountedAt.current) mountedAt.current = performance.now();
    const p = new URLSearchParams(window.location.search);
    for (const k of UTM_KEYS) set(k, p.get(k) ?? "");
  }, [state]);

  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const values = state.status === "error" ? (state.values ?? {}) : {};
  const v = (k: EnquiryFields) => values[k];

  if (state.status === "success") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-line bg-surface p-8 sm:p-12"
        role="status"
      >
        <span className="grid size-14 place-items-center rounded-full bg-accent text-accent-fg">
          <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
            <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <h2 className="mt-6 font-display text-4xl font-bold tracking-tight">
          Thanks{state.name ? `, ${state.name}` : ""}. We&apos;ve got it.
        </h2>
        <p className="mt-3 max-w-lg text-lg text-muted">
          We read every enquiry personally and usually reply within one working day. If it&apos;s
          urgent, message us on WhatsApp.
        </p>
        <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className={buttonClass("outline", "mt-8")}>
          Message on WhatsApp <Arrow />
        </a>
      </motion.div>
    );
  }

  return (
    <form
      ref={formRef}
      action={action}
      noValidate
      className="space-y-8"
      onSubmit={(e) => {
        // Time spent on the form (immune to wrong device clocks). Bots submit instantly.
        const input = e.currentTarget.elements.namedItem("elapsed_ms");
        if (input instanceof HTMLInputElement) {
          input.value = String(Math.round(performance.now() - mountedAt.current));
        }
      }}
    >
      {/* anti-spam: hidden honeypot + fill time */}
      <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden">
        <label>
          Company website
          <input type="text" name="company_website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <input type="hidden" name="elapsed_ms" defaultValue="" />
      {UTM_KEYS.map((k) => (
        <input key={k} type="hidden" name={k} defaultValue="" />
      ))}

      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Your name" error={errors.name} htmlFor="name">
          <input id="name" name="name" autoComplete="name" required defaultValue={v("name")}
            aria-invalid={!!errors.name} placeholder="Priya Sharma" className={inputClass} />
        </Field>
        <Field label="Email" error={errors.email} htmlFor="email">
          <input id="email" name="email" type="email" autoComplete="email" required defaultValue={v("email")}
            aria-invalid={!!errors.email} placeholder="you@company.com" className={inputClass} />
        </Field>
        <Field label="WhatsApp number" hint="Optional. Include your country code, e.g. +44" error={errors.whatsapp} htmlFor="whatsapp">
          <input id="whatsapp" name="whatsapp" type="tel" inputMode="tel" autoComplete="tel" defaultValue={v("whatsapp")}
            aria-invalid={!!errors.whatsapp} placeholder="+91 98765 43210" className={inputClass} />
        </Field>
        <Field label="Service needed" error={errors.service} htmlFor="service">
          <select id="service" name="service" required defaultValue={v("service") ?? defaultService ?? ""}
            aria-invalid={!!errors.service} className={cn(inputClass, "appearance-none")}>
            <option value="" disabled>Choose a service</option>
            {siteConfig.enquiryServices.map((s) => (
              <option key={s.key} value={s.key}>{s.label}</option>
            ))}
          </select>
        </Field>
      </div>

      <ChoiceGroup legend="Budget range" error={errors.budget_range}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {siteConfig.budgets.map((b) => (
            <Choice key={b.key} name="budget_range" value={b.key} defaultChecked={v("budget_range") === b.key}>
              <span className="block font-semibold">{b.inr}</span>
              <span className="block text-sm text-muted">{b.usd}</span>
            </Choice>
          ))}
        </div>
      </ChoiceGroup>

      <ChoiceGroup legend="Timeline" error={errors.timeline}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {siteConfig.timelines.map((t) => (
            <Choice key={t.key} name="timeline" value={t.key} defaultChecked={v("timeline") === t.key}>
              <span className="block font-semibold">{t.label}</span>
            </Choice>
          ))}
        </div>
      </ChoiceGroup>

      <Field label="Tell us about the project" error={errors.description} htmlFor="description">
        <textarea id="description" name="description" rows={6} required defaultValue={v("description")}
          aria-invalid={!!errors.description}
          placeholder="What are you making, who is it for, and what does success look like?"
          className={cn(inputClass, "resize-y")} />
      </Field>

      <AnimatePresence>
        {state.status === "error" && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            role="alert" className="rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm">
            {state.message}
          </motion.p>
        )}
      </AnimatePresence>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <button type="submit" disabled={pending} className={buttonClass("primary", "w-full py-4 text-base sm:w-auto")}>
          {pending ? "Sending…" : "Send enquiry"}
          {!pending && <Arrow />}
        </button>
        <p className="text-sm text-muted">We usually reply within one working day.</p>
      </div>
    </form>
  );
}

function Field({ label, hint, error, htmlFor, children }: {
  label: string; hint?: string; error?: string; htmlFor: string; children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-2 block text-sm font-medium">{label}</label>
      {children}
      {error ? (
        <p className="mt-2 text-sm text-accent">{error}</p>
      ) : hint ? (
        <p className="mt-2 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

function ChoiceGroup({ legend, error, children }: { legend: string; error?: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-medium">{legend}</legend>
      {children}
      {error && <p className="mt-2 text-sm text-accent">{error}</p>}
    </fieldset>
  );
}

function Choice({ name, value, defaultChecked, children }: {
  name: string; value: string; defaultChecked?: boolean; children: ReactNode;
}) {
  return (
    <label className="relative cursor-pointer">
      <input type="radio" name={name} value={value} defaultChecked={defaultChecked} className="peer sr-only" />
      <span className="block rounded-xl border border-line bg-surface px-4 py-3.5 transition-colors hover:border-fg peer-checked:border-accent peer-checked:bg-accent/10 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">
        {children}
      </span>
    </label>
  );
}
