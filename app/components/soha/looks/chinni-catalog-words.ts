import { useTranslations } from "@/hooks/useTranslations";

// The catalogue's own words, beside it: the shared files of texts are edited by every theme at once.
const WORDS = {
  uz: {
    category: "Kategoriya", filters: "Filtrlar", loading: "Yuklanmoqda…", more: "Batafsil", showMore: "Yana koʼrsatish",
    compare: "Taqqoslash", compareTitle: "Mahsulotlarni taqqoslash", upTo: "{n} tagacha mahsulot tanlang", add: "Taqqoslashga qoʼshish: {name}", remove: "Taqqoslashdan olib tashlash: {name}",
    clear: "Hammasini tozalash", fold: "Yigʼish", unfold: "Ochish", about: "Tavsif", stock: "Mavjudligi", order: "Buyurtmaga", choose: "Variantni tanlash", gone: "Maʼlumot yuklanmadi", unknown: "koʼrsatilmagan",
  },
  ru: {
    category: "Категория", filters: "Фильтры", loading: "Загрузка…", more: "Подробнее", showMore: "Показать ещё",
    compare: "Сравнение", compareTitle: "Сравнение товаров", upTo: "Выберите до {n} товаров", add: "Добавить к сравнению: {name}", remove: "Убрать из сравнения: {name}",
    clear: "Очистить всё", fold: "Свернуть", unfold: "Развернуть", about: "Описание", stock: "Наличие", order: "Под заказ", choose: "Выбрать вариант", gone: "Данные не загрузились", unknown: "не указано",
  },
  en: {
    category: "Category", filters: "Filters", loading: "Loading…", more: "View details", showMore: "Show more",
    compare: "Compare", compareTitle: "Compare products", upTo: "Select up to {n} items", add: "Add to compare: {name}", remove: "Remove from compare: {name}",
    clear: "Clear all", fold: "Collapse", unfold: "Expand", about: "Description", stock: "Availability", order: "Made to order", choose: "Choose options", gone: "Could not load", unknown: "not given",
  },
};

export const useChinniWords = () => WORDS[useTranslations().locale];
