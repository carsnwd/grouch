// @vitest-environment jsdom

import { createServices, type KeyValueStore } from "@grouch/core";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import seasonData from "virtual:season-data";
import { afterEach, expect, it } from "vitest";
import App from "../src/App";
import { ServicesProvider } from "../src/di/ServicesProvider";

afterEach(cleanup);

function startApp() {
  const values = new Map<string, string>();
  const store: KeyValueStore = {
    get: (key) => values.get(key) ?? null,
    set: (key, value) => {
      values.set(key, value);
    },
  };
  return () =>
    render(
      <ServicesProvider
        services={createServices({
          data: seasonData,
          clock: { today: () => "2026-12-19" },
          store,
        })}
      >
        <App />
      </ServicesProvider>,
    );
}

function openTab(name: string) {
  const tab = screen.getByRole("tab", { name });
  fireEvent.click(tab);
  expect(tab.getAttribute("aria-selected")).toBe("true");
}

it("renders all seven tabs with real season data", () => {
  startApp()();
  expect(screen.getAllByRole("tab")).toHaveLength(7);
  for (const [name, view] of [
    ["Dashboard", () => screen.getByText("Oscar frontrunners")],
    [
      "Predictions",
      () => screen.getByRole("columnheader", { name: "Contender" }),
    ],
    ["What-If", () => screen.getByText("No simulated results")],
    [
      "Award Bodies",
      () => screen.getByRole("button", { name: "Reset weights" }),
    ],
    ["Films", () => screen.getByRole("columnheader", { name: "Film" })],
    ["Festivals", () => screen.getByRole("heading", { name: "Sundance" })],
    [
      "Method",
      () => screen.getByRole("heading", { name: "How the odds are built" }),
    ],
  ] as const) {
    openTab(name);
    expect(view()).toBeTruthy();
  }
  expect(screen.getByText(/independent fan project/)).toBeTruthy();
});

it("shares What-If picks with Predictions and restores them on reload", () => {
  const renderApp = startApp();
  const app = renderApp();
  openTab("What-If");
  fireEvent.change(screen.getByRole("combobox", { name: /^Event/ }), {
    target: { value: "oscar.winners" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Add win" }));
  expect(screen.getByText("1 simulated")).toBeTruthy();
  openTab("Predictions");
  expect(screen.getByText("locked win")).toBeTruthy();
  app.unmount();
  renderApp();
  openTab("Predictions");
  expect(screen.getByText("locked win")).toBeTruthy();
  openTab("What-If");
  fireEvent.click(
    screen.getByRole("button", { name: "Remove simulated result" }),
  );
  expect(screen.getByText("No simulated results")).toBeTruthy();
  openTab("Predictions");
  expect(screen.queryByText("locked win")).toBeNull();
  const [firstLock] = screen.getAllByTitle("Lock as winner");
  if (!firstLock) throw new Error("No contenders to lock");
  fireEvent.click(firstLock);
  expect(screen.getByText("locked win")).toBeTruthy();
  openTab("What-If");
  expect(screen.getByText("Your scenario (1)")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Clear" }));
  expect(screen.getByText("No simulated results")).toBeTruthy();
});

it("opens mobile navigation and selects a tab", () => {
  startApp()();
  const toggle = screen.getByRole("button", { name: "Open navigation" });
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  expect(
    screen.queryByRole("navigation", { name: "Main navigation" }),
  ).toBeNull();
  fireEvent.click(toggle);
  expect(toggle.getAttribute("aria-expanded")).toBe("true");
  const menu = within(
    screen.getByRole("navigation", { name: "Main navigation" }),
  );
  expect(menu.getAllByRole("button")).toHaveLength(7);
  expect(
    menu.getByRole("button", { name: "Dashboard", current: "page" }),
  ).toBeTruthy();
  fireEvent.click(menu.getByRole("button", { name: "Method" }));
  expect(
    screen.getByRole("heading", { name: "How the odds are built" }),
  ).toBeTruthy();
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(toggle);
  fireEvent.click(toggle);
  expect(
    menu.getByRole("button", { name: "Method", current: "page" }),
  ).toBeTruthy();
});

it("dismisses mobile navigation with Escape or an outside click", () => {
  startApp()();
  const toggle = screen.getByRole("button", { name: "Open navigation" });
  for (const dismiss of [
    (item: HTMLElement) => fireEvent.keyDown(item, { key: "Escape" }),
    () => fireEvent.click(document.body),
  ]) {
    fireEvent.click(toggle);
    const item = screen.getByRole("button", { name: "Dashboard" });
    item.focus();
    dismiss(item);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(toggle);
  }
});
