import type { ThemeSample } from "../theme-samples";
import { chinni } from "./chinni";
import { dovon } from "./dovon";
import { lavha } from "./lavha";
import { libos } from "./libos";
import { sado } from "./sado";
import { shabnam } from "./shabnam";

/** One file per theme; a theme that is not here has lib/theme-preview's plain sample cards. */
export const SAMPLES: Record<string, ThemeSample | undefined> = { chinni, dovon, lavha, libos, sado, shabnam };
