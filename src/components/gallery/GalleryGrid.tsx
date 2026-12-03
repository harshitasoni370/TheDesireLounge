"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useDataRefreshVersion, useSiteConfig } from "@/components/providers/SiteConfigProvider";
import { GALLERY_API_BASE_URL, GALLERY_API_ENDPOINTS, GALLERY_ASSET_BASE_URL } from "@/lib/site";

interface GalleryImage {
  src: string;
  name: string;
  category: string;
  alt: string;
}

interface GalleryVideo {
  src: string;
  youtubeId: string | null;
  thumbnailSrc: string | null;
  name: string;
  ext: string;
  title: string;
  alt: string;
}

const PAGE_SIZE = 16;

const CATEGORY_LABELS: Record<string, string> = {
  beverages: "Drinks",
  category: "Categories",
  food: "Food",
  shisha: "Shisha",
};

function getVideoTitle(video: GalleryVideo) {
  if (video.title) return video.title;
  if (/^whatsapp video/i.test(video.name)) return "Desire Lounge Experience";
  return "";
}

function isUrlLikeTitle(value: string) {
  return /^(?:https?:\/\/|www\.)/i.test(value) || /(?:^|\/)watch\?v=/i.test(value);
}

type LightboxItem = { kind: "image"; item: GalleryImage } | { kind: "video"; item: GalleryVideo };
type ApiRecord = Record<string, unknown>;

function isRecord(value: unknown): value is ApiRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function extractItems(payload: unknown, endpoint: string, depth = 0): ApiRecord[] {
  if (Array.isArray(payload)) {
    if (!payload.every(isRecord)) throw new Error(`${endpoint} returned an invalid item.`);
    return payload;
  }
  if (!isRecord(payload) || depth > 4) {
    throw new Error(`${endpoint} returned an unsupported response.`);
  }

  for (const key of Object.keys(payload)) {
    if (["items", "data", "result", "results", "records", "value"].includes(key.toLowerCase())) {
      const value = payload[key];
      if (Array.isArray(value)) {
        if (!value.every(isRecord)) throw new Error(`${endpoint} returned an invalid item.`);
        return value;
      }
      if (isRecord(value)) return extractItems(value, endpoint, depth + 1);
    }
  }

  throw new Error(`${endpoint} response did not contain a gallery item list.`);
}

function readText(record: ApiRecord, ...fieldNames: string[]) {
  for (const fieldName of fieldNames) {
    const key = Object.keys(record).find((candidate) => candidate.toLowerCase() === fieldName.toLowerCase());
    const value = key ? record[key] : undefined;
    if (typeof value === "string" || typeof value === "number") {
      const text = String(value).trim();
      if (text) return text;
    }
  }
  return "";
}

function isActive(record: ApiRecord) {
  const key = Object.keys(record).find((candidate) => candidate.toLowerCase() === "isactive");
  const value = key ? record[key] : undefined;
  return value !== false && value !== "false";
}

function resolveGalleryAsset(path: string) {
  return new URL(path, `${GALLERY_ASSET_BASE_URL}/`).toString();
}

function getYouTubeVideoId(path: string) {
  let url: URL;
  try {
    const youtubePath = /^(?:www\.)?(?:youtube\.com|youtu\.be)\//i.test(path)
      ? `https://${path}`
      : path;
    url = new URL(youtubePath, "https://www.youtube.com/");
  } catch {
    return null;
  }

  const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
  let videoId: string | undefined;
  if (hostname === "youtu.be") {
    videoId = url.pathname.split("/").filter(Boolean)[0];
  } else if (["youtube.com", "m.youtube.com", "youtube-nocookie.com"].includes(hostname)) {
    videoId =
      url.searchParams.get("v") ||
      url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1];
  } else {
    return null;
  }

  return videoId && /^[A-Za-z0-9_-]{11}$/.test(videoId) ? videoId : null;
}

