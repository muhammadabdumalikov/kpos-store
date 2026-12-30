import type { SohaKey } from "@/lib/soha-looks";
import type { SohaParts } from "../parts";
import { atelye } from "./atelye";
import { bozor } from "./bozor";
import { butik } from "./butik";
import { chinni } from "./chinni";
import { daftar } from "./daftar";
import { dovon } from "./dovon";
import { garaj } from "./garaj";
import { guldasta } from "./guldasta";
import { javon } from "./javon";
import { juft } from "./juft";
import { kitob } from "./kitob";
import { lavha } from "./lavha";
import { libos } from "./libos";
import { marafon } from "./marafon";
import { mayin } from "./mayin";
import { nafis } from "./nafis";
import { oynoqi } from "./oynoqi";
import { qator } from "./qator";
import { rasta } from "./rasta";
import { rozgor } from "./rozgor";
import { sado } from "./sado";
import { shabnam } from "./shabnam";
import { sopol } from "./sopol";
import { texno } from "./texno";
import { tuhfa } from "./tuhfa";
import { usta } from "./usta";
import { uy } from "./uy";
import { xonadon } from "./xonadon";

/** Each trade theme's parts; one file per theme, none knows of another. */
export const SOHA_PARTS: Record<SohaKey, SohaParts> = {
  bozor,
  usta,
  guldasta,
  mayin,
  shabnam,
  oynoqi,
  texno,
  sado,
  rozgor,
  kitob,
  marafon,
  dovon,
  tuhfa,
  uy,
  chinni,
  garaj,
  daftar,
  butik,
  atelye,
  nafis,
  javon,
  sopol,
  xonadon,
  rasta,
  qator,
  juft,
  lavha,
  libos,
};
