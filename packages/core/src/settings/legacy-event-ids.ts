import { legacyBodyId, toEventId } from "../data";
import type { EventId } from "../data";

const winners = (id: string): EventId => toEventId(legacyBodyId(id), "winners");
const nominations = (id: string): EventId =>
  toEventId(legacyBodyId(id), "nominations");

/** Pre-remodel pseudo-body ids → event ids, for localStorage migration and
 *  golden comparison. Single-announcement bodies map to their winners event;
 *  `_n`/`_w` suffixed ids map to the merged body's matching event. */
export const LEGACY_EVENT_IDS: Readonly<Record<string, EventId | undefined>> = {
  sundance: winners("sundance"),
  berlin: winners("berlin"),
  cannes: winners("cannes"),
  venice: winners("venice"),
  tiff: winners("tiff"),
  gotham: winners("gotham"),
  nyfcc: winners("nyfcc"),
  nbr: winners("nbr"),
  spirit: nominations("spirit"),
  afi: winners("afi"),
  cca: nominations("cca"),
  lafca: winners("lafca"),
  wafca: winners("wafca"),
  bifa: winners("bifa"),
  gg: nominations("gg"),
  cfca: winners("cfca"),
  oscars_sl: winners("oscars_sl"),
  london: nominations("london"),
  aafca: winners("aafca"),
  afcc: winners("afcc"),
  afca: winners("afca"),
  bsfc: winners("bsfc"),
  dfwfca: winners("dfwfca"),
  ffcc: winners("ffcc"),
  kcfcc: winners("kcfcc"),
  lvfcs: winners("lvfcs"),
  mmcg: winners("mmcg"),
  nyfco: winners("nyfco"),
  pcc: winners("pcc"),
  sdfcs: winners("sdfcs"),
  sfbafcc: winners("sfbafcc"),
  sfcs: winners("sfcs"),
  sefca: winners("sefca"),
  tfca: winners("tfca"),
  cca_w: winners("cca"),
  sag_n: nominations("sag"),
  dga_n: nominations("dga"),
  pga_n: nominations("pga"),
  gg_w: winners("gg"),
  wga_n: nominations("wga"),
  bafta_n: nominations("bafta"),
  oscar_n: nominations("oscar"),
  dga_w: winners("dga"),
  london_w: winners("london"),
  wga_w: winners("wga"),
  bafta_w: winners("bafta"),
  pga_w: winners("pga"),
  sag_w: winners("sag"),
  spirit_w: winners("spirit"),
  oscar_w: winners("oscar"),
};
