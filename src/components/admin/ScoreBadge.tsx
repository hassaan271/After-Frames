import { siteConfig } from "@config";
import { cn } from "@/lib/utils";

/** Lead score pill. Hot leads (>= threshold) are highlighted. */
export function ScoreBadge({ score, size = "sm" }: { score: number; size?: "sm" | "lg" }) {
  const hot = score >= siteConfig.scoring.hotThreshold;
  return (
    <span
      title={hot ? `Hot lead: score ${score}/100` : `Score ${score}/100`}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full font-semibold tabular-nums",
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-3 py-1 text-sm",
        hot
          ? "bg-highlight text-bg"
          : score >= 50
            ? "bg-surface-raised text-fg"
            : "bg-surface-raised text-muted",
      )}
    >
      {hot && (
        <svg viewBox="0 0 16 16" className={size === "sm" ? "size-3" : "size-3.5"} fill="currentColor" aria-hidden>
          <path d="M8.6 1c.3 2.2-1 3.4-2 4.6C5.5 6.9 4.5 8 4.5 10a3.5 3.5 0 0 0 7 0c0-1.2-.4-2-1-2.8.1 1-.3 1.8-1 2.1.3-2.6-.2-5.7-.9-8.3Z" />
        </svg>
      )}
      {hot ? "Hot " : ""}
      {score}
    </span>
  );
}
