"use client";

import Link from "next/link";
import Image from "next/image";
import {
  useHeaderModuleGroups,
  useHeaderModulesStatus,
  useSiteConfig,
} from "@/components/providers/SiteConfigProvider";
import {
  getDomainUrl,
  getAssetUrl,
  getMapsUrl,
  getPhoneDisplay,
  getPhoneHref,
  getWhatsAppHref,
  type SiteConfig,
} from "@/lib/site-config";

const QUICK_LINKS = [
  { label: "Sports", href: "/live-sports" },
  { label: "Gaming Zone", href: "/#gaming-zone" },
  { label: "Events", href: "/events" },
  { label: "Catering", href: "/catering" },
  { label: "Gallery", href: "/gallery" },
  { label: "About Us", href: "/about" },
  { label: "WhatsApp Us", href: "whatsapp" },
];

const DEFAULT_SOCIAL_URLS: Record<string, string> = {
  instagram: "https://www.instagram.com/desire_lounge_dubai",
  facebook: "https://www.facebook.com/desiresheeshalounge",
  tiktok: "https://www.tiktok.com/@desiresheshalounge",
  "google reviews": "https://g.page/r/CTqZiSxwUeXCEBM/review",
};

function getStayConnectedUrl(name: string, configuredUrl: string | null, site: SiteConfig, mapsUrl: string) {
  if (configuredUrl) return configuredUrl;

  const moduleName = name.trim().toLowerCase();
  if (moduleName.includes("whatsapp")) return getWhatsAppHref(site);
  if (moduleName.includes("google maps")) return mapsUrl;
  const defaultEntry = Object.entries(DEFAULT_SOCIAL_URLS).find(([label]) => moduleName.includes(label));
  return defaultEntry?.[1] || "";
}

function getStaticStayConnectedIcon(name: string) {
  const iconName = name.toLowerCase();

  if (iconName.includes("youtube") || iconName.includes("you tube")) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M21.6 7.2a2.8 2.8 0 0 0-2-2C17.8 4.7 12 4.7 12 4.7s-5.8 0-7.6.5a2.8 2.8 0 0 0-2 2A29 29 0 0 0 2 12a29 29 0 0 0 .4 4.8a2.8 2.8 0 0 0 2 2c1.8.5 7.6.5 7.6.5s5.8 0 7.6-.5a2.8 2.8 0 0 0 2-2A29 29 0 0 0 22 12a29 29 0 0 0-.4-4.8ZM10 15.5v-7l6 3.5-6 3.5Z" />
      </svg>
    );
  }
  if (iconName.includes("instagram")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (iconName.includes("facebook")) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M13.5 21v-8h2.7l.4-3.1h-3.1V8c0-.9.3-1.5 1.6-1.5h1.7V3.7c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.1H7.3V13h2.8v8h3.4Z" />
      </svg>
    );
  }
  if (iconName.includes("tiktok")) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M19.6 8.3a6.6 6.6 0 0 1-4-1.3v7.1a5.6 5.6 0 1 1-4.8-5.5v3.2a2.4 2.4 0 1 0 1.6 2.3V3h3.2c.2 2 1.8 3.6 4 3.8v1.5Z" />
      </svg>
    );
  }
  if (iconName.includes("whatsapp")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="M20.2 11.7a8.2 8.2 0 0 1-12.1 7.2L4 20l1.1-4a8.2 8.2 0 1 1 15.1-4.3Z" />
        <path d="M9 8.4c.2-.4.4-.4.7-.4h.4c.2 0 .4.1.5.4l.7 1.7c.1.2 0 .4-.1.6l-.5.6c-.2.2-.2.4 0 .7.5.8 1.2 1.5 2 2 .3.2.5.2.7-.1l.7-.8c.2-.2.4-.2.6-.1l1.6.8c.3.1.4.3.4.5 0 .4-.2 1.2-.8 1.6-.5.4-1.1.6-1.9.4-1-.2-2.2-.8-3.6-2-1.1-1-2-2.3-2.3-3.3-.3-.9 0-1.7.4-2.2.2-.2.4-.4.5-.4Z" />
      </svg>
    );
  }
  if (iconName.includes("google reviews")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 2.8 14.8 8.5l6.3.9-4.6 4.5 1.1 6.3-5.6-3-5.6 3 1.1-6.3-4.6-4.5 6.3-.9L12 2.8Z" fill="currentColor" />
        <path d="M10.3 12.1h4.2v1.7h-2.5v2.3h-1.7v-4Z" fill="#080808" />
      </svg>
    );
  }
  if (iconName.includes("google maps")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="M20 10c0 5.5-8 12-8 12S4 15.5 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12h8M12 8v8" />
    </svg>
  );
}

function getStayConnectedIcon(name: string, icon: string, site: SiteConfig) {
  const iconUrl = icon ? getAssetUrl(icon, site) : "";
  return (
    <>
      {getStaticStayConnectedIcon(name)}
      {iconUrl && (
        <Image
          className="home-footer__social-image"
          src={iconUrl}
          alt=""
          width={40}
          height={40}
          unoptimized
          aria-hidden="true"
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
        />
      )}
    </>
  );
}

