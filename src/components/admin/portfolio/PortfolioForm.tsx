"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { siteConfig } from "@config";
import { savePortfolioItem, deletePortfolioItem, type PortfolioInput } from "@/lib/portfolio/actions";
import type { PortfolioItem, PortfolioMetric } from "@/lib/portfolio/types";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { parseVideoUrl, providerThumbnail } from "@/lib/video";
import { Cover } from "@/components/ui/Cover";
import { AdminHeader, FieldLabel, fieldClass } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

const MAX_MB = 10;
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100);

type State = Omit<PortfolioItem, "id" | "tags" | "year"> & { tags: string; year: string };

function toState(item?: PortfolioItem): State {
  return {
    slug: item?.slug ?? "",
    title: item?.title ?? "",
    client_name: item?.client_name ?? "",
    category: item?.category ?? siteConfig.portfolioCategories[0].key,
    tags: item?.tags.join(", ") ?? "",
    summary: item?.summary ?? "",
    goal: item?.goal ?? "",
    result: item?.result ?? "",
    metrics: item?.metrics.length ? item.metrics : [{ label: "", value: "" }],
    video_url: item?.video_url ?? "",
    thumbnail_url: item?.thumbnail_url ?? "",
    gallery: item?.gallery ?? [],
    live_url: item?.live_url ?? "",
    year: item?.year ? String(item.year) : "",
    is_featured: item?.is_featured ?? false,
    is_published: item?.is_published ?? false,
    sort_order: item?.sort_order ?? 0,
  };
}

