import { RESTAURANT_ASSET_BASE_URL } from "@/lib/site";

export interface WebsiteDomain {
  appType: string;
  domain: string;
  url: string;
}

export interface SiteConfig {
  companyId: string;
  branchId: string;
  deviceId?: string;
  domain: string;
  siteName: string;
  logoUrl: string;
  assetPrefix: string;
  branchName: string;
  countryCode: string;
  phone: string;
  address: string;
  timezone: string;
  domains: WebsiteDomain[];
  backgroundUrl: string | null;
  carouselImages: string[];
}

type RecordValue = Record<string, unknown>;

function isRecord(value: unknown): value is RecordValue {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readRequiredString(record: RecordValue, key: string) {
  const value = record[key];
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`Website configuration is missing "${key}".`);
  }
  return value.trim();
}

function unwrapConfig(payload: unknown): RecordValue {
  let value = payload;
  for (let depth = 0; depth < 4; depth += 1) {
    if (Array.isArray(value)) value = value[0];
    if (!isRecord(value)) break;
    if ("companyId" in value) return value;
    value = value.data ?? value.result ?? value.item ?? value;
    if (isRecord(value) && !("data" in value) && !("result" in value) && !("item" in value)) return value;
  }
  throw new Error("Website configuration response has an unsupported format.");
}

function parseDomains(value: unknown): WebsiteDomain[] {
  if (typeof value === "string") {
    try {
      value = JSON.parse(value) as unknown;
    } catch (error) {
      throw new Error("Website configuration contains invalid domainsJson.", { cause: error });
    }
  }

  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is WebsiteDomain =>
      isRecord(item) &&
      typeof item.appType === "string" &&
      typeof item.domain === "string" &&
      typeof item.url === "string",
  );
}

