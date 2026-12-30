"use client";

import { useSearchParams } from "next/navigation";
import { MOST_FILTERED } from "@/hooks/useCatalogItems";
import { useTranslations } from "@/hooks/useTranslations";
import { isFiltered, readFilters } from "@/lib/catalog-filters";

// A list longer than MOST_FILTERED is not filtered in the browser. These say
// so, for every theme with filters; on a shorter list neither is there.

const WORDS = {
  uz: { inside: "Filtrlar {n} tagacha mahsulotli boʼlim ichida ochiladi.", ignored: "Havoladagi filtrlar qoʼllanmadi: bu roʼyxatda {n} tadan koʼp mahsulot bor." },
  ru: { inside: "Фильтры открываются в разделе, где не больше {n} товаров.", ignored: "Фильтры из ссылки не применены: в этом списке больше {n} товаров." },
  en: { inside: "Filters open inside a department with up to {n} products.", ignored: "The filters in the link were not applied: this list has more than {n} products." },
};

const useWords = () => {
  const w = WORDS[useTranslations().locale];
  const n = String(MOST_FILTERED);
  return { inside: w.inside.replace("{n}", n), ignored: w.ignored.replace("{n}", n) };
};

/** Beside the departments, where the filters would stand. */
export function LongListNote({ total, className = "" }: { total: number; className?: string }) {
  const w = useWords();
  return total > MOST_FILTERED ? <p className={`py-3 text-[14px] leading-5 opacity-80 ${className}`}>{w.inside}</p> : null;
}

/** Over the list, when the address asks for filters the list cannot have. `departments`: the shop has some to go to. */
export function IgnoredFiltersNote({ total, departments }: { total: number; departments: boolean }) {
  const w = useWords();
  const params = useSearchParams();
  if (total <= MOST_FILTERED || !isFiltered(readFilters(new URLSearchParams(params)))) return null;
  return (
    <p role="status" className="my-4 rounded-lg border border-current/30 px-4 py-3 text-[14px] leading-5">
      {w.ignored}
      {departments && ` ${w.inside}`}
    </p>
  );
}
