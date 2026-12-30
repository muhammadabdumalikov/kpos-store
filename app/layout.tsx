import { LocaleProvider } from "@/context/LocaleContext";
import { StoreThemeProvider } from "@/context/StoreThemeContext";
import { TelegramProvider } from "@/context/TelegramContext";
import { ThemeProvider } from "@/context/ThemeContext";
import type { Metadata } from "next";
import Script from "next/script";
import { Suspense } from "react";
import { BodyScrollMemory } from "./components/BodyScrollMemory";
import { PreviewBeacon } from "./components/PreviewBeacon";
import TopLoadingBar from "./components/TopLoadingBar";
import { Tracking } from "./components/Tracking";
import { getStoreInfo, getStoreSections } from "../lib/store-api";
import { shabnamScheme } from "../lib/shabnam-scheme";
import { storeAccentCss } from "../lib/store-accent";
import { getStoreSlugServer } from "../lib/store-slug-server";
import { FALLBACK_DESCRIPTION, FALLBACK_TITLE, shopWords } from "../lib/page-meta";
import { BODY_SCROLL_SCRIPT } from "../lib/page-scroll";
import { getSiteOrigin } from "../lib/site-url";
import { SOHA_LOOKS, type SohaKey } from "../lib/soha-looks";
import { normalizeSohaKey, normalizeStoreTheme, themeScheme, type StoreTheme } from "../lib/store-theme";
import { getThemePreview } from "../lib/theme-preview-server";
import { cleanTrackingIds, NO_TRACKING, type TrackingIds } from "../lib/tracking";
import {
  alegreyaSans,
  almarai,
  barlow,
  barlowSemi,
  comfortaa,
  cormorant,
  didactGothic,
  dmSans,
  ebGaramond,
  exo2,
  fustat,
  geologica,
  gilroy,
  golos,
  interRoundCyrillic,
  interRoundLatin,
  interTight,
  hostGrotesk,
  instrumentSerif,
  inter,
  jetbrainsMono,
  libreBodoni,
  literata,
  manrope,
  montserrat,
  mulish,
  nunito,
  nunitoSans,
  onest,
  oranienbaum,
  oswald,
  playfair,
  playfairDisplay,
  plexMono,
  plexSans,
  prata,
  raleway,
  readexPro,
  geist,
  robotoFlexCyrillic,
  robotoFlexLatin,
  rubik,
  shantell,
  sofia,
  sofiaSemi,
  sofiaXCondensed,
  unbounded,
  yeseva,
  ysabeau,
  ysabeauOffice,
} from "./fonts";
import "./globals.css";

/**
 * The shop's name and tagline for the tab, search results and link previews
 * (Telegram, Instagram). Pages add their own title in front of the shop's
 * name through the template ("Krossovka · Salom Market"). `metadataBase` makes
 * every relative canonical and image address absolute on this shop's host.
 */
export async function generateMetadata(): Promise<Metadata> {
  const slug = await getStoreSlugServer();
  const origin = await getSiteOrigin();
  const base: Metadata = origin ? { metadataBase: new URL(origin) } : {};
  let info: Awaited<ReturnType<typeof getStoreInfo>>;
  try {
    info = await getStoreInfo(slug);
  } catch {
    return { ...base, title: FALLBACK_TITLE, description: FALLBACK_DESCRIPTION };
  }
  const { name, description, image } = shopWords(info);
  return {
    ...base,
    title: { default: name, template: `%s · ${name}` },
    description,
    applicationName: name,
    openGraph: {
      type: "website",
      siteName: name,
      title: name,
      description,
      locale: "uz_UZ",
      ...(image ? { images: [{ url: image, alt: name }] } : {}),
    },
    twitter: { card: info.cover ? "summary_large_image" : "summary", title: name, description },
  };
}

/**
 * The shop's look for the `<head>` and `<html>`: its accent colour and photo
 * shape as CSS (null for the defaults), and its storefront theme. Read here,
 * on the server, so the first paint is already in the shop's colour and
 * theme. The same request as the pages make, so within one render it is
 * deduplicated, and across renders it is the 60-second data cache.
 *
 * `preview` (lib/theme-preview) stands in for the saved theme: the owner is
 * looking at their home page in a theme they have not chosen yet.
 */
