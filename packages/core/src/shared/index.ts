export interface KeyValueStore {
  get(key: string): string | null;
  set(key: string, value: string): void;
}

/** Minimal observable state container following the useSyncExternalStore
 *  contract: immutable snapshot identity plus subscribe/unsubscribe. */
export abstract class Store<S> {
  private readonly listeners = new Set<() => void>();

  constructor(private state: S) {}

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): S => this.state;

  protected setState(next: S): void {
    if (Object.is(this.state, next)) return;
    this.state = next;
    this.persist(next);
    for (const listener of this.listeners) listener();
  }

  protected abstract persist(next: S): void;
}
