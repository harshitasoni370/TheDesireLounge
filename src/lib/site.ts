import { API_BASE_URL } from "@/lib/api-config";

export interface NavLinkItem {
  label: string;
  href: string;
  external?: boolean;
}

export const NAV_LINKS: NavLinkItem[] = [
  { label: "Home", href: "/" },
  { label: "Sports", href: "/live-sports" },
];

export const GAMING_LINKS: NavLinkItem[] = [
  { label: "PlayStation", href: "/playstation" },
  { label: "Board Games", href: "/board-games" },
];

export const NAV_LINKS_TAIL: NavLinkItem[] = [
  { label: "Events", href: "/events" },
  { label: "Catering", href: "/catering" },
  { label: "Gallery", href: "/gallery" },
  { label: "About Us", href: "/about" },
];

export { API_BASE_URL };
export const RESTAURANT_API_BASE_URL = API_BASE_URL;
export const RESTAURANT_ASSET_BASE_URL = new URL(RESTAURANT_API_BASE_URL).origin;
export const GALLERY_API_BASE_URL = API_BASE_URL;
export const GALLERY_ASSET_BASE_URL = new URL(GALLERY_API_BASE_URL).origin;
export const GALLERY_API_ENDPOINTS = {
  images: "/Gallery/GetImageList",
  videos: "/Gallery/GetVideoList",
} as const;
export const EVENTS_API_BASE_URL = API_BASE_URL;
export const RESTAURANT_API_ENDPOINTS = {
  liveSports: "/Livesports/GetLiveSports",
  liveSportsCompetitions: "/Livesports/GetLiveSportsCompetitions",
  playstationGames: "/Playstation/Playstationgamelist",
  boardGames: "/BoardGame/Boardgamelist",
} as const;
export const WEBSITE_CONFIG_API_URL = `${API_BASE_URL}/WebsiteUrl/by-domain`;
export const HEADER_MODULES_API_URL = `${API_BASE_URL}/Modules/GetHeadreModules`;
