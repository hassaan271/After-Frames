"use client";

import { useActionState } from "react";
import { signIn, type LoginState } from "@/lib/auth-actions";
import { buttonClass } from "@/components/ui/Button";

const input =
  "w-full rounded-xl border border-line bg-surface px-4 py-3.5 text-base text-fg placeholder:text-muted/60 focus:border-accent focus:outline-none";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, {});

  return (
    <form
      action={action}
      className="mt-8 space-y-5"
      onSubmit={(e) => {
        const next = new URLSearchParams(window.location.search).get("next") ?? "";
        const field = e.currentTarget.elements.namedItem("next");
        if (field instanceof HTMLInputElement) field.value = next;
      }}
    >
      <input type="hidden" name="next" defaultValue="" />
      <div>
        <label htmlFor="email" className="mb-2 block text-sm font-medium">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required
          defaultValue={state.email} className={input} />
      </div>
      <div>
        <label htmlFor="password" className="mb-2 block text-sm font-medium">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={input} />
      </div>
      {state.error && (
        <p role="alert" className="rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm">{state.error}</p>
      )}
      <button type="submit" disabled={pending} className={buttonClass("primary", "w-full py-4 text-base")}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
