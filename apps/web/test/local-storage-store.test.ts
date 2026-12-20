import { afterEach, describe, expect, it, vi } from "vitest";
import { localStorageStore } from "../src/di/local-storage-store";

const LOCAL_STORAGE = "localStorage";

describe("localStorageStore", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("round-trips values through localStorage", () => {
    const backing = new Map<string, string>();
    vi.stubGlobal(LOCAL_STORAGE, {
      getItem: (key: string) => backing.get(key) ?? null,
      setItem: (key: string, value: string) => {
        backing.set(key, value);
      },
    });
    expect(localStorageStore.get("missing")).toBeNull();
    localStorageStore.set("k", "v");
    expect(localStorageStore.get("k")).toBe("v");
    expect(backing.get("k")).toBe("v");
  });

  it("contains read failures and reports a miss", () => {
    vi.stubGlobal(LOCAL_STORAGE, {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {},
    });
    expect(localStorageStore.get("k")).toBeNull();
  });

  it("contains write failures", () => {
    vi.stubGlobal(LOCAL_STORAGE, {
      getItem: () => null,
      setItem: () => {
        throw new Error("full");
      },
    });
    expect(() => localStorageStore.set("k", "v")).not.toThrow();
  });

  it("contains a throwing localStorage property getter", () => {
    const descriptor = Object.getOwnPropertyDescriptor(
      globalThis,
      LOCAL_STORAGE,
    );
    Object.defineProperty(globalThis, LOCAL_STORAGE, {
      configurable: true,
      get() {
        throw new Error("SecurityError");
      },
    });
    try {
      expect(localStorageStore.get("k")).toBeNull();
      expect(() => localStorageStore.set("k", "v")).not.toThrow();
    } finally {
      if (descriptor)
        Object.defineProperty(globalThis, LOCAL_STORAGE, descriptor);
      else delete (globalThis as Record<string, unknown>)[LOCAL_STORAGE];
    }
  });
});
