import type { Metadata } from "next";
import { LoginForm } from "@/components/admin/LoginForm";
import { Logo } from "@/components/layout/Logo";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="grain relative flex flex-1 items-center justify-center overflow-hidden px-5 py-16">
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-accent/15 blur-[140px]" />
      <div className="relative w-full max-w-sm">
        <Logo />
        <h1 className="mt-10 font-display text-4xl font-bold tracking-tight">Admin sign in</h1>
        <p className="mt-2 text-muted">Leads, clients and portfolio.</p>
        <LoginForm />
      </div>
    </main>
  );
}
