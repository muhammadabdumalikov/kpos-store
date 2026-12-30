import type { ThemeSample } from "../theme-samples";
import { chinni } from "./chinni";
import { lavha } from "./lavha";
import { libos } from "./libos";

/** One file per theme; a theme that is not here has lib/theme-preview's plain sample cards. */
export const SAMPLES: Record<string, ThemeSample | undefined> = { chinni, lavha, libos };