/** Upload images into portfolio/items/<itemId>/ and return their public URLs. */
async function uploadImages(itemId: string, files: FileList | File[]) {
  const supabase = createBrowserSupabase();
  const urls: string[] = [];
  for (const file of Array.from(files)) {
    if (!TYPES.includes(file.type)) throw new Error(`${file.name}: use JPG, PNG, WebP, AVIF or GIF`);
    if (file.size > MAX_MB * 1024 * 1024) throw new Error(`${file.name} is larger than ${MAX_MB} MB`);
    const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `items/${itemId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from("portfolio").upload(path, file, {
      contentType: file.type,
      cacheControl: "31536000",
      upsert: false,
    });
    if (error) throw new Error(`${file.name}: ${error.message}`);
    urls.push(supabase.storage.from("portfolio").getPublicUrl(path).data.publicUrl);
  }
  return urls;
}

export function PortfolioForm({ item, newId }: { item?: PortfolioItem; newId?: string }) {
  const router = useRouter();
  const itemId = item?.id ?? newId!;
  const isNew = !item;
  const [s, setS] = useState<State>(() => toState(item));
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [uploading, setUploading] = useState<"thumb" | "gallery" | null>(null);
  const [pending, startTransition] = useTransition();
  const thumbInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);

  const set = <K extends keyof State>(key: K, value: State[K]) => setS((prev) => ({ ...prev, [key]: value }));
  const video = parseVideoUrl(s.video_url);
  const preview = s.thumbnail_url || (video ? providerThumbnail(video) : s.gallery[0]) || null;

  const upload = async (kind: "thumb" | "gallery", files: FileList | null) => {
    if (!files?.length) return;
    setUploading(kind);
    setMessage(null);
    try {
      const urls = await uploadImages(itemId, files);
      if (kind === "thumb") set("thumbnail_url", urls[0]);
      else setS((prev) => ({ ...prev, gallery: [...prev.gallery, ...urls] }));
    } catch (e) {
      setMessage({ tone: "error", text: e instanceof Error ? e.message : "Upload failed" });
    } finally {
      setUploading(null);
    }
  };

  const moveImage = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= s.gallery.length) return;
    const g = [...s.gallery];
    [g[i], g[j]] = [g[j], g[i]];
    set("gallery", g);
  };

  const save = (publish?: boolean) => {
    const input: PortfolioInput = {
      id: itemId,
      title: s.title,
      slug: s.slug || slugify(s.title),
      client_name: s.client_name ?? "",
      category: s.category,
      tags: s.tags.split(",").map((t) => t.trim()).filter(Boolean),
      summary: s.summary,
      goal: s.goal,
      result: s.result,
      metrics: s.metrics.filter((m) => m.label.trim() && m.value.trim()),
      video_url: s.video_url ?? "",
      thumbnail_url: s.thumbnail_url ?? "",
      gallery: s.gallery,
      live_url: s.live_url ?? "",
      year: s.year ? Number(s.year) : null,
      is_featured: s.is_featured,
      is_published: publish ?? s.is_published,
      sort_order: s.sort_order,
    };
    setMessage(null);
    startTransition(async () => {
      const res = await savePortfolioItem(input, isNew);
      if (!res.ok) return setMessage({ tone: "error", text: res.error });
      if (publish !== undefined) set("is_published", publish);
      if (isNew) router.replace(`/admin/portfolio/${res.data}`);
      else setMessage({ tone: "ok", text: input.is_published ? "Saved. The live site is updated." : "Saved as hidden (not visible on the site)." });
    });
  };

  const remove = () => {
    if (!window.confirm(`Delete "${s.title || "this item"}" and its uploaded images? This can't be undone.`)) return;
    startTransition(async () => {
      const res = await deletePortfolioItem(itemId);
      if (res.ok) router.push("/admin/portfolio");
      else setMessage({ tone: "error", text: res.error });
    });
  };

  return (
    <form
      className="flex flex-1 flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <AdminHeader
        title={isNew ? "New portfolio item" : s.title || "Untitled"}
        subtitle={
          <span>
            <Link href="/admin/portfolio" className="hover:text-fg">← Portfolio</Link>
            {" · "}
            {s.is_published ? <span className="text-emerald-300">Published</span> : "Hidden"}
            {!isNew && s.is_published && (
              <> · <Link href={`/portfolio/${s.slug}`} target="_blank" className="hover:text-fg">View live ↗</Link></>
            )}
          </span>
        }
        actions={
          <>
            <button type="submit" disabled={pending || !!uploading}
              className="rounded-full border border-line px-4 py-2 text-sm font-semibold hover:border-fg disabled:opacity-50">
              {pending ? "Saving…" : "Save"}
            </button>
            <button type="button" disabled={pending || !!uploading} onClick={() => save(!s.is_published)}
              className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-fg hover:bg-accent-hover disabled:opacity-50">
              {s.is_published ? "Save & unpublish" : "Save & publish"}
            </button>
          </>
        }
      />

      {message && (
        <p role={message.tone === "error" ? "alert" : "status"}
          className={cn("mx-4 mt-4 rounded-xl border px-4 py-3 text-sm sm:mx-6",
            message.tone === "error" ? "border-accent/40 bg-accent/10" : "border-emerald-400/30 bg-emerald-400/5")}>
          {message.text}
        </p>
      )}

      <div className="grid gap-8 px-4 py-6 sm:px-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <section className="grid gap-4 rounded-2xl border border-line bg-surface/50 p-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <FieldLabel htmlFor="title">Title *</FieldLabel>
              <input id="title" required value={s.title} className={fieldClass}
                onChange={(e) => {
                  set("title", e.target.value);
                  if (!slugTouched) set("slug", slugify(e.target.value));
                }} />
            </div>
            <div className="sm:col-span-2">
              <FieldLabel htmlFor="slug">URL</FieldLabel>
              <div className="flex items-center gap-2 text-sm text-muted">
                <span className="shrink-0">/portfolio/</span>
                <input id="slug" value={s.slug} className={fieldClass}
                  onChange={(e) => { setSlugTouched(true); set("slug", slugify(e.target.value)); }} />
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="category">Category *</FieldLabel>
              <select id="category" value={s.category} onChange={(e) => set("category", e.target.value)} className={fieldClass}>
                {siteConfig.portfolioCategories.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="client">Client name</FieldLabel>
              <input id="client" value={s.client_name ?? ""} onChange={(e) => set("client_name", e.target.value)} className={fieldClass} />
            </div>
            <div>
              <FieldLabel htmlFor="year">Year</FieldLabel>
              <input id="year" inputMode="numeric" maxLength={4} value={s.year} placeholder="2026"
                onChange={(e) => set("year", e.target.value.replace(/\D/g, ""))} className={fieldClass} />
            </div>
            <div>
              <FieldLabel htmlFor="tags">Tags (comma separated)</FieldLabel>
              <input id="tags" value={s.tags} placeholder="Brand film, Colour grade" onChange={(e) => set("tags", e.target.value)} className={fieldClass} />
            </div>
            <div className="sm:col-span-2">
              <FieldLabel htmlFor="summary">Short summary (grid card)</FieldLabel>
              <input id="summary" value={s.summary} maxLength={400} onChange={(e) => set("summary", e.target.value)} className={fieldClass} />
            </div>
            <div className="sm:col-span-2">
              <FieldLabel htmlFor="goal">The client&apos;s goal</FieldLabel>
              <textarea id="goal" rows={3} value={s.goal} onChange={(e) => set("goal", e.target.value)} className={fieldClass} />
            </div>
            <div className="sm:col-span-2">
              <FieldLabel htmlFor="result">The result</FieldLabel>
              <textarea id="result" rows={3} value={s.result} onChange={(e) => set("result", e.target.value)} className={fieldClass} />
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-surface/50 p-5">
            <FieldLabel>Result metrics (up to 6)</FieldLabel>
            <div className="space-y-2">
              {s.metrics.map((m, i) => (
                <div key={i} className="flex gap-2">
                  <input aria-label="Metric value" placeholder="2.4M" value={m.value} className={cn(fieldClass, "w-32")}
                    onChange={(e) => set("metrics", s.metrics.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} />
                  <input aria-label="Metric label" placeholder="Views in week one" value={m.label} className={fieldClass}
                    onChange={(e) => set("metrics", s.metrics.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
                  <button type="button" aria-label="Remove metric" onClick={() => set("metrics", s.metrics.filter((_, j) => j !== i))}
                    className="shrink-0 rounded-xl px-3 text-muted hover:text-accent">✕</button>
                </div>
              ))}
            </div>
            {s.metrics.length < 6 && (
              <button type="button" onClick={() => set("metrics", [...s.metrics, { label: "", value: "" } as PortfolioMetric])}
                className="mt-3 text-sm text-accent hover:underline">+ Add metric</button>
            )}
          </section>

          <section className="grid gap-4 rounded-2xl border border-line bg-surface/50 p-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <FieldLabel htmlFor="video">Video link (YouTube or Vimeo)</FieldLabel>
              <input id="video" type="url" value={s.video_url ?? ""} placeholder="https://www.youtube.com/watch?v=…"
                onChange={(e) => set("video_url", e.target.value)}
                className={cn(fieldClass, s.video_url && !video && "border-accent")} />
              <p className="mt-1.5 text-xs text-muted">
                {s.video_url ? (video ? `✓ ${video.provider === "youtube" ? "YouTube" : "Vimeo"} video detected` : "Not a YouTube or Vimeo link") : "Videos are embedded from YouTube/Vimeo, never uploaded."}
              </p>
            </div>
            <div className="sm:col-span-2">
              <FieldLabel htmlFor="live">Live website link</FieldLabel>
              <input id="live" type="url" value={s.live_url ?? ""} placeholder="https://client-site.com" onChange={(e) => set("live_url", e.target.value)} className={fieldClass} />
            </div>
          </section>

          {!isNew && (
            <button type="button" onClick={remove} className="text-sm text-muted hover:text-accent">Delete this item</button>
          )}
        </div>

        <aside className="space-y-6">
          <section className="rounded-2xl border border-line bg-surface/50 p-5">
            <FieldLabel>Thumbnail</FieldLabel>
            <div className="relative aspect-video overflow-hidden rounded-xl bg-bg">
              <Cover src={preview} alt="" sizes="480px" />
              {!s.thumbnail_url && preview && (
                <span className="absolute left-2 top-2 rounded-full bg-bg/80 px-2 py-0.5 text-[11px] text-muted">
                  {video ? "Using video thumbnail" : "Using first gallery image"}
                </span>
              )}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => thumbInput.current?.click()} disabled={!!uploading}
                className="rounded-full border border-line px-3.5 py-2 text-sm hover:border-fg disabled:opacity-50">
                {uploading === "thumb" ? "Uploading…" : s.thumbnail_url ? "Replace image" : "Upload image"}
              </button>
              {s.thumbnail_url && (
                <button type="button" onClick={() => set("thumbnail_url", "")} className="px-2 text-sm text-muted hover:text-fg">Remove</button>
              )}
            </div>
            <input ref={thumbInput} type="file" accept={TYPES.join(",")} hidden
              onChange={(e) => { upload("thumb", e.target.files); e.target.value = ""; }} />
            <p className="mt-2 text-xs text-muted">16:9, at least 1600 px wide. JPG, PNG or WebP up to {MAX_MB} MB.</p>
          </section>

          <section className="rounded-2xl border border-line bg-surface/50 p-5">
            <FieldLabel>Gallery (website screenshots, stills)</FieldLabel>
            {s.gallery.length > 0 && (
              <ul className="mb-3 grid grid-cols-2 gap-2">
                {s.gallery.map((src, i) => (
                  <li key={src} className="group relative aspect-[16/10] overflow-hidden rounded-lg bg-bg">
                    <Cover src={src} alt={`Gallery image ${i + 1}`} sizes="240px" />
                    <div className="absolute inset-x-0 bottom-0 flex justify-between bg-bg/80 p-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                      <span className="flex">
                        <button type="button" aria-label="Move left" onClick={() => moveImage(i, -1)} className="px-2 text-xs">◀</button>
                        <button type="button" aria-label="Move right" onClick={() => moveImage(i, 1)} className="px-2 text-xs">▶</button>
                      </span>
                      <button type="button" onClick={() => set("gallery", s.gallery.filter((_, j) => j !== i))} className="px-2 text-xs text-accent">Remove</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <button type="button" onClick={() => galleryInput.current?.click()} disabled={!!uploading}
              className="rounded-full border border-line px-3.5 py-2 text-sm hover:border-fg disabled:opacity-50">
              {uploading === "gallery" ? "Uploading…" : "Add images"}
            </button>
            <input ref={galleryInput} type="file" accept={TYPES.join(",")} multiple hidden
              onChange={(e) => { upload("gallery", e.target.files); e.target.value = ""; }} />
          </section>

          <section className="space-y-3 rounded-2xl border border-line bg-surface/50 p-5">
            <label className="flex items-center justify-between gap-4 text-sm">
              <span>
                <span className="font-semibold">Featured on home page</span>
                <span className="block text-xs text-muted">Shown in “Selected work”</span>
              </span>
              <input type="checkbox" checked={s.is_featured} onChange={(e) => set("is_featured", e.target.checked)} className="size-5 accent-[var(--brand-accent)]" />
            </label>
            <p className="text-xs text-muted">
              Images upload as soon as you pick them, but nothing appears on the site until you click
              {s.is_published ? " Save." : " Save & publish."}
            </p>
          </section>
        </aside>
      </div>
    </form>
  );
}
