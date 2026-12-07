import { siteConfig } from "@config";
import { cn } from "@/lib/utils";

/** Logo mark: viewfinder corners + REC dot. Colours follow the brand variables. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 64" fill="none" aria-hidden className={cn("h-7 w-auto", className)}>
      <g stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 20V8h12" />
        <path d="M42 8h12v12" />
        <path d="M54 44v12H42" />
        <path d="M18 56H6V44" />
      </g>
      <circle cx="30" cy="32" r="8" className="fill-accent animate-rec" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="font-display text-lg font-extrabold uppercase tracking-[0.08em]">
        {siteConfig.name}
      </span>
    </span>
  );
}
