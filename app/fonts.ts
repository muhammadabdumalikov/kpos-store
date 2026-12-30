import {
  Alegreya_Sans,
  Almarai,
  Barlow,
  Barlow_Semi_Condensed,
  Comfortaa,
  Cormorant_Garamond,
  Didact_Gothic,
  DM_Sans,
  EB_Garamond,
  Exo_2,
  Fustat,
  Geist,
  Geologica,
  Golos_Text,
  Host_Grotesk,
  IBM_Plex_Mono,
  IBM_Plex_Sans,
  Inter_Tight,
  Instrument_Serif,
  Inter,
  JetBrains_Mono,
  Libre_Bodoni,
  Literata,
  Manrope,
  Montserrat,
  Mulish,
  Nunito,
  Nunito_Sans,
  Onest,
  Oranienbaum,
  Oswald,
  Playfair,
  Playfair_Display,
  Prata,
  Raleway,
  Readex_Pro,
  Rubik,
  Shantell_Sans,
  Sofia_Sans,
  Sofia_Sans_Extra_Condensed,
  Sofia_Sans_Semi_Condensed,
  Unbounded,
  Yeseva_One,
  Ysabeau,
  Ysabeau_Office,
} from 'next/font/google';
import localFont from 'next/font/local';

// Gilroy is self-hosted from public/font/Gilroy. It covers Latin + Russian Cyrillic,
// but NOT the Uzbek-specific Cyrillic letters қ Қ ғ Ғ ҳ Ҳ — those are handled by the
// Cyrillic-complete fallback stack defined for --font-outfit in globals.css.
export const gilroy = localFont({
  src: [
    { path: '../public/font/Gilroy/Gilroy-Thin_0.ttf', weight: '100', style: 'normal' },
    { path: '../public/font/Gilroy/Gilroy-ThinItalic_0.ttf', weight: '100', style: 'italic' },
    { path: '../public/font/Gilroy/Gilroy-UltraLight_0.ttf', weight: '200', style: 'normal' },
    { path: '../public/font/Gilroy/Gilroy-UltraLightItalic_0.ttf', weight: '200', style: 'italic' },
    { path: '../public/font/Gilroy/Gilroy-Light_0.ttf', weight: '300', style: 'normal' },
    { path: '../public/font/Gilroy/Gilroy-LightItalic_0.ttf', weight: '300', style: 'italic' },
    { path: '../public/font/Gilroy/Gilroy-Regular_0.ttf', weight: '400', style: 'normal' },
    { path: '../public/font/Gilroy/Gilroy-RegularItalic_0.ttf', weight: '400', style: 'italic' },
    { path: '../public/font/Gilroy/Gilroy-Medium_0.ttf', weight: '500', style: 'normal' },
    { path: '../public/font/Gilroy/Gilroy-MediumItalic_0.ttf', weight: '500', style: 'italic' },
    { path: '../public/font/Gilroy/Gilroy-Semibold_0.ttf', weight: '600', style: 'normal' },
    { path: '../public/font/Gilroy/Gilroy-SemiboldItalic_0.ttf', weight: '600', style: 'italic' },
    { path: '../public/font/Gilroy/Gilroy-Bold_0.ttf', weight: '700', style: 'normal' },
    { path: '../public/font/Gilroy/Gilroy-BoldItalic_0.ttf', weight: '700', style: 'italic' },
    { path: '../public/font/Gilroy/Gilroy-Extrabold_0.ttf', weight: '800', style: 'normal' },
    { path: '../public/font/Gilroy/Gilroy-ExtraboldItalic_0.ttf', weight: '800', style: 'italic' },
    { path: '../public/font/Gilroy/Gilroy-Black_0.ttf', weight: '900', style: 'normal' },
    { path: '../public/font/Gilroy/Gilroy-BlackItalic_0.ttf', weight: '900', style: 'italic' },
  ],
  display: 'swap',
  variable: '--font-gilroy',
});

// Storefront theme fonts (lib/store-theme). Not preloaded: a shop uses one
// theme, and the browser fetches a font file only when the page actually sets
// text in that family, so only the active theme's fonts ever download. The
// root layout puts just the active theme's variables on <html>. Variable
// fonts, so one file per subset covers every weight. Every family here has
// cyrillic-ext, so the Uzbek letters қ ғ ҳ render in the theme's own font
// (Jost, the mockup's body font, lacks them; Mulish has close metrics).
// next/font needs literal options here, hence the repetition.

/** Jurnal: editorial serif headings. */
export const cormorant = Cormorant_Garamond({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  variable: '--font-cormorant',
});
/** Jurnal: body. */
export const mulish = Mulish({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  variable: '--font-mulish',
});
/** Afisha: poster headings. */
export const unbounded = Unbounded({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  variable: '--font-unbounded',
});
/** Afisha: body. */
export const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  variable: '--font-jetbrains',
});
/**
 * Javon: the shop's name and headings. Roboto Flex cut down to what the theme
 * uses (its display cut at weight 500, the width axis alone): Google's file
 * with the display cut is 195 KB, these are 40 and 17. The width axis lets any
 * name fill the screen from edge to edge. No fallback faces: the Latin one
 * would take the Russian letters before the Cyrillic file.
 */
