import { COOKIE_MAX_AGE_SECONDS } from "./preferences.constants";
import type { Theme } from "./preferences.types";

export const writeCookie = (name: string, value: string): void => {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${COOKIE_MAX_AGE_SECONDS}; SameSite=Lax`;
};

// The tab icon links are set by the root layout, one per OS scheme. A theme chosen in the app picks one of them
// for every scheme; "system" gives the media queries back.
const syncTabIcon = (theme: Theme): void => {
  for (const link of document.querySelectorAll<HTMLLinkElement>(
    'link[rel="icon"][href^="/icons/"]',
  )) {
    link.dataset.media ??= link.media;
    const scheme = link.href.includes("icon-dark") ? "dark" : "light";
    link.media = theme === "system" ? link.dataset.media : scheme === theme ? "all" : "not all";
  }
};

// "system" removes the attribute, so themes.css follows the OS.
export const applyTheme = (theme: Theme): void => {
  const root = document.documentElement;
  if (theme === "system") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", theme);
  syncTabIcon(theme);
};
