import type { CalendarDate } from "../calendar";
import type { CatalogData } from "../catalog";
import type { Result } from "../results";

export interface SeasonData extends CatalogData {
  readonly calendarExtras: readonly CalendarDate[];
  readonly shortlistResults: readonly Result[];
  readonly results: readonly Result[];
}