export const robotoFlexLatin = localFont({
  src: './soha/fonts/roboto-flex-display-latin.woff2',
  weight: '500',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-stretch', value: '25% 151%' },
    {
      prop: 'unicode-range',
      value:
        'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
    },
  ],
  variable: '--font-flex',
});
export const robotoFlexCyrillic = localFont({
  src: './soha/fonts/roboto-flex-display-cyrillic.woff2',
  weight: '500',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-stretch', value: '25% 151%' },
    { prop: 'unicode-range', value: 'U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116' },
  ],
  variable: '--font-flex-cyrillic',
});
/** Javon: everything but the headings. */
export const geist = Geist({
  subsets: ['latin', 'latin-ext', 'cyrillic'],
  display: 'swap',
  preload: false,
  variable: '--font-geist',
});
/** Tungi: headings and body. */
export const onest = Onest({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  variable: '--font-onest',
});

// Trade themes (lib/soha-looks). The same rules as above: every family has
// cyrillic-ext, none is preloaded, and only the active theme's variables reach
// <html>. Each theme has a display face of its own, chosen after the real
// shops of its trade; a static family names the weights it needs.

/** Bozor: headings and body. */
export const geologica = Geologica({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  variable: '--font-geologica',
});

/** Usta: condensed caps, as on a builders' merchant's signs. */
export const oswald = Oswald({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  variable: '--font-oswald',
});

/** Usta and Daftar: body. */
export const golos = Golos_Text({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  variable: '--font-golos',
});

/** Guldasta: an upright display serif (one weight). Its body is Mulish. */
export const prata = Prata({
  // No latin-ext subset; the Uzbek apostrophes (U+02BB, U+02BC) are in latin.
  subsets: ['latin', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  weight: '400',
  variable: '--font-prata',
});

/** Mayin: a flared sans in the manner of Optima, the cosmetics classic. */
export const ysabeau = Ysabeau({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  variable: '--font-ysabeau',
});

/** Mayin: body. */
export const ysabeauOffice = Ysabeau_Office({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  variable: '--font-ysabeau-office',
});

/** O'ynoqi: round headings. */
export const comfortaa = Comfortaa({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  variable: '--font-comfortaa',
});

/** O'ynoqi: body. */
export const nunito = Nunito({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  variable: '--font-nunito',
});

/** Texno: headings and body. */
export const plexSans = IBM_Plex_Sans({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  variable: '--font-plex',
});

/** Texno: a product's options (128 GB, 45 mm). */
export const plexMono = IBM_Plex_Mono({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  weight: ['500'],
  variable: '--font-plex-mono',
});

/** Ro'zg'or: headings and body. */
export const rubik = Rubik({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  variable: '--font-rubik',
});

/** Kitob: a book face for headings and body. */
export const literata = Literata({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  style: ['normal', 'italic'],
  variable: '--font-literata',
});

/** Marafon: slanted condensed caps. */
export const sofiaXCondensed = Sofia_Sans_Extra_Condensed({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  style: ['normal', 'italic'],
  variable: '--font-sofia-xcond',
});

/** Marafon: body. */
export const sofia = Sofia_Sans({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  variable: '--font-sofia',
});

/** Tuhfa: a greeting-card display serif (one weight). */
export const yeseva = Yeseva_One({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  weight: '400',
  variable: '--font-yeseva',
});

/** Tuhfa: body. */
export const nunitoSans = Nunito_Sans({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  variable: '--font-nunito-sans',
});

/** Uy: light headings and body. */
export const raleway = Raleway({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  variable: '--font-raleway',
});

/** Garaj: slanted caps for titles, upright for the body. */
export const exo2 = Exo_2({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  style: ['normal', 'italic'],
  variable: '--font-exo2',
});

/** Daftar: marker headings. */
export const shantell = Shantell_Sans({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  variable: '--font-shantell',
});

/** Butik: a plain modern grotesque for names, titles and prices; Atelye's body. */
export const manrope = Manrope({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  variable: '--font-manrope',
});

/** Atelye: a tailoring house's serif for the cover line and the titles. Its body is Manrope. */
export const ebGaramond = EB_Garamond({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  variable: '--font-ebgaramond',
});

/**
 * Xonadon's titles and names: the open Bodoni nearest to Bodoni PT, which
 * Balmuda licenses. It has no Cyrillic: `playfair` draws that. xonadon.css
 * names the family itself and not this variable, which carries a stand-in
 * (Times, whatever `adjustFontFallback` says) that would take Russian first.
 */
export const libreBodoni = Libre_Bodoni({
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  preload: false,
  variable: '--font-librebodoni',
});

/** Xonadon's titles in Cyrillic, Uzbek letters included. */
export const playfair = Playfair({
  subsets: ['cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  axes: ['opsz'],
  variable: '--font-playfair',
});

/** Xonadon: the rest of the text. The open face nearest to Gotham. */
export const montserrat = Montserrat({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  variable: '--font-montserrat',
});

/** Rasta: all of it. The open face nearest to the Helvetica Neue that Ganni had drawn for itself. */
export const interTight = Inter_Tight({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  variable: '--font-inter-tight',
});

/**
 * Qator: all but the headings. Inter with its round one-storey "a" in place of
 * the usual one (rsms/inter 4.001, cut to weights 400-600), a little smaller:
 * the open face nearest to the Forma DJR that 2MOOD licenses.
 */
export const interRoundLatin = localFont({
  src: './soha/fonts/inter-round-latin.woff2',
  weight: '400 600',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: 'size-adjust', value: '94%' },
    {
      prop: 'unicode-range',
      value:
        'U+0000-017F, U+018F, U+0259, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2009-2022, U+2026, U+202F, U+2032-2033, U+2039-203A, U+20AC, U+20BD, U+2122, U+2190-2193, U+2212, U+2215',
    },
  ],
  variable: '--font-inter-round',
});
export const interRoundCyrillic = localFont({
  src: './soha/fonts/inter-round-cyrillic.woff2',
  weight: '400 600',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: 'size-adjust', value: '94%' },
    { prop: 'unicode-range', value: 'U+0301, U+0400-045F, U+0490-0493, U+049A-049B, U+04B0-04B3, U+2116' },
  ],
  variable: '--font-inter-round-cyrillic',
});

