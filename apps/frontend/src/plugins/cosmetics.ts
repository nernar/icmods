import type { DarkTheme } from "./theme/index.ts";

export type DisplayMode = "list" | "gallery" | "grid";

export type DisplayLocation =
  | "mod"
  | "modpack"
  | "server"
  | "user"
  | "collection";

export interface Cosmetics {
  rightSearchLayout: boolean;
  leftContentLayout: boolean;
  advancedRendering: boolean;
  externalLinksNewTab: boolean;
  notUsingBlockers: boolean;
  hideHorizonPromos: boolean;
  preferredDarkTheme: DarkTheme;
  searchDisplayMode: Record<DisplayLocation, DisplayMode>;
  hideStagingBanner: boolean;
  festiveDecorations: boolean;
}

export default defineNuxtPlugin({
  name: "cosmetics",
  setup() {
    const cosmetics = useCookie<Cosmetics>("cosmetics", {
      maxAge: 60 * 60 * 24 * 365 * 10,
      sameSite: "lax",
      secure: true,
      httpOnly: false,
      path: "/",
      default: () => ({
        rightSearchLayout: false,
        leftContentLayout: false,
        advancedRendering: true,
        externalLinksNewTab: true,
        notUsingBlockers: false,
        hideHorizonPromos: false,
        preferredDarkTheme: "dark",
        searchDisplayMode: {
          mod: "list",
          modpack: "gallery",
          server: "grid",
          user: "list",
          collection: "list",
        },
        hideStagingBanner: false,
        festiveDecorations: true,
      }),
    });

    return { provide: { cosmetics } };
  },
});