export function SiteFooter() {
  const site = useSiteConfig();
  const headerModuleGroups = useHeaderModuleGroups();
  const { status: headerModulesStatus, error: headerModulesError, retry: retryHeaderModules } = useHeaderModulesStatus();
  const stayConnectedGroup = headerModuleGroups.find((group) => {
    const headerCode = group.headerCode.trim().toUpperCase().replace(/[^A-Z0-9]+/g, "_");
    return ["STAY_CONNECTED", "SOCIAL_CONNECT", "SOCIAL_LINKS"].includes(headerCode);
  });
  const stayConnectedModules = stayConnectedGroup?.modules ?? [];
  const appUrl = getDomainUrl(site, "APP");
  const phoneHref = getPhoneHref(site);
  const mapsUrl = getMapsUrl(site);
  const whatsappUrl = getWhatsAppHref(site);
  const phoneDisplay = getPhoneDisplay(site);
  const fallbackSocialLinks = [
    { name: "Instagram", href: DEFAULT_SOCIAL_URLS.instagram },
    { name: "Facebook", href: DEFAULT_SOCIAL_URLS.facebook },
    { name: "TikTok", href: DEFAULT_SOCIAL_URLS.tiktok },
    { name: "WhatsApp", href: getWhatsAppHref(site) },
    { name: "Google Maps", href: mapsUrl },
    { name: "Google Reviews", href: DEFAULT_SOCIAL_URLS["google reviews"] },
  ].filter((item) => item.href);

  return (
    <footer className="home-footer" id="contact">
      <div className="home-container home-footer__grid">
        <div className="home-footer__brand">
          <Link href="/" className="logo">
            <Image src={site.logoUrl} alt={site.siteName} className="logo__mark" width={48} height={48} unoptimized />
            <span className="logo__copy">
              <span className="logo__text">{site.siteName}</span>
            </span>
          </Link>
          <div className="home-divider" aria-hidden="true" />
          <p>{site.branchName || site.siteName}{site.address ? ` — ${site.address}` : ""}</p>
          <div className="home-footer__stay-connected">
            {headerModulesStatus === "loading" && <p role="status">Loading social links…</p>}
            {headerModulesStatus === "failed" && (
              <>
                <p role="status" title={headerModulesError?.message}>
                  Social links are temporarily unavailable.
                  <button className="home-link" type="button" onClick={retryHeaderModules}>
                    Retry
                  </button>
                </p>
                <div className="home-footer__social" role="group" aria-label="Stay connected links">
                  {fallbackSocialLinks.map((item) => (
                    <a
                      className="home-footer__social-item"
                      key={item.name}
                      href={item.href}
                      aria-label={item.name}
                    >
                      <span className="home-footer__social-icon">{getStayConnectedIcon(item.name, "", site)}</span>
                    </a>
                  ))}
                </div>
              </>
            )}
            {headerModulesStatus === "loaded" && stayConnectedModules.length === 0 && (
              <div className="home-footer__social" role="group" aria-label="Stay connected links">
                {fallbackSocialLinks.map((item) => (
                  <a
                    className="home-footer__social-item"
                    key={item.name}
                    href={item.href}
                    aria-label={item.name}
                  >
                    <span className="home-footer__social-icon">{getStayConnectedIcon(item.name, "", site)}</span>
                  </a>
                ))}
              </div>
            )}
            {stayConnectedModules.length > 0 && (
              <div className="home-footer__social" role="group" aria-label="Stay connected links">
                {stayConnectedModules.map((module) => {
                  const href = getStayConnectedUrl(module.moduleName, module.url, site, mapsUrl);
                  const contents = (
                    <span className="home-footer__social-icon">
                      {getStayConnectedIcon(module.moduleName, module.icon, site)}
                    </span>
                  );
                  return href ? (
                    <a
                      className="home-footer__social-item"
                      key={module.uidModuleId}
                      href={href}
                      aria-label={module.moduleName}
                    >
                      {contents}
                    </a>
                  ) : (
                    <span
                      className="home-footer__social-item"
                      key={module.uidModuleId}
                      role="img"
                      aria-label={module.moduleName}
                      title={module.moduleName}
                    >
                      {contents}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="home-footer__col">
          <h3>Quick Links</h3>
          <div className="home-divider home-divider--sm" aria-hidden="true" />
          <ul>
            {appUrl && <li><a href={`${appUrl}/categories`}>Menu</a></li>}
            {QUICK_LINKS.map((link) => (
              <li key={link.label}>
                {link.href === "whatsapp" && whatsappUrl ? (
                  <a href={whatsappUrl}>
                    WhatsApp Us{phoneDisplay ? ` · ${phoneDisplay}` : ""}
                  </a>
                ) : (
                  <Link href={link.href}>{link.label}</Link>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div className="home-footer__col">
          <h3>Our Menu</h3>
          <div className="home-divider home-divider--sm" aria-hidden="true" />
          <ul>
            {appUrl && <li><a href={`${appUrl}/categories`}>Browse menu</a></li>}
          </ul>
        </div>

        <div className="home-footer__col">
          <h3>Contact Us</h3>
          <div className="home-divider home-divider--sm" aria-hidden="true" />
          <ul className="home-footer__contact">
            {phoneHref && (
              <li>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.81.36 1.6.68 2.34a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.74.32 1.53.55 2.34.68A2 2 0 0 1 22 16.92z" />
                </svg>
                <a href={phoneHref}>{getPhoneDisplay(site)}</a>
              </li>
            )}
            {site.address && (
              <li>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                {mapsUrl ? <a href={mapsUrl}>{site.address}</a> : site.address}
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="home-footer__bottom">
        <div className="home-divider home-divider--center" aria-hidden="true" />
        <p>&copy; {new Date().getFullYear()} {site.siteName}. All Rights Reserved.</p>
      </div>
    </footer>
  );
}