/** Qator's headings: the open face nearest to 2MOOD's Alverata Light. Its letters are small: qator.css sets it larger. */
export const alegreyaSans = Alegreya_Sans({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  weight: '400',
  display: 'swap',
  preload: false,
  variable: '--font-alegreya-sans',
});

/**
 * Juft: the open face nearest to the Toteme Sans of toteme.com, for Latin. It
 * has no Cyrillic; Didact Gothic, of the same build, brings it. juft.css sets
 * both to one height and names the families themselves, as xonadon.css does.
 */
export const readexPro = Readex_Pro({
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  preload: false,
  variable: '--font-readex',
});
export const didactGothic = Didact_Gothic({
  subsets: ['cyrillic', 'cyrillic-ext'],
  weight: '400',
  display: 'swap',
  preload: false,
  variable: '--font-didact',
});

/** Lavha and Chinni: body. It has no Cyrillic: Onest (Lavha) and Golos (Chinni) take those letters. */
export const fustat = Fustat({
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  variable: '--font-fustat',
});

/** Lavha: titles and the menu. No Cyrillic either: Onest. */
export const hostGrotesk = Host_Grotesk({
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  variable: '--font-host',
});

/** Libos and Chinni: a narrow, tall serif for names, titles and buttons, the last word of a title in its italic.
 *  It has no Cyrillic, so Oranienbaum takes those letters; without `adjustFontFallback: false` the
 *  generated fallback face would take them first. */
export const instrumentSerif = Instrument_Serif({
  subsets: ['latin', 'latin-ext'],
  weight: '400',
  style: ['normal', 'italic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  variable: '--font-instrument-serif',
});

export const oranienbaum = Oranienbaum({
  subsets: ['cyrillic', 'cyrillic-ext'],
  weight: '400',
  display: 'swap',
  preload: false,
  variable: '--font-oranienbaum',
});

/** Libos: the body. No Cyrillic either: Golos takes it. */
export const almarai = Almarai({
  subsets: ['latin'],
  weight: ['400', '700'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  variable: '--font-almarai',
});

/** Shabnam: titles and buttons. It has no Russian letters and no fallback face: Onest, next in the stack, draws them. Its body is Nunito. */
export const dmSans = DM_Sans({
  subsets: ['latin', 'latin-ext'],
  axes: ['opsz'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  variable: '--font-dm-sans',
});

/** Shabnam: the end of a title, in italic. */
export const playfairDisplay = Playfair_Display({
  subsets: ['latin', 'latin-ext', 'cyrillic'],
  display: 'swap',
  preload: false,
  style: 'italic',
  variable: '--font-playfair-display',
});

/** Sado: a plain engineered sans, bold in the titles (no Cyrillic: Sofia Sans takes it). */
export const barlow = Barlow({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '700', '900'],
  display: 'swap',
  preload: false,
  // Or the stand-in Arial would take the Cyrillic before Sofia Sans does.
  adjustFontFallback: false,
  variable: '--font-barlow',
});

/** Dovon: titles and buttons. It has no Cyrillic; Sofia Sans Semi Condensed after it sets Russian. */
export const barlowSemi = Barlow_Semi_Condensed({
  weight: '700',
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  variable: '--font-barlow-semi',
});

export const sofiaSemi = Sofia_Sans_Semi_Condensed({
  weight: '700',
  subsets: ['cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  variable: '--font-sofia-semi',
});

/** Dovon: body. */
export const inter = Inter({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
  preload: false,
  variable: '--font-inter',
});
