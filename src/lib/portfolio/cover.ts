import { parseVideoUrl, providerThumbnail } from "@/lib/video";
import type { PortfolioItem } from "./types";

/** Best available cover image: uploaded thumbnail → provider thumbnail → first gallery image. */
export function coverImage(item: Pick<PortfolioItem, "thumbnail_url" | "video_url" | "gallery">) {
  if (item.thumbnail_url) return item.thumbnail_url;
  const video = parseVideoUrl(item.video_url);
  if (video) return providerThumbnail(video);
  return item.gallery[0] ?? null;
}
