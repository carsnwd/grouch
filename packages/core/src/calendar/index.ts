import type { CatalogService } from "../catalog";

export interface Clock {
  /** Current calendar date in YYYY-MM-DD format. */
  today(): string;
}

export interface CalendarDate {
  readonly date: string;
  readonly label: string;
}

export class CalendarService {
  constructor(
    private readonly catalog: CatalogService,
    private readonly extras: readonly CalendarDate[],
    private readonly clock: Clock,
  ) {}

  /** Upcoming dates, including today, in chronological order. */
  upcoming(): readonly CalendarDate[] {
    const today = this.clock.today();
    return [
      ...this.catalog.events
        .filter((event) => event.status === "upcoming")
        .map((event) => ({
          date: event.date,
          label:
            (event.calendarLabel ?? this.catalog.eventLabel(event)) +
            (event.note ? ` (${event.note})` : ""),
        })),
      ...this.extras,
    ]
      .filter((entry) => entry.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  /** Signed count of calendar days to a YYYY-MM-DD date. */
  daysUntil(date: string): number {
    return (Date.parse(date) - Date.parse(this.clock.today())) / 86_400_000;
  }
}
