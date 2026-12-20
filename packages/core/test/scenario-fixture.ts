import type { Result } from "../src";
import { resultSchema } from "../src/data/schema";

/** Extra results that exercise scenario locks: nomination locks, a winner
 *  lock, a winner lock on a fixed-field (Globes) category, and a fully
 *  locked category (5/5 slots in Oscars Animated). */
export const SCENARIO_RESULTS: readonly Result[] = [
  { event: "oscar.nominations", cat: "pic", type: "nom", film: "odyssey" },
  {
    event: "oscar.nominations",
    cat: "act",
    type: "nom",
    film: "odyssey",
    person: "Matt Damon",
  },
  {
    event: "oscar.winners",
    cat: "dir",
    type: "win",
    film: "bola",
    person: "Javier Calvo & Javier Ambrossi",
  },
  { event: "gg.winners", cat: "pic_d", type: "win", film: "odyssey" },
  { event: "oscar.nominations", cat: "anim", type: "nom", film: "wildwood" },
  { event: "oscar.nominations", cat: "anim", type: "nom", film: "coyote" },
  { event: "oscar.nominations", cat: "anim", type: "nom", film: "ironboy" },
  { event: "oscar.nominations", cat: "anim", type: "nom", film: "toystory5" },
  { event: "oscar.nominations", cat: "anim", type: "nom", film: "raygunn" },
].map((row) => resultSchema.parse(row));
