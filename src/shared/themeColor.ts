import type { Theme } from "./settingsModel";

/**
 * The colour of the browser's own bar around the page, which an installed app shows as its title
 * bar. It matches each theme's page background, so the bar and the app read as one surface. The
 * script in index.html sets the same colours before the first paint, so keep the two in step.
 */
export const THEME_COLORS: Record<Theme, string> = {
  light: "#fbfaf8",
  dark: "#0e0e11",
};

/** Sets the browser bar colour for a theme. */
export function applyThemeColor(theme: Theme, doc: Document = document): void {
  doc.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLORS[theme]);
}
