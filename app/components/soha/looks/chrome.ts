import type { ComponentType, ReactNode } from "react";
import type { CatalogProduct } from "@/lib/catalog-pages";
import type { SortValue } from "@/lib/catalog-sort";
import type { OptionChoice } from "@/lib/product-options";
import type { SohaKey } from "@/lib/soha-looks";
import type { StoreCategory, StoreInfo } from "@/lib/store-api";
import type { CheckoutFulfillment } from "../../checkout/useCheckoutFulfillment";
import type { ProductViewProduct } from "../../ProductView";
import { DovonBar, DovonFooter } from "./dovon-chrome";
import { DovonCatalogBody } from "./dovon-filters";
import { DovonCartAfter, DovonCartNote, DovonCartTop, DovonCatalogFoot, DovonCatalogTile, DovonCrumbs, DovonDetails, DovonProductAfter, DovonRelated } from "./dovon-pages";
import { DovonBuy, DovonZoom } from "./dovon-product";
import { ChinniBar, ChinniFooter } from "./chinni-chrome";
import { chinniPages } from "./chinni-pages";
import { LibosBar, LibosFooter } from "./libos-chrome";
import { LIBOS_PAGES } from "./libos-pages";
import { SadoCartEmpty, SadoCartTop } from "./sado-cart";
import { SadoBar, SadoFooter } from "./sado-chrome";
import { SadoAfter, SadoBuy, SadoTile } from "./sado-goods";
import { JavonBar, JavonFooter } from "./javon-chrome";
import { JuftBar, JuftFooter } from "./juft-chrome";
import { QatorBar } from "./qator-chrome";
import { ShabnamBar, ShabnamFooter } from "./shabnam-chrome";
import { shabnamPages } from "./shabnam-pages";
import { LavhaBar, LavhaFooter } from "./lavha-chrome";
import { lavhaPages } from "./lavha-pages";

type CatalogGo = (next: { category?: string; sort?: SortValue; q?: string }) => void;

/** What the category on screen says about itself. */
export type CategoryAbout = Pick<StoreCategory, "image" | "banner" | "description">;

/** What a theme may put in place of a part of the inner pages. Every one is
 *  optional: without it the page keeps the shared part. */
export type SohaPages = {
  /** Product page, every width: in place of the desktop's "Orqaga" link. */
  Crumbs?: ComponentType<{ category: { id: string; name: string } | null; name: string }>;
  /** Product page: in place of the delivery lines and the description. */
  Details?: ComponentType<{ description: string | null; info: StoreInfo | null; product: ProductViewProduct }>;
  /** Product page: between the price and the choices. `left` is the stock of what is picked, null when it is not known. */
  ProductLead?: ComponentType<{ product: ProductViewProduct; description: string | null; info: StoreInfo | null; left: number | null; soldOut: boolean; lowStock: boolean; onOrder: boolean; weighed: boolean }>;
  /** Product page: a block between the product and "Shu boʼlimdan". */
  ProductAfter?: ComponentType<{ product: ProductViewProduct; info: StoreInfo | null }>;
  /** Product page: one more action after the add button ("Buy now"), with the line it is for;
   *  `photo`, `amount` and `unit` as the page shows them for what is picked. */
  ProductBuy?: ComponentType<{ id: string; name: string; price: number; max: number; options?: OptionChoice[]; soldOut: boolean; beforeAdd?: () => boolean; photo: string | null; amount: string; unit: string | null }>;
  /** Product page: beside the h1 (a share button). */
  TitleEnd?: ComponentType<{ name: string }>;
  /** Product page: in place of the photos. */
  Gallery?: ComponentType<{ images: string[]; name: string; soldOut: boolean }>;
  /** Product page: the words of the title over the related products. */
  RelatedTitle?: ComponentType<{ text: string }>;
  /** Product page: over each photo of the shared gallery (opens it large). `current`: the photo in view. */
  PhotoZoom?: ComponentType<{ images: string[]; name: string; at: number; current: boolean }>;
  /** Product page: a quantity box stays beside the add button, and the button
   *  adds that many; otherwise the button turns into a stepper. */
  buyBox?: boolean;
  /** Product page, phone: the buy row stands in the page, with no bar pinned above the bottom edge. */
  buyInPage?: boolean;
  /** Product page: previous and next buttons on the photo; "loop": both always there, past an end the photos start over. */
  galleryArrows?: boolean | "loop";
  /** Product page: a choice whose every value has a photo of its own (a colour) is picked on the photos. */
  optionPhotos?: boolean;
  /** Product page: in place of the grid of related goods. */
  Related?: ComponentType<{ title: string; href: string; products: CatalogProduct[] }>;
  /** Catalogue: in place of the title; it renders the page's h1 itself. */
  CatalogTop?: ComponentType<{
    heading: string;
    categories: { id: string; name: string }[];
    category: { id: string; name: string } | null;
    query: string;
    total: number;
    products: CatalogProduct[];
    go: CatalogGo;
    about?: CategoryAbout | null;
    /** CatalogTop's info: for a theme with settings of its own there. */
    info?: StoreInfo | null;
  }>;
  /** Catalogue: in place of the category chips, the count and the sort menu. */
  CatalogTools?: ComponentType<{
    categories: { id: string; name: string }[];
    category: string;
    sort: SortValue;
    query: string;
    total: number;
    pending: boolean;
    go: CatalogGo;
  }>;
  /** Catalogue: the tools and the list in one, in place of the chips, the count and
   *  the sort menu; `children` is the shared list, which it puts where it wants. */
  CatalogBody?: ComponentType<{
    categories: { id: string; name: string }[];
    category: string;
    requestCategory: string;
    sort: SortValue;
    query: string;
    total: number;
    products: CatalogProduct[];
    pending: boolean;
    info?: StoreInfo | null;
    children: ReactNode;
  }>;
  /** Catalogue: one more cell of the grid, after the fourth product, when
   *  nothing is searched for and seven or more products are listed. */
  CatalogTile?: ComponentType<{ category: string; products: CatalogProduct[] }>;
  /** Catalogue and related goods: the cards get the values of the first choice, as on the home page. */
  gridOptions?: boolean;
  /** Catalogue: in place of loading the next page by scrolling: how many are shown, and a button for more. */
  CatalogMore?: ComponentType<{ shown: number; total: number; loading: boolean; onMore: () => void }>;
  /** Catalogue: under the list, the numbers of its pages. For a look with `pageSize`
   *  (lib/soha-looks), whose list comes page by page, and only when there are two or more. */
  CatalogPager?: ComponentType<{ page: number; pages: number; hrefOf: (page: number) => string }>;
  /** Catalogue: a block after the grid. */
  CatalogFoot?: ComponentType<{ category: string; products: CatalogProduct[]; info?: StoreInfo | null }>;
  /** Cart page: in place of the title; it renders the page's h1 itself. `freeFrom`
   *  is the sum the shop delivers free from, null when it has none. */
  CartTop?: ComponentType<{ subtotal: number; count: number; freeFrom: number | null }>;
  /** Cart page: at the head of the summary column. */
  CartSummaryTop?: ComponentType<{ subtotal: number; model: CheckoutFulfillment }>;
  /** Cart page: a block under the cart, shown while it holds something. */
  CartAfter?: ComponentType<{ ids: string[] }>;
  /** The theme has a cart panel: the cart page takes over the note typed there (lib/cart-note) and a product added while the page is open. */
  cartLive?: boolean;
  /** Cart page: in place of the "cart is empty" panel. */
  CartEmpty?: ComponentType;
};

