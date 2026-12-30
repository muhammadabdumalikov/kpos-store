// Sample figures for Libos's numbers section (looks/libos-numbers.tsx), after
// the sample theme's. They are nobody's facts: shown in the owner's preview
// only, under a note, until the shop fills in the section "numbers".

export type LibosNumbers = {
  title?: string;
  text?: string;
  items?: { value: number; suffix?: string; label: string }[];
};

export const libosNumbers: LibosNumbers = {
  title: "Barqarorlik raqamlarda",
  text: "Har bir vaʼdamizni oʻlchasa boʻladi: tanlangan matodan tortib kiyim necha yil xizmat qilishigacha, egningizdagi libos ortida nima turganini raqamlar aytadi.",
  items: [
    { value: 100, suffix: "%", label: "Organik paxta va zigʻir" },
    { value: 12_000, suffix: "+", label: "Uzoq kiyishga tikilgan kiyim" },
    { value: 95, suffix: "%", label: "Tez modaga nisbatan kam chiqindi" },
    { value: 60, suffix: "+", label: "Oy, kiyimning oʻrtacha umri" },
  ],
};