function resolveMediaUrl(value: unknown, assetPrefix: string): string | null {
  if (typeof value !== "string") return null;
  const path = value.trim();
  if (!path) return null;
  if (/^(https?:)?\/\//i.test(path) || path.startsWith("data:")) return path;

  const clean = path.replace(/^\/+/, "");
  const withTenant =
    assetPrefix && !clean.toLowerCase().startsWith(`${assetPrefix.toLowerCase()}/`)
      ? `${assetPrefix}/${clean}`
      : clean;

  try {
    return new URL(withTenant, `${RESTAURANT_ASSET_BASE_URL}/`).toString();
  } catch {
    return null;
  }
}

function getMediaPath(value: unknown): unknown {
  if (typeof value === "string") return value;
  if (!isRecord(value)) return null;
  return value.imagePath ?? value.url ?? value.imageUrl ?? value.image ?? value.src ?? value.path;
}

function parseBackground(value: unknown, assetPrefix: string): string | null {
  let background = value;
  if (typeof background === "string") {
    const rawPath = background.trim();
    if (!rawPath) return null;
    try {
      background = JSON.parse(rawPath) as unknown;
    } catch {
      return resolveMediaUrl(rawPath, assetPrefix);
    }
  }

  if (Array.isArray(background)) {
    return background
      .map((item, position) => ({
        path: getMediaPath(item),
        order: isRecord(item) && typeof item.displayOrder === "number" ? item.displayOrder : position,
      }))
      .sort((a, b) => a.order - b.order)
      .map(({ path }) => resolveMediaUrl(path, assetPrefix))
      .find((url): url is string => !!url) ?? null;
  }

  return resolveMediaUrl(getMediaPath(background), assetPrefix);
}

function parseCarousel(value: unknown, assetPrefix: string): string[] {
  if (typeof value === "string") {
    if (!value.trim()) return [];
    try {
      value = JSON.parse(value) as unknown;
    } catch {
      return [];
    }
  }
  if (!Array.isArray(value)) return [];

  return value
    .map((item, position) => {
      const path = getMediaPath(item);
      const order =
        isRecord(item) && typeof item.displayOrder === "number" ? item.displayOrder : position;
      return { url: resolveMediaUrl(path, assetPrefix), order };
    })
    .filter((entry): entry is { url: string; order: number } => !!entry.url)
    .sort((a, b) => a.order - b.order)
    .map((entry) => entry.url);
}

export function getSiteConfig(payload: unknown): SiteConfig {
  const record = unwrapConfig(payload);
  const logoPath = readRequiredString(record, "logoUrl");
  const logo = new URL(logoPath, `${RESTAURANT_ASSET_BASE_URL}/`);
  const logoPathMarker = logo.pathname.toLowerCase().indexOf("/image/logo/");
  const assetPrefix = logoPathMarker > 0 ? logo.pathname.slice(1, logoPathMarker) : "";

  return {
    companyId: readRequiredString(record, "companyId"),
    branchId: readRequiredString(record, "branchId"),
    deviceId:
      typeof record.deviceId === "string"
        ? record.deviceId.trim()
        : typeof record.deviceID === "string"
          ? record.deviceID.trim()
          : undefined,
    domain: readRequiredString(record, "domain"),
    siteName: readRequiredString(record, "siteName"),
    logoUrl: logo.toString(),
    assetPrefix,
    branchName: typeof record.branchName === "string" ? record.branchName.trim() : "",
    countryCode: typeof record.countryCode === "string" ? record.countryCode.trim() : "",
    phone: typeof record.phone === "string" ? record.phone.trim() : "",
    address: typeof record.address === "string" ? record.address.trim() : "",
    timezone: readRequiredString(record, "timezone"),
    domains: parseDomains(record.domainsJson),
    backgroundUrl: parseBackground(record.backgroundUrl, assetPrefix),
    carouselImages: parseCarousel(record.carouselJson, assetPrefix),
  };
}

export function getTodayInTimezone(timeZone: string, now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return new Date(Number(values.year), Number(values.month) - 1, Number(values.day), 12);
}

export function getTimeZoneOffset(date: Date, timeZone: string) {
  const value = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longOffset" })
    .formatToParts(date)
    .find((part) => part.type === "timeZoneName")?.value;
  const match = value?.match(/^GMT(?:([+-])(\d{2}):(\d{2}))?$/);
  if (!match) throw new Error(`Could not determine the time-zone offset for "${timeZone}".`);
  return match[1] ? `${match[1]}${match[2]}:${match[3]}` : "+00:00";
}

export function getDomainUrl(site: SiteConfig, appType: string) {
  return (
    site.domains.find((entry) => {
      if (entry.appType.toUpperCase() !== appType.toUpperCase()) return false;
      try {
        const url = new URL(entry.url);
        const hostname = url.hostname.toLowerCase();
        const isLoopback =
          hostname === "localhost" ||
          hostname.endsWith(".localhost") ||
          hostname === "127.0.0.1" ||
          hostname === "[::1]";
        return (url.protocol === "https:" || url.protocol === "http:") && !isLoopback;
      } catch {
        return false;
      }
    })?.url.replace(/\/+$/, "") || ""
  );
}

export function getAssetUrl(path: string, site?: SiteConfig) {
  if (/^https?:\/\//i.test(path)) return path;
  const assetPath = path.replace(/^\/+/, "");
  const pathWithTenant =
    site?.assetPrefix && !assetPath.toLowerCase().startsWith(`${site.assetPrefix.toLowerCase()}/`)
      ? `${site.assetPrefix}/${assetPath}`
      : assetPath;
  return `${RESTAURANT_ASSET_BASE_URL}/${pathWithTenant}`;
}

export function getPhoneDisplay(site: SiteConfig) {
  const countryDigits = site.countryCode.replace(/\D/g, "");
  const phoneDigits = site.phone.replace(/\D/g, "");
  const localNumber = countryDigits && phoneDigits.startsWith(countryDigits) ? phoneDigits.slice(countryDigits.length) : phoneDigits;
  return [site.countryCode, localNumber].filter(Boolean).join(" ");
}

export function getPhoneHref(site: SiteConfig) {
  const countryDigits = site.countryCode.replace(/\D/g, "");
  const phoneDigits = site.phone.replace(/\D/g, "");
  const number = countryDigits && phoneDigits.startsWith(countryDigits) ? phoneDigits : `${countryDigits}${phoneDigits}`;
  return number ? `tel:+${number}` : "";
}

export function getWhatsAppHref(site: SiteConfig) {
  const countryDigits = site.countryCode.replace(/\D/g, "");
  const phoneDigits = site.phone.replace(/\D/g, "");
  const number = countryDigits && phoneDigits.startsWith(countryDigits) ? phoneDigits : `${countryDigits}${phoneDigits}`;
  return number ? `https://wa.me/${number}` : "";
}

export function getMapsUrl(site: SiteConfig) {
  return site.address ? `https://maps.google.com/?q=${encodeURIComponent(site.address)}` : "";
}