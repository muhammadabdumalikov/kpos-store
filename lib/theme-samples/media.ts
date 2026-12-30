/**
 * The themes whose sample pictures lie in public/theme-media/<theme>/; where each came
 * from is in docs/theme-media/<theme>.md. Without its key here a theme's preview uses the
 * plain packshot (lib/theme-preview) for goods and sections, and leaves out covers,
 * banners and clips, as the theme does for a shop that has none. So to take a theme's
 * pictures out, delete its key and its folder: nothing else refers to the files.
 */
export const WITH_MEDIA: ReadonlySet<string> = new Set(["chinni", "dovon", "lavha", "libos", "sado", "shabnam"]);