/** A theme's own frame around every page (`bar: "over"` in lib/soha-looks). */
export type SohaChrome = {
  /** The bar on every width; it holds the shop's name, search, the language, orders and the cart. */
  Bar: ComponentType<{ store?: StoreInfo | null; home?: boolean }>;
  /** The footer on every width; it carries the platform credit. */
  Footer: ComponentType<{ store?: StoreInfo | null }>;
  pages?: SohaPages;
};

const JAVON: SohaChrome = { Bar: JavonBar, Footer: JavonFooter };

/** The themes with a frame of their own; any other on `bar: "over"` wears Javon's (Sopol). */
const SOHA_CHROME: Partial<Record<SohaKey, SohaChrome>> = {
  qator: { Bar: QatorBar, Footer: JavonFooter },
  juft: { Bar: JuftBar, Footer: JuftFooter },
  sado: {
    Bar: SadoBar,
    Footer: SadoFooter,
    pages: { ProductAfter: SadoAfter, ProductBuy: SadoBuy, buyBox: true, buyInPage: true, CatalogTile: SadoTile, CartTop: SadoCartTop, CartEmpty: SadoCartEmpty },
  },
  libos: { Bar: LibosBar, Footer: LibosFooter, pages: LIBOS_PAGES },
  chinni: { Bar: ChinniBar, Footer: ChinniFooter, pages: chinniPages },
  dovon: {
    Bar: DovonBar,
    Footer: DovonFooter,
    pages: {
      Crumbs: DovonCrumbs,
      Details: DovonDetails,
      ProductBuy: DovonBuy,
      PhotoZoom: DovonZoom,
      buyBox: true,
      buyInPage: true,
      galleryArrows: "loop",
      optionPhotos: true,
      ProductAfter: DovonProductAfter,
      Related: DovonRelated,
      CatalogBody: DovonCatalogBody,
      CatalogTile: DovonCatalogTile,
      CatalogFoot: DovonCatalogFoot,
      CartTop: DovonCartTop,
      CartSummaryTop: DovonCartNote,
      CartAfter: DovonCartAfter,
    },
  },
  shabnam: { Bar: ShabnamBar, Footer: ShabnamFooter, pages: shabnamPages },
  lavha: { Bar: LavhaBar, Footer: LavhaFooter, pages: lavhaPages },
};

export const chromeOf = (key: SohaKey): SohaChrome => SOHA_CHROME[key] ?? JAVON;

const NO_PAGES: SohaPages = {};
/** The slots of the theme on screen; empty for every theme that fills none. */
export const pagesOf = (look: { key: SohaKey } | null): SohaPages => (look && SOHA_CHROME[look.key]?.pages) || NO_PAGES;
