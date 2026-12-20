import type { Result, ResultsService } from "../results";
import { Store } from "../shared";

/** Stateful What-If scenario: optimistic result rows merged over the base
 *  results. A lock replaces an earlier pick for the same event+category
 *  (+contender for non-win rows). */
export class ScenarioService extends Store<readonly Result[]> {
  private cached?: { snapshot: readonly Result[]; results: readonly Result[] };

  constructor(
    private readonly results: ResultsService,
    initial: readonly Result[],
    private readonly save: () => void,
  ) {
    super(initial);
  }

  private readonly matches = (x: Result, row: Result): boolean =>
    x.event === row.event &&
    x.cat === row.cat &&
    x.type === row.type &&
    this.results.keyOf(x.film, x.person) ===
      this.results.keyOf(row.film, row.person);

  add = (row: Result): void => {
    const same = (x: Result) =>
      x.event === row.event &&
      x.cat === row.cat &&
      (row.type === "win"
        ? x.type === "win"
        : this.results.keyOf(x.film, x.person) ===
          this.results.keyOf(row.film, row.person));
    this.setState([...this.getSnapshot().filter((x) => !same(x)), row]);
  };

  remove = (index: number): void => {
    const snapshot = this.getSnapshot();
    if (Number.isInteger(index) && index >= 0 && index < snapshot.length)
      this.setState(snapshot.filter((_, i) => i !== index));
  };

  /** Whether the scenario contains a lock with the same event, category,
   *  type and contender. */
  has = (row: Result): boolean =>
    this.getSnapshot().some((x) => this.matches(x, row));

  /** Remove scenario rows with the same event, category, type and contender. */
  removeByMatch = (row: Result): void => {
    const snapshot = this.getSnapshot();
    const next = snapshot.filter((x) => !this.matches(x, row));
    if (next.length !== snapshot.length) this.setState(next);
  };

  clear = (): void => {
    if (this.getSnapshot().length) this.setState([]);
  };

  /** Base results plus the scenario, memoized per scenario snapshot. */
  effectiveResults = (): readonly Result[] => {
    const snapshot = this.getSnapshot();
    if (this.cached?.snapshot === snapshot) return this.cached.results;
    const results = snapshot.length
      ? [...this.results.all, ...snapshot]
      : this.results.all;
    this.cached = { snapshot, results };
    return results;
  };

  protected persist(): void {
    this.save();
  }
}
