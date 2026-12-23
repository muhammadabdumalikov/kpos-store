"use client";
/* eslint-disable @next/next/no-img-element -- banners come straight from storage at their stored size */

import Link from "@/app/components/ShopLink";
import type { ReactNode } from "react";
import type { StoreBanner } from "@/lib/store-api";
import { focus } from "../parts";

// Javon's banners, after the pictures: each whole, at the shape the shop made
// it (2:1), its title and line under it and never over it; two in a row on a
// wide screen, one that slides under the finger on a phone.

export function JavonBanners({ banners }: { banners: StoreBanner[] }) {
  if (banners.length === 0) return null;
  return (
    <div className="javon-banners no-scrollbar" data-one={banners.length === 1 || undefined}>
      {banners.map((b) => (
        <BannerLink key={b.id} banner={b}>
          <img src={b.image} alt={b.title ?? ""} loading="lazy" decoding="async" draggable={false} />
          {b.title && <strong>{b.title}</strong>}
          {b.subtitle && <span>{b.subtitle}</span>}
          {b.buttonLabel?.trim() && b.link.type !== "none" && <u>{b.buttonLabel.trim()}</u>}
        </BannerLink>
      ))}
    </div>
  );
}

function BannerLink({ banner, children }: { banner: StoreBanner; children: ReactNode }) {
  const { type, value } = banner.link;
  const className = `javon-banner ${focus}`;
  if (type === "url" && value) {
    return (
      <a href={value} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  }
  const href =
    type === "product" && value
      ? `/products/${encodeURIComponent(value)}`
      : type === "category" && value
        ? `/catalog?category=${encodeURIComponent(value)}`
        : null;
  if (!href) return <div className="javon-banner">{children}</div>;
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
