"use client";

import { useState } from "react";
import { Cover } from "@/components/ui/Cover";
import { embedUrl, type VideoInfo } from "@/lib/video";

/** Click-to-play facade: shows the poster until clicked, so the page stays fast. */
export function VideoPlayer({
  video,
  poster,
  title,
}: {
  video: VideoInfo;
  poster: string | null;
  title: string;
}) {
  const [playing, setPlaying] = useState(false);

  return (
    <div className="relative aspect-video overflow-hidden rounded-2xl bg-surface">
      {playing ? (
        <iframe
          src={`${embedUrl(video)}&autoplay=1`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          className="absolute inset-0 size-full border-0"
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          className="group absolute inset-0 size-full"
          aria-label={`Play video: ${title}`}
        >
          <Cover
            src={poster}
            alt=""
            priority
            sizes="(min-width: 1280px) 1200px, 100vw"
            className="transition-transform duration-[1500ms] ease-cinema group-hover:scale-105"
          />
          <span className="absolute inset-0 bg-bg/30 transition-colors group-hover:bg-bg/10" />
          <span className="absolute left-1/2 top-1/2 grid size-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-accent text-accent-fg transition-transform duration-500 ease-cinema group-hover:scale-110 sm:size-24">
            <svg viewBox="0 0 24 24" className="ml-1 size-8" fill="currentColor" aria-hidden>
              <path d="M7 4.5v15l13-7.5z" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}
