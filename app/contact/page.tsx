import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { DesktopFooter } from "../components/DesktopFooter";
import { DesktopHeader } from "../components/DesktopHeader";
import { MobileHeader } from "../components/MobileHeader";
import { MobileNav } from "../components/MobileNav";
import { ShabnamContact } from "../components/soha/looks/shabnam-contact";
import { isMenu } from "../../lib/menu";
import { CONTACT_LABEL, hasContact } from "../../lib/shabnam-contact";
import { getStoreInfo, getStoreSections } from "../../lib/store-api";
import { getStoreSlugServer } from "../../lib/store-slug-server";
import { getThemePreview } from "../../lib/theme-preview-server";
import { dressInfo } from "../../lib/theme-samples";
import "../soha/shabnam-contact.css";

// The contact page. Shabnam only: with any other theme this address is not
// found, as before.

export const metadata: Metadata = { title: CONTACT_LABEL.uz, alternates: { canonical: "/contact" } };

export default async function ContactPage() {
  const slug = await getStoreSlugServer();
  const [saved, preview] = await Promise.all([getStoreInfo(slug).catch(() => null), getThemePreview()]);
  if (isMenu(saved)) redirect("/");
  if (!saved || (preview ?? saved.theme) !== "shabnam") notFound();
  // `true`: no sample cover here, the section's sample brings its own picture.
  const info = preview ? dressInfo(saved, preview, false, true, await getStoreSections(slug, preview)) : saved;
  if (!hasContact(info)) notFound();

  return (
    <>
      <DesktopHeader store={info} />
      <MobileHeader store={info} />
      <main>
        <ShabnamContact info={info} />
      </main>
      <MobileNav />
      <DesktopFooter store={info} />
    </>
  );
}