async function loadShopLook(preview: string | null): Promise<{ css: string | null; theme: StoreTheme; soha: SohaKey | null; scheme: string | null }> {
  // Outside the try: reading the host is what makes the route per-request,
  // and Next signals that by throwing; it must not be swallowed.
  const slug = await getStoreSlugServer();
  try {
    const info = await getStoreInfo(slug);
    // Portrait cards (4:5, or the theme's own --card-portrait) for shops that
    // photograph clothes on people; a fixed string, never API text. Square needs nothing: it is the default.
    const shape = info.photoShape === "portrait" ? ":root{--card-aspect:var(--card-portrait,4/5)}" : "";
    const key = preview ?? info.theme;
    const soha = normalizeSohaKey(key);
    // A trade theme brings an accent of its own for a shop that chose none.
    const accent = info.accent ?? (soha ? SOHA_LOOKS[soha].accent : null);
    // Shabnam's saved colour scheme. A preview asks for this minute's: the
    // owner may have saved it for Shabnam while the shop is still on another theme.
    const sections =
      soha !== "shabnam" ? null : ((preview ? await getStoreSections(slug, preview) : null) ?? (normalizeSohaKey(info.theme) === soha ? info.sections : null));
    return {
      css: (storeAccentCss(accent) ?? "") + shape || null,
      theme: normalizeStoreTheme(key),
      soha,
      scheme: shabnamScheme(sections),
    };
  } catch {
    // Colour, shape and theme are decoration: the shop opens in the defaults.
    return { css: null, theme: normalizeStoreTheme(preview), soha: normalizeSohaKey(preview), scheme: null };
  }
}

/**
 * The shop's ad tracker ids (REKLAMA-KUZATUV.md), each kept only when it
 * matches its strict format (lib/tracking), so nothing else from the API can
 * reach a script. The same deduplicated request as loadShopLook.
 */
async function loadTracking(): Promise<TrackingIds> {
  const slug = await getStoreSlugServer();
  try {
    return cleanTrackingIds((await getStoreInfo(slug)).tracking);
  } catch {
    // Trackers are extras: the shop opens without them.
    return NO_TRACKING;
  }
}

