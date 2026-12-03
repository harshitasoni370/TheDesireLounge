"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { HEADER_MODULES_API_URL, WEBSITE_CONFIG_API_URL } from "@/lib/site";
import { getHeaderModuleGroups, type HeaderModuleGroup } from "@/lib/header-modules";
import { getDomainUrl, getSiteConfig, type SiteConfig } from "@/lib/site-config";

const SiteConfigContext = createContext<SiteConfig | null>(null);
const HeaderModulesContext = createContext<HeaderModuleGroup[] | null>(null);
const DataRefreshContext = createContext(0);
type HeaderModulesStatus = {
  status: "loading" | "loaded" | "failed";
  error: Error | null;
  retry: () => void;
};
type HeaderModulesLoadState = Pick<HeaderModulesStatus, "status" | "error">;
const HeaderModulesStatusContext = createContext<HeaderModulesStatus | null>(null);
const DATA_REFRESH_INTERVAL_MS = 15_000;

export function useSiteConfig() {
  const site = useContext(SiteConfigContext);
  if (!site) throw new Error("useSiteConfig must be used inside SiteConfigProvider.");
  return site;
}

export function useHeaderModuleGroups() {
  const groups = useContext(HeaderModulesContext);
  if (!groups) throw new Error("useHeaderModuleGroups must be used inside SiteConfigProvider.");
  return groups;
}

export function useHeaderModulesStatus() {
  const state = useContext(HeaderModulesStatusContext);
  if (!state) throw new Error("useHeaderModulesStatus must be used inside SiteConfigProvider.");
  return state;
}

export function useDataRefreshVersion() {
  return useContext(DataRefreshContext);
}

export function SiteConfigProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [site, setSite] = useState<SiteConfig | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [headerModuleGroups, setHeaderModuleGroups] = useState<HeaderModuleGroup[]>([]);
  const [headerModulesStatus, setHeaderModulesStatus] = useState<HeaderModulesLoadState>({
    status: "loading",
    error: null,
  });
  const [headerModulesRetryKey, setHeaderModulesRetryKey] = useState(0);
  const [error, setError] = useState<Error | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const hasLoadedSite = useRef(false);
  const companyId = site?.companyId;
  const branchId = site?.branchId;

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        setRefreshVersion((version) => version + 1);
      }
    }, DATA_REFRESH_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const domain = process.env.NEXT_PUBLIC_WEBSITE_DOMAIN?.trim() || window.location.hostname;
    const params = new URLSearchParams({ domain });

    fetch(`${WEBSITE_CONFIG_API_URL}?${params}`, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
      cache: "no-store",
    })
      .then((response) => {
        if (!response.ok) throw new Error(`Website configuration API returned ${response.status}.`);
        return response.json() as Promise<unknown>;
      })
      .then((payload) => {
        const nextSite = getSiteConfig(payload);
        const nextSiteJson = JSON.stringify(nextSite);
        hasLoadedSite.current = true;
        setSite((current) =>
          current && JSON.stringify(current) === nextSiteJson ? current : nextSite,
        );
      })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
        const cause = reason instanceof Error ? reason : new Error(String(reason));
        console.error(`Unable to load website configuration for domain "${domain}".`, cause);
        if (!hasLoadedSite.current) setError(cause);
      });

    return () => controller.abort();
  }, [refreshVersion, retryKey]);

  useEffect(() => {
    if (!companyId || !branchId) return;

    const controller = new AbortController();

    Promise.resolve()
      .then(() => {
        const url = new URL(HEADER_MODULES_API_URL);
        url.searchParams.set("companyId", companyId);
        url.searchParams.set("branchId", branchId);
        return fetch(url, {
          headers: { Accept: "application/json" },
          signal: controller.signal,
          cache: "no-store",
        });
      })
      .then((response) => {
        if (!response.ok) throw new Error(`Header modules API returned ${response.status}.`);
        return response.json() as Promise<unknown>;
      })
      .then((payload) => {
        setHeaderModuleGroups(getHeaderModuleGroups(payload));
        setHeaderModulesStatus({ status: "loaded", error: null });
      })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
        const cause = reason instanceof Error ? reason : new Error(String(reason));
        console.error("Unable to load header modules.", cause);
        setHeaderModulesStatus((current) =>
          current.status === "loaded" ? current : { status: "failed", error: cause },
        );
      });

    return () => controller.abort();
  }, [branchId, companyId, headerModulesRetryKey, refreshVersion]);

  useEffect(() => {
    if (!site) return;

    const pageName = pathname
      .split("/")
      .filter(Boolean)
      .at(-1)
      ?.replace(/-/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
    document.title = pageName ? `${pageName} | ${site.siteName}` : site.siteName;

    const description = `${site.siteName}${site.address ? ` — ${site.address}` : ""}`;
    const descriptionMeta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (descriptionMeta) descriptionMeta.content = description;

    const icon = document.querySelector<HTMLLinkElement>('link[rel~="icon"]');
    if (icon) icon.href = site.logoUrl;

    const canonicalUrl = getDomainUrl(site, "WEBSITE") || window.location.origin;
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) canonical.href = `${canonicalUrl}${pathname}`;
  }, [pathname, site]);

  if (error) {
    return (
      <main className="home-container" role="alert" style={{ paddingBlock: "5rem", textAlign: "center" }}>
        <h1 className="home-heading">Website configuration unavailable</h1>
        <p className="home-copy">{error.message}</p>
        <button
          className="btn btn-primary"
          type="button"
          onClick={() => {
            setError(null);
            setRetryKey((key) => key + 1);
          }}
        >
          Retry
        </button>
      </main>
    );
  }

  if (!site) {
    return (
      <main className="home-container" role="status" style={{ paddingBlock: "5rem", textAlign: "center" }}>
        Loading website…
      </main>
    );
  }

  return (
    <DataRefreshContext.Provider value={refreshVersion}>
      <SiteConfigContext.Provider value={site}>
        <HeaderModulesContext.Provider value={headerModuleGroups}>
          <HeaderModulesStatusContext.Provider
            value={{
              ...headerModulesStatus,
              retry: () => {
                setHeaderModuleGroups([]);
                setHeaderModulesStatus({ status: "loading", error: null });
                setHeaderModulesRetryKey((key) => key + 1);
              },
            }}
          >
            {children}
          </HeaderModulesStatusContext.Provider>
        </HeaderModulesContext.Provider>
      </SiteConfigContext.Provider>
    </DataRefreshContext.Provider>
  );
}