function normalizeImages(items: ApiRecord[]): GalleryImage[] {
  return items
    .filter(isActive)
    .map((item) => {
      const path = readText(item, "imagePath");
      if (!path) throw new Error("Gallery image response contains an item without imagePath.");
      const name = path.split("/").pop() || path;
      const category = readText(item, "category", "categoryName").toLowerCase();
      return {
        src: resolveGalleryAsset(path),
        name,
        category,
        alt: `Gallery photo ${name}`,
      };
    });
}

function normalizeVideos(items: ApiRecord[]): GalleryVideo[] {
  return items
    .filter(isActive)
    .map((item) => {
      const path = readText(item, "videoPath");
      if (!path) throw new Error("Gallery video response contains an item without videoPath.");
      const name = path.split("/").pop() || path;
      const ext = name.split(".").pop() || "";
      const providedTitle = readText(item, "videoTitle", "title", "displayName", "caption");
      const thumbnailPath = readText(item, "thumbnailPath");
      const title = isUrlLikeTitle(providedTitle) ? "" : providedTitle;
      return {
        src: resolveGalleryAsset(path),
        youtubeId: getYouTubeVideoId(path),
        thumbnailSrc: thumbnailPath ? resolveGalleryAsset(thumbnailPath) : null,
        name,
        ext,
        title,
        alt: `Gallery video ${title || "from the gallery"}`,
      };
    });
}

