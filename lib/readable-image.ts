// Reading a shop picture's pixels in the browser. The CDN sends no CORS
// headers, so the picture comes through the storefront's own image route.

/** The photo through the storefront's image route (same origin), or as it is when it already is same-origin. */
export function readable(src: string, width = 1080): string {
  if (src.startsWith("/") && !src.startsWith("//")) return src;
  return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75`;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image"));
    img.src = src;
  });
}
