import { siteConfig } from "@config";

export type LeadScore = {
  budgetScore: number;
  timelineScore: number;
  score: number;
  isHot: boolean;
};

/**
 * Lead score 0–100: weighted budget points + weighted timeline urgency.
 * All numbers come from site.config.ts so they can be tuned per brand.
 */
export function scoreLead(budgetKey: string, timelineKey: string): LeadScore {
  const { budgets, timelines, scoring } = siteConfig;
  const budgetScore = budgets.find((b) => b.key === budgetKey)?.points ?? 0;
  const timelineScore = timelines.find((t) => t.key === timelineKey)?.points ?? 0;
  const score = Math.max(
    0,
    Math.min(
      100,
      Math.round(budgetScore * scoring.budgetWeight + timelineScore * scoring.timelineWeight),
    ),
  );
  return { budgetScore, timelineScore, score, isHot: isHotScore(score) };
}

export function isHotScore(score: number): boolean {
  return score >= siteConfig.scoring.hotThreshold;
}
