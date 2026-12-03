"use client";

import { HeroAnimate } from "@/components/common/HeroAnimate";
import { useSiteConfig } from "@/components/providers/SiteConfigProvider";
import { getPhoneDisplay, getWhatsAppHref } from "@/lib/site-config";

export interface HeroCta {
  label: string;
  href: string;
  variant?: "primary" | "ghost";
  icon?: React.ReactNode;
}

export function PageHero({
  id,
  className,
  bgImage,
  bgAlt,
  title,
  script,
  copy,
  ctas,
}: {
  id: string;
  className?: string;
  bgImage: string;
  bgAlt: string;
  title: string;
  script: string;
  copy: string;
  ctas: HeroCta[];
}) {
  const site = useSiteConfig();
  const whatsappUrl = getWhatsAppHref(site);
  const phoneDisplay = getPhoneDisplay(site);
  const background = site.backgroundUrl ?? bgImage;

  return (
    <section className={`gallery-hero${className ? ` ${className}` : ""}`} id={id} aria-labelledby={`${id}-heading`}>
      <div className="gallery-hero__bg" style={{ backgroundImage: `url(${JSON.stringify(background)})` }} role="img" aria-label={bgAlt} />
      <div className="gallery-hero__overlay" aria-hidden="true" />

      <HeroAnimate className="gallery-hero__content home-container">
        <h1 id={`${id}-heading`} className="gallery-hero__title hero-anim">
          {title}
        </h1>
        <p className="gallery-hero__script hero-anim text-script">{script}</p>
        <p className="gallery-hero__copy hero-anim">{copy}</p>
        <div className="gallery-hero__ctas hero-anim">
          {ctas.map((cta) => {
            const href = cta.href === "/#reserve" ? whatsappUrl : cta.href;
            const className = `btn ${cta.variant === "ghost" ? "btn-ghost gallery-hero__book" : "btn-primary"}`;

            return href ? (
              <a
                key={cta.label}
                href={href}
                className={className}
              >
                {cta.icon}
                {cta.href === "/#reserve" ? `WhatsApp Us${phoneDisplay ? ` · ${phoneDisplay}` : ""}` : cta.label}
              </a>
            ) : (
              <span key={cta.label} className={className} aria-disabled="true">
                {cta.icon}
                {cta.label}
              </span>
            );
          })}
        </div>
      </HeroAnimate>
    </section>
  );
}
