export type VideoInfo =
  | { provider: "youtube"; id: string }
  | { provider: "vimeo"; id: string };

/** Parses a YouTube or Vimeo URL. Returns null for anything else. */
export function parseVideoUrl(url: string | null | undefined): VideoInfo | null {
  if (!url) return null;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\.|^m\./, "");

  if (host === "youtu.be") {
    const id = u.pathname.slice(1).split("/")[0];
    return id ? { provider: "youtube", id } : null;
  }
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const v = u.searchParams.get("v");
    if (v) return { provider: "youtube", id: v };
    const m = u.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{6,})/);
    return m ? { provider: "youtube", id: m[1] } : null;
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const m = u.pathname.match(/(\d{6,})/);
    return m ? { provider: "vimeo", id: m[1] } : null;
  }
  return null;
}

/** Full player embed (detail pages). */
export function embedUrl(v: VideoInfo): string {
  if (v.provider === "youtube") {
    return `https://www.youtube-nocookie.com/embed/${v.id}?rel=0&modestbranding=1&playsinline=1`;
  }
  return `https://player.vimeo.com/video/${v.id}?dnt=1&title=0&byline=0&portrait=0`;
}

/** Muted, chrome-less autoplay loop used for hover previews. */
export function previewEmbedUrl(v: VideoInfo): string {
  if (v.provider === "youtube") {
    return `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&mute=1&controls=0&loop=1&playlist=${v.id}&playsinline=1&modestbranding=1&rel=0&disablekb=1&iv_load_policy=3`;
  }
  return `https://player.vimeo.com/video/${v.id}?background=1&muted=1&autoplay=1&loop=1&dnt=1`;
}

/** Poster image straight from the provider (no upload needed). */
export function providerThumbnail(v: VideoInfo): string {
  if (v.provider === "youtube") return `https://i.ytimg.com/vi/${v.id}/maxresdefault.jpg`;
  return `https://vumbnail.com/${v.id}.jpg`;
}
