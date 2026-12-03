"use client";

import Link from "next/link";
import { useSiteConfig } from "@/components/providers/SiteConfigProvider";
import { getPhoneDisplay, getPhoneHref, getWhatsAppHref } from "@/lib/site-config";

export function CtaBanner({
  icon,
  title,
  text,
  script,
  ctaLabel,
  ctaHref,
  className,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
  script: string;
  ctaLabel: string;
  ctaHref: string;
  className?: string;
}) {
  const site = useSiteConfig();
  const whatsappUrl = ctaHref === "/#reserve" ? getWhatsAppHref(site) : "";
  const phoneDisplay = getPhoneDisplay(site);
  const phoneHref = getPhoneHref(site);

  return (
    <section className={`gallery-cta${className ? ` ${className}` : ""}`} aria-labelledby="cta-heading">
      <div className="home-container gallery-cta__inner">
        <div className="gallery-cta__copy">
          <div className="gallery-cta__icon" aria-hidden="true">
            {icon}
          </div>
          <div>
            <h2 id="cta-heading" className="gallery-cta__title">
              {title}
            </h2>
            <p className="gallery-cta__text">{text}</p>
            <p className="gallery-cta__script text-script">{script}</p>
          </div>
        </div>
        {whatsappUrl ? (
          <div className="catering-cta__actions cta-banner__actions">
            <a
              href={whatsappUrl}
              className="btn btn-primary gallery-cta__btn"
            >
              WhatsApp Us
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M5 12h14M13 5l7 7-7 7" />
              </svg>
            </a>
            {phoneHref && (
              <a href={phoneHref} className="btn btn-ghost gallery-cta__btn">
                Call {phoneDisplay}
              </a>
            )}
          </div>
        ) : ctaHref.startsWith("/") ? (
          <Link href={ctaHref} className="btn btn-primary gallery-cta__btn">
            {ctaLabel}
          </Link>
        ) : (
          <a href={ctaHref} className="btn btn-primary gallery-cta__btn">
            {ctaLabel}
          </a>
        )}
      </div>
    </section>
  );
}
