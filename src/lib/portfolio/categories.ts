import { siteConfig } from "@config";

export function categoryLabel(key: string): string {
  return siteConfig.portfolioCategories.find((c) => c.key === key)?.label ?? key;
}
