import type { ThemeSample } from "../theme-samples";
import { shoe, SHOE_CATEGORIES, SHOES } from "./goods";

export const lavha: ThemeSample = {
  cover: shoe("court"),
  categories: SHOE_CATEGORIES,
  products: SHOES,
  banners: [{ photo: shoe("steps"), title: "Yangi mavsum", text: "Har kungi yurish uchun yengil juftliklar", button: "Koʻrish" }],
  places: { "journal-1": shoe("steps"), "journal-2": shoe("court") },
};
