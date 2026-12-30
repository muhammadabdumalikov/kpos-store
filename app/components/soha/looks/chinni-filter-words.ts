import { useTranslations } from "@/hooks/useTranslations";

// The words of Chinni's filters, beside them, like its catalogue's own (chinni-catalog-words).
const WORDS = {
  uz: {
    stock: "Mavjudligi", in: "Sotuvda bor", out: "Tugagan", price: "Narxi", from: "Dan", to: "Gacha", brand: "Brend", tag: "Teglar", clear: "Hammasini tozalash",
    active: "Tanlangan filtrlar", remove: "{name}: olib tashlash", none: "Filtrga mos mahsulot yoʼq", noneText: "Bitta filtrni olib tashlang yoki hammasini tozalang.",
    failed: "Filtrlar yuklanmadi", sample: "Namuna: xaridorga koʼrinmaydi",
  },
  ru: {
    stock: "Наличие", in: "В наличии", out: "Нет в наличии", price: "Цена", from: "От", to: "До", brand: "Бренд", tag: "Теги", clear: "Сбросить всё",
    active: "Выбранные фильтры", remove: "Убрать: {name}", none: "Нет товаров под этот фильтр", noneText: "Уберите один фильтр или сбросьте все.",
    failed: "Фильтры не загрузились", sample: "Образец: покупатели его не видят",
  },
  en: {
    stock: "Availability", in: "In stock", out: "Out of stock", price: "Price", from: "From", to: "To", brand: "Brand", tag: "Tags", clear: "Clear all",
    active: "Selected filters", remove: "Remove {name}", none: "No products match", noneText: "Remove one filter or clear them all.", failed: "The filters did not load",
    sample: "Sample: shoppers do not see it",
  },
};

export const useFilterWords = () => WORDS[useTranslations().locale];
