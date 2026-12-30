import { DesktopFooter } from "./components/DesktopFooter";
import { DesktopHeader } from "./components/DesktopHeader";
import { MobileNav } from "./components/MobileNav";
import { PageNotFound } from "./components/PageNotFound";
import { isMenu } from "../lib/menu";
import { getStoreInfo, getStoreProducts, getStoreSections, type StoreInfo } from "../lib/store-api";
import { getStoreSlugServer } from "../lib/store-slug-server";
import { getThemePreview } from "../lib/theme-preview-server";
import { dressInfo } from "../lib/theme-samples";

/** An address that leads nowhere, inside the shop's own shell, not the framework's 404. */
export default async function NotFoundPage() {
  const slug = await getStoreSlugServer();
  const saved: StoreInfo | null = await getStoreInfo(slug).catch(() => null);

  // A kitchen has no shop pages: its menu is the home page (lib/menu).
  if (isMenu(saved)) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-16">
        <PageNotFound menu />
      </main>
    );
  }

  // The owner trying a theme on sees the same bar and footer as on its other pages.
  const preview = await getThemePreview();
  let info = saved;
  if (saved && preview) {
    const [empty, sections] = await Promise.all([
      getStoreProducts({ page: 1, limit: 1, slug }).then((r) => r.total === 0, () => false),
      getStoreSections(slug, preview),
    ]);
    info = dressInfo(saved, preview, empty, false, sections);
  }

  return (
    <>
      <DesktopHeader store={info} />
      <main className="mx-auto max-w-7xl px-4 pb-[calc(var(--nav-total)_+_24px)] lg:min-h-[70vh] lg:pb-16">
        <PageNotFound />
      </main>
      <MobileNav />
      <DesktopFooter store={info} />
    </>
  );
}