async function fetchGalleryItems(
  endpoint: string,
  params: URLSearchParams,
  signal: AbortSignal,
): Promise<ApiRecord[]> {
  const url = new URL(`${GALLERY_API_BASE_URL}${endpoint}`);
  url.search = params.toString();
  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    signal,
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Gallery API returned ${response.status} for ${endpoint}.`);
  return extractItems(await response.json(), endpoint);
}

export function GalleryGrid() {
  const site = useSiteConfig();
  const refreshVersion = useDataRefreshVersion();
  const searchParams = useSearchParams();
  const companyId = searchParams.get("companyId") || searchParams.get("cid") || site.companyId;
  const branchId = searchParams.get("branchId") || searchParams.get("bid") || site.branchId;

  const [images, setImages] = useState<GalleryImage[]>([]);
  const [videos, setVideos] = useState<GalleryVideo[]>([]);
  const loadedRequestKeyRef = useRef<string | null>(null);
  const [loadedRequestKey, setLoadedRequestKey] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<{ requestKey: string; message: string } | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [tab, setTab] = useState<"images" | "videos">("images");
  const [filter, setFilter] = useState("all");
  const [shown, setShown] = useState(PAGE_SIZE);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [failedVideoSrc, setFailedVideoSrc] = useState<string | null>(null);
  const requestKey = `${companyId}:${branchId}:${retryKey}`;
  const isLoading = loadedRequestKey !== requestKey;
  const error = loadError?.requestKey === requestKey ? loadError.message : null;

  useEffect(() => {
    const controller = new AbortController();
    const imageParams = new URLSearchParams({
      companyId,
      branchId,
      pageNumber: "1",
      pageSize: "26",
    });
    const videoParams = new URLSearchParams({
      companyId,
      branchId,
      pageNumber: "1",
      pageSize: "30",
    });

    Promise.all([
      fetchGalleryItems(GALLERY_API_ENDPOINTS.images, imageParams, controller.signal),
      fetchGalleryItems(GALLERY_API_ENDPOINTS.videos, videoParams, controller.signal),
    ])
      .then(([imageItems, videoItems]) => {
        setImages(normalizeImages(imageItems));
        setVideos(normalizeVideos(videoItems));
        setLoadError((current) => (current?.requestKey === requestKey ? null : current));
        loadedRequestKeyRef.current = requestKey;
      })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
        const cause = reason instanceof Error ? reason : new Error(String(reason));
        console.error("Unable to load gallery media.", cause);
        if (loadedRequestKeyRef.current !== requestKey) {
          setLoadError({ requestKey, message: cause.message });
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadedRequestKey(requestKey);
      });

    return () => controller.abort();
  }, [branchId, companyId, refreshVersion, requestKey]);

  useEffect(() => {
    const selectVideoTabFromHash = () => {
      if (window.location.hash === "#gallery-grid-videos") {
        setTab("videos");
        setShown(PAGE_SIZE);
      }
    };
    selectVideoTabFromHash();
    window.addEventListener("hashchange", selectVideoTabFromHash);
    return () => window.removeEventListener("hashchange", selectVideoTabFromHash);
  }, []);

  function changeTab(next: "images" | "videos") {
    setTab(next);
    setShown(PAGE_SIZE);
  }

  function changeFilter(next: string) {
    setFilter(next);
    setShown(PAGE_SIZE);
  }

  const imageFilters = useMemo(() => {
    const categories = [...new Set(images.map((image) => image.category).filter(Boolean))];
    return categories.map((category) => ({
      value: category,
      label:
        CATEGORY_LABELS[category] ||
        category.replace(/[-_]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()),
    }));
  }, [images]);

  const list = useMemo(() => {
    if (tab === "videos") return videos;
    if (filter === "all") return images;
    return images.filter((img) => img.category === filter);
  }, [tab, filter, images, videos]);

  const visible = list.slice(0, shown);
  const hasMore = shown < list.length;

  const openLightbox = (index: number) => {
    setFailedVideoSrc(null);
    setLightboxIndex(index);
  };
  const closeLightbox = () => setLightboxIndex(null);
  const stepLightbox = (delta: number) => {
    if (lightboxIndex === null) return;
    const next = (lightboxIndex + delta + visible.length) % visible.length;
    setFailedVideoSrc(null);
    setLightboxIndex(next);
  };

  useEffect(() => {
    if (lightboxIndex === null) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") stepLightbox(-1);
      if (e.key === "ArrowRight") stepLightbox(1);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lightboxIndex, visible.length]);

  const activeLightboxItem: LightboxItem | null =
    lightboxIndex !== null && visible[lightboxIndex]
      ? tab === "videos"
        ? { kind: "video", item: visible[lightboxIndex] as GalleryVideo }
        : { kind: "image", item: visible[lightboxIndex] as GalleryImage }
      : null;

  return (
    <section className="gallery-section" id="gallery-grid" aria-labelledby="gallery-media-heading">
      <h2 id="gallery-media-heading" className="sr-only">
        Browse gallery photos and videos
      </h2>

      <div className="home-container">
        <div className="gallery-toolbar">
          <div className="gallery-tabs" role="tablist" aria-label="Gallery media type">
            <button
              type="button"
              className={`gallery-tabs__btn${tab === "images" ? " is-active" : ""}`}
              role="tab"
              aria-selected={tab === "images"}
              onClick={() => changeTab("images")}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <path d="M21 15l-5-5L5 21" />
              </svg>
              Images
              <span className="gallery-tabs__count">{images.length}</span>
            </button>
            <button
              type="button"
              id="gallery-grid-videos"
              className={`gallery-tabs__btn${tab === "videos" ? " is-active" : ""}`}
              role="tab"
              aria-selected={tab === "videos"}
              onClick={() => changeTab("videos")}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
              Videos
              <span className="gallery-tabs__count">{videos.length}</span>
            </button>
          </div>

          {tab === "images" && (
            <div className="gallery-filters" role="group" aria-label="Image categories">
              {imageFilters.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  className={`gallery-filters__btn${filter === f.value ? " is-active" : ""}`}
                  onClick={() => changeFilter(f.value)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}

          <p className="gallery-meta" aria-live="polite">
            {isLoading
              ? "Loading gallery..."
              : error
                ? "Gallery could not be loaded."
                : list.length === 0
              ? tab === "videos"
                ? "No videos found."
                : "No photos in this category."
              : `Showing ${Math.min(shown, list.length)} of ${list.length} ${tab === "videos" ? "videos" : "photos"}`}
          </p>
        </div>

        <div className="gallery-mosaic gallery-mosaic--feed" id="gallery-mosaic">
          {error ? (
            <div role="alert">
              <p>{error}</p>
              <button type="button" className="btn btn-ghost" onClick={() => setRetryKey((key) => key + 1)}>
                Retry
              </button>
            </div>
          ) : isLoading ? (
            <p role="status">Loading gallery...</p>
          ) : tab === "images"
            ? (visible as GalleryImage[]).map((img, i) => (
                <button type="button" key={img.src} className="gallery-mosaic__item" onClick={() => openLightbox(i)}>
                  <img src={img.src} alt={img.alt} loading="lazy" />
                </button>
              ))
            : (visible as GalleryVideo[]).map((vid, i) => {
                const title = getVideoTitle(vid);
                return (
                  <button type="button" key={vid.src} className="gallery-mosaic__item gallery-mosaic__item--video gallery-video-thumb" onClick={() => openLightbox(i)} aria-label={`Play ${title || "gallery video"}`}>
                    {vid.youtubeId || vid.thumbnailSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        className="gallery-video-thumb__media"
                        src={vid.thumbnailSrc || `https://img.youtube.com/vi/${vid.youtubeId}/hqdefault.jpg`}
                        alt=""
                        loading="lazy"
                        onLoad={(event) => event.currentTarget.closest("button")?.classList.add("is-ready")}
                        onError={(event) => {
                          const image = event.currentTarget;
                          image.closest("button")?.classList.add("is-fallback");
                          if (image.getAttribute("src") !== "/images/index-hero-bg.webp") {
                            image.src = "/images/index-hero-bg.webp";
                          }
                        }}
                      />
                    ) : (
                      <video
                        className="gallery-video-thumb__media"
                        src={vid.src}
                        poster="/images/index-hero-bg.webp"
                        muted
                        playsInline
                        preload="metadata"
                        aria-label={title || "Gallery video"}
                        onLoadedData={(event) => event.currentTarget.closest("button")?.classList.add("is-ready")}
                        onError={(event) => event.currentTarget.closest("button")?.classList.add("is-fallback")}
                      />
                    )}
                    <span className="gallery-play" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                        <polygon points="8 5 20 12 8 19 8 5" />
                      </svg>
                    </span>
                    {title && <span className="gallery-video-thumb__label">{title}</span>}
                  </button>
                );
              })}
        </div>

        <div className="gallery-more">
          {hasMore && (
            <button type="button" className="btn btn-ghost gallery-more__btn" onClick={() => setShown((s) => s + PAGE_SIZE)}>
              Load more
            </button>
          )}
        </div>
      </div>

      {activeLightboxItem && (
        <div className="gallery-lightbox" id="gallery-lightbox">
          <div className="gallery-lightbox__backdrop" onClick={closeLightbox} />
          <button type="button" className="gallery-lightbox__close" onClick={closeLightbox} aria-label="Close gallery viewer">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
          <button type="button" className="gallery-lightbox__nav gallery-lightbox__nav--prev" onClick={() => stepLightbox(-1)} aria-label="Previous item">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <figure className="gallery-lightbox__figure">
            {activeLightboxItem.kind === "image" ? (
              <img src={activeLightboxItem.item.src} alt={activeLightboxItem.item.alt} />
            ) : activeLightboxItem.item.youtubeId ? (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${activeLightboxItem.item.youtubeId}?autoplay=1&rel=0`}
                title={getVideoTitle(activeLightboxItem.item) || "Gallery video"}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            ) : failedVideoSrc === activeLightboxItem.item.src ? (
              <div className="gallery-video-unavailable" role="alert">
                <p>This video is temporarily unavailable. Please try again later.</p>
                <button type="button" className="btn btn-ghost" onClick={() => setFailedVideoSrc(null)}>
                  Try again
                </button>
              </div>
            ) : (
              <video
                key={activeLightboxItem.item.src}
                src={activeLightboxItem.item.src}
                controls
                playsInline
                preload="metadata"
                autoPlay
                onError={() => setFailedVideoSrc(activeLightboxItem.item.src)}
              />
            )}
            <figcaption className="gallery-lightbox__caption">
              {activeLightboxItem.kind === "video"
                ? getVideoTitle(activeLightboxItem.item)
                : activeLightboxItem.item.alt}
            </figcaption>
          </figure>
          <button type="button" className="gallery-lightbox__nav gallery-lightbox__nav--next" onClick={() => stepLightbox(1)} aria-label="Next item">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>
        </div>
      )}
    </section>
  );
}
