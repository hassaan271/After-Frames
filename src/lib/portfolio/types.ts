export type PortfolioMetric = { label: string; value: string };

/** Public shape of a portfolio item (mirrors the portfolio_items table). */
export type PortfolioItem = {
  id: string;
  slug: string;
  title: string;
  client_name: string | null;
  category: string;
  tags: string[];
  summary: string;
  goal: string;
  result: string;
  metrics: PortfolioMetric[];
  video_url: string | null;
  thumbnail_url: string | null;
  gallery: string[];
  live_url: string | null;
  year: number | null;
  is_featured: boolean;
  sort_order: number;
  is_published: boolean;
};

export const PORTFOLIO_COLUMNS =
  "id, slug, title, client_name, category, tags, summary, goal, result, metrics, video_url, thumbnail_url, gallery, live_url, year, is_featured, sort_order, is_published";
