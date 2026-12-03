"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HeroAnimate } from "@/components/common/HeroAnimate";
import { useSiteConfig } from "@/components/providers/SiteConfigProvider";
import { getDomainUrl, getMapsUrl } from "@/lib/site-config";

const DEFAULT_PRIMARY = "/images/index-hero-bg.webp";
const STATIC_EXTRA_SLIDES = [
  "https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=1800&q=80",
  "https://images.unsplash.com/photo-1572116469696-31de0f17cc34?w=1800&q=80",
];

const SLIDE_INTERVAL = 6500;

export function HomeHero() {
  const site = useSiteConfig();
  const appUrl = getDomainUrl(site, "APP");
  const mapsUrl = getMapsUrl(site);

  const slides = useMemo(() => {
    // carouselJson me images hain to sirf wahi (1 ho to 1, 2 ho to 2, 3 ho to 3)
    if (site.carouselImages.length > 0) return site.carouselImages;

    // warna static 3 slides (backgroundUrl ho to wo pehli slide)
    return [site.backgroundUrl ?? DEFAULT_PRIMARY, ...STATIC_EXTRA_SLIDES];
  }, [site.backgroundUrl, site.carouselImages]);

  const [index, setIndex] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const reducedRef = useRef(false);
  const count = slides.length;
  const activeIndex = index % count;

  const restart = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (reducedRef.current || count <= 1) return;
    timerRef.current = setInterval(() => {
      setIndex((i) => (i + 1) % count);
    }, SLIDE_INTERVAL);
  }, [count]);

  useEffect(() => {
    reducedRef.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    restart();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [restart]);

  function goTo(next: number) {
    setIndex((next + count) % count);
    restart();
  }

  return (
    <section className="home-hero" id="hero" aria-labelledby="hero-heading">
      <div className="home-hero__slides" id="hero-slides" aria-hidden="true">
        {slides.map((src, i) => (
          <div
            key={`${src}-${i}`}
            className={`home-hero__slide${i === 0 ? " home-hero__slide--primary" : ""}${i === activeIndex ? " is-active" : ""}`}
            style={{ backgroundImage: `url(${JSON.stringify(src)})` }}
            role="img"
            aria-label={i === 0 ? site.siteName : undefined}
          />
        ))}
      </div>
      <div className="home-hero__overlay" aria-hidden="true" />

      <div className="home-hero__frame">
        {count > 1 && (
          <>
            <button
              type="button"
              className="home-hero__arrow home-hero__arrow--prev"
              aria-label="Previous slide"
              onClick={() => goTo(index - 1)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <button
              type="button"
              className="home-hero__arrow home-hero__arrow--next"
              aria-label="Next slide"
              onClick={() => goTo(index + 1)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          </>
        )}

        <HeroAnimate className="home-hero__content">
          <h1 id="hero-heading" className="home-hero__brand hero-anim">
            {site.siteName}
          </h1>
          <p className="home-hero__tagline hero-anim">
            Eat. Chill. Play. <em>24/7</em>
          </p>
          <ul className="home-hero__chips hero-anim" aria-label="Venue highlights">
            <li>Premium Lounge</li>
            <li>Multi-Cuisine Food</li>
            <li>Live Sports</li>
            <li>Gaming Zone</li>
          </ul>
          <p className="home-hero__location hero-anim">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            {site.address}
          </p>
          <div className="home-hero__ctas hero-anim">
            {appUrl && (
              <a href={`${appUrl}/categories`} className="btn btn-ghost">
                View Menu
              </a>
            )}
            {mapsUrl && (
              <a href={mapsUrl} className="btn btn-ghost">
                Get Directions
              </a>
            )}
          </div>
        </HeroAnimate>
      </div>

      {count > 1 && (
        <div className="home-hero__dots" id="hero-dots" role="tablist" aria-label="Hero slides">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              className={`home-hero__dot${i === activeIndex ? " is-active" : ""}`}
              aria-label={`Go to slide ${i + 1}`}
              onClick={() => goTo(i)}
            />
          ))}
        </div>
      )}
    </section>
  );
}