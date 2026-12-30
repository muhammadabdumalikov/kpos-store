import { useTranslations } from "@/hooks/useTranslations";

// The catalogue's own words, beside it: the shared files of texts are edited by every theme at once.
const WORDS = {
  uz: {
    filter: "Filtr", show: "Filtrni koʼrsatish", hide: "Filtrni yashirish", close: "Yopish", results: "{n} ta mahsulotni koʼrish",
    stock: "Mavjudligi", in: "Sotuvda bor", out: "Tugagan", price: "Narxi", from: "Dan", to: "Gacha", brand: "Brend", tag: "Teglar", look: "Ehtiyoj boʼyicha tanlang",
    all: "Hammasi birga", picked: "{n} ta tanlandi", reset: "Tozalash", clear: "Hammasini tozalash", active: "Tanlangan filtrlar", remove: "{name}: olib tashlash",
    none: "Filtrga mos mahsulot yoʼq", noneText: "Bitta filtrni olib tashlang yoki hammasini tozalang.", failed: "Filtrlar yuklanmadi", choose: "Variantni tanlash",
    feature: "Siz uchun tanlandi", perks: "Afzalliklar", sample: "Namuna: xaridorga koʼrinmaydi",
  },
  ru: {
    filter: "Фильтр", show: "Показать фильтр", hide: "Скрыть фильтр", close: "Закрыть", results: "Показать товары: {n}",
    stock: "Наличие", in: "В наличии", out: "Нет в наличии", price: "Цена", from: "От", to: "До", brand: "Бренд", tag: "Теги", look: "Выберите по потребности",
    all: "Все сразу", picked: "Выбрано: {n}", reset: "Сбросить", clear: "Сбросить всё", active: "Выбранные фильтры", remove: "Убрать: {name}",
    none: "Нет товаров под этот фильтр", noneText: "Уберите один фильтр или сбросьте все.", failed: "Фильтры не загрузились", choose: "Выбрать вариант",
    feature: "Выбрано для вас", perks: "Преимущества", sample: "Образец: покупатели его не видят",
  },
  en: {
    filter: "Filter", show: "Show filter", hide: "Hide filter", close: "Close", results: "See {n} products",
    stock: "Availability", in: "In stock", out: "Out of stock", price: "Price", from: "From", to: "To", brand: "Brand", tag: "Tags", look: "Shop by need",
    all: "Match all", picked: "{n} selected", reset: "Reset", clear: "Clear all", active: "Selected filters", remove: "Remove {name}",
    none: "No products match", noneText: "Remove one filter or clear them all.", failed: "The filters did not load", choose: "Choose options",
    feature: "Chosen for you", perks: "Benefits", sample: "Sample: shoppers do not see it",
  },
};

export const useCatalogWords = () => WORDS[useTranslations().locale];