/** Font variables for the active theme only; default keeps Gilroy alone. */
const THEME_FONTS: Record<StoreTheme, string> = {
  default: "",
  jurnal: `${cormorant.variable} ${mulish.variable}`,
  afisha: `${unbounded.variable} ${jetbrainsMono.variable}`,
  tungi: onest.variable,
};
const SOHA_FONTS: Record<SohaKey, string> = {
  bozor: geologica.variable,
  usta: `${oswald.variable} ${golos.variable}`,
  guldasta: `${prata.variable} ${mulish.variable}`,
  mayin: `${ysabeau.variable} ${ysabeauOffice.variable}`,
  shabnam: `${dmSans.variable} ${playfairDisplay.variable} ${nunito.variable} ${onest.variable}`,
  oynoqi: `${comfortaa.variable} ${nunito.variable}`,
  texno: `${plexSans.variable} ${plexMono.variable}`,
  sado: `${barlow.variable} ${sofia.variable}`,
  rozgor: rubik.variable,
  kitob: literata.variable,
  marafon: `${sofiaXCondensed.variable} ${sofia.variable}`,
  dovon: `${barlowSemi.variable} ${sofiaSemi.variable} ${inter.variable}`,
  tuhfa: `${yeseva.variable} ${nunitoSans.variable}`,
  uy: raleway.variable,
  chinni: `${fustat.variable} ${instrumentSerif.variable} ${oranienbaum.variable} ${golos.variable}`,
  garaj: exo2.variable,
  daftar: `${shantell.variable} ${golos.variable}`,
  butik: manrope.variable,
  atelye: `${ebGaramond.variable} ${manrope.variable}`,
  nafis: `${cormorant.variable} ${manrope.variable}`,
  javon: `${robotoFlexLatin.variable} ${robotoFlexCyrillic.variable} ${geist.variable}`,
  sopol: `${prata.variable} ${geist.variable}`,
  xonadon: `${montserrat.variable} ${libreBodoni.variable} ${playfair.variable}`,
  rasta: interTight.variable,
  qator: `${interRoundLatin.variable} ${interRoundCyrillic.variable} ${alegreyaSans.variable}`,
  juft: `${readexPro.variable} ${didactGothic.variable}`,
  lavha: `${hostGrotesk.variable} ${fustat.variable} ${onest.variable}`,
  libos: `${instrumentSerif.variable} ${oranienbaum.variable} ${almarai.variable} ${golos.variable}`,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const preview = await getThemePreview();
  const [{ css: shopCss, theme, soha, scheme: colours }, tracking] = await Promise.all([
    loadShopLook(preview),
    // The owner trying themes on is not a shopper: no ad tracker hears of it.
    preview ? NO_TRACKING : loadTracking(),
  ]);
  const scheme = themeScheme(theme, soha);
  const look = soha ? SOHA_LOOKS[soha] : null;
  // A themed shop's scheme is fixed (lib/store-theme): Tungi is dark from the
  // first paint; the provider below keeps the class as it is.
  const htmlClass = [gilroy.variable, soha ? SOHA_FONTS[soha] : THEME_FONTS[theme], scheme === "dark" ? "dark" : ""].filter(Boolean).join(" ");
  return (
    <html
      lang="uz"
      data-theme={soha ?? theme}
      // A trade theme: marks the shared chrome for its corners and phone bar.
      data-soha={soha ? "" : undefined}
      data-corner={look?.corner}
      data-bar={look?.bar}
      // Shabnam's colour scheme (soha/shabnam-ranglar.css); none for its own olive.
      data-scheme={colours ?? undefined}
      // A theme preview (lib/theme-preview): the key, for code with no
      // React context (the cart's storage, the back button).
      data-preview={preview ?? undefined}
      className={htmlClass}
      style={{ ["--tg-viewport-height" as string]: "100vh", ["--tg-viewport-stable-height" as string]: "100vh" }} suppressHydrationWarning>
      <head>
        {/* This shop's look over the defaults in globals.css: its brand
            scale and its card photo shape. Built from fixed tables and
            strings (lib/store-accent), never from API text. The theme's own
            tokens key off data-theme on <html>. */}
        {shopCss && <style dangerouslySetInnerHTML={{ __html: shopCss }} />}
        {preview && <meta name="robots" content="noindex, nofollow" />}
        {/* Telegram's in-app browser on iOS: <body> scrolls, not the document
            (lib/page-scroll). A fixed string, run before the first paint. */}
        <script dangerouslySetInnerHTML={{ __html: BODY_SCROLL_SCRIPT }} />
        {/* Telegram Mini App SDK. Loaded on every page: the same build serves
            the plain web storefront (where it stays inert) and the mini app. */}
        <Script
          src="https://telegram.org/js/telegram-web-app.js"
          strategy="beforeInteractive"
        />
      </head>
      <body className="min-h-screen bg-white dark:bg-gray-900" suppressHydrationWarning>
        {/* Ad trackers: nothing visible, nothing loaded without an id. */}
        <Tracking ids={tracking} />
        <BodyScrollMemory />
        {preview && (
          // It reads the address, which a page drawn ahead of time has not got.
          <Suspense fallback={null}>
            <PreviewBeacon theme={preview} />
          </Suspense>
        )}
        <StoreThemeProvider theme={theme} soha={soha} preview={preview}>
          <ThemeProvider forced={scheme}>
            <LocaleProvider>
              <TelegramProvider>
                <TopLoadingBar>{children}</TopLoadingBar>
              </TelegramProvider>
            </LocaleProvider>
          </ThemeProvider>
        </StoreThemeProvider>
      </body>
    </html>
  );
}
