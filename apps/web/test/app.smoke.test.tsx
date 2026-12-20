// @vitest-environment jsdom

import {
  type CategoryId,
  createServices,
  type EventId,
  type FilmId,
  type KeyValueStore,
} from "@grouch/core";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import seasonData from "virtual:season-data";
import { act } from "react";
import { afterEach, expect, it, vi } from "vitest";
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
  return () => {
    const services = createServices({
      data: seasonData,
      clock: { today: () => "2026-12-19" },
      store,
    });
    return {
      ...render(
        <ServicesProvider services={services}>
          <App />
        </ServicesProvider>,
      ),
      services,
    };
  };
}

function openTab(name: string) {
  const tab = screen.getByRole("tab", { name });
  fireEvent.click(tab);
  expect(tab.getAttribute("aria-selected")).toBe("true");
}

function firstContender() {
  const [, row] = screen.getAllByRole("row");
  if (!row) throw new Error("No contenders to lock");
  const name = within(row).getAllByRole("cell")[0].textContent ?? "";
  return () =>
    within(
      screen.getByRole("row", {
        name: new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
      }),
    );
}

function searchContender(input: HTMLElement, query: string): HTMLElement[] {
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: query } });
  const listbox = screen.getByRole("listbox");
  return within(listbox).getAllByRole("option");
}

function chooseOption(option: HTMLElement, text: string) {
  fireEvent.click(within(option).getByText(text, { exact: false }));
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

it("opens an Oscar category from the Dashboard frontrunner row or label", () => {
  startApp()();
  const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  const target = () =>
    screen.getByRole<HTMLSelectElement>("combobox", { name: "Award target" });
  const category = () =>
    screen.getByRole<HTMLSelectElement>("combobox", { name: "Award category" });
  try {
    openTab("Predictions");
    fireEvent.change(target(), { target: { value: "pga" } });
    openTab("Dashboard");
    const row = screen.getByRole("row", { name: /Supporting Actress/ });
    fireEvent.click(within(row).getAllByRole("cell")[1]);
    expect(target().value).toBe("oscars");
    expect(category().value).toBe("sactr");
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
    openTab("Dashboard");
    const director = screen.getByRole("button", { name: "Director" });
    director.focus();
    expect(document.activeElement).toBe(director);
    fireEvent.click(director);
    expect(target().value).toBe("oscars");
    expect(category().value).toBe("dir");
  } finally {
    scrollTo.mockRestore();
  }
});

it("keeps the Predictions selection across tabs and only falls back for an unavailable category", () => {
  startApp()();
  const target = () =>
    screen.getByRole<HTMLSelectElement>("combobox", { name: "Award target" });
  const category = () =>
    screen.getByRole<HTMLSelectElement>("combobox", { name: "Award category" });
  openTab("Predictions");
  fireEvent.change(category(), { target: { value: "sactr" } });
  fireEvent.change(target(), { target: { value: "bafta" } });
  expect(category().value).toBe("sactr");
  openTab("Dashboard");
  fireEvent.click(screen.getByRole("button", { name: "All predictions" }));
  expect(target().value).toBe("bafta");
  expect(category().value).toBe("sactr");
  openTab("Films");
  openTab("Predictions");
  expect(target().value).toBe("bafta");
  expect(category().value).toBe("sactr");
  fireEvent.change(target(), { target: { value: "pga" } });
  expect(category().value).toBe("pic");
  fireEvent.change(target(), { target: { value: "oscars" } });
  expect(category().value).toBe("pic");
});

it("toggles nominee and winner locks from the Predictions table", () => {
  startApp()();
  openTab("Predictions");

  const row = firstContender();
  const cells = () => row().getAllByRole("cell");
  const baseline = cells().map((c) => c.textContent);
  const nomCell = () => cells()[1];
  const winCell = () => cells()[2];
  const nomButton = () =>
    row().getByRole("button", { name: "Lock as nominee" });
  const winButton = () => row().getByRole("button", { name: "Lock as winner" });

  fireEvent.click(nomButton());
  expect(nomButton().getAttribute("aria-pressed")).toBe("true");
  expect(nomCell().textContent).toBe("100%");

  fireEvent.click(nomButton());
  expect(nomButton().getAttribute("aria-pressed")).toBe("false");
  expect(cells().map((c) => c.textContent)).toEqual(baseline);

  fireEvent.click(winButton());
  expect(winButton().getAttribute("aria-pressed")).toBe("true");
  expect(nomButton().getAttribute("aria-pressed")).toBe("true");
  expect((nomButton() as HTMLButtonElement).disabled).toBe(true);
  expect(nomButton().getAttribute("aria-description")).toBe(
    "Nominated via win lock",
  );
  expect(nomButton().parentElement?.getAttribute("title")).toBe(
    "Nominated via win lock",
  );
  expect(nomCell().textContent).toBe("100%");
  expect(winCell().textContent).toBe("100%");

  fireEvent.click(winButton());
  expect(winButton().getAttribute("aria-pressed")).toBe("false");
  expect(nomButton().getAttribute("aria-pressed")).toBe("false");
  expect((nomButton() as HTMLButtonElement).disabled).toBe(false);
  expect(cells().map((c) => c.textContent)).toEqual(baseline);

  fireEvent.click(nomButton());
  fireEvent.click(winButton());
  fireEvent.click(winButton());
  expect(nomButton().getAttribute("aria-pressed")).toBe("true");
  expect((nomButton() as HTMLButtonElement).disabled).toBe(false);
  expect(nomCell().textContent).toBe("100%");

  openTab("What-If");
  expect(screen.getByText("Your scenario (1)")).toBeTruthy();
  fireEvent.click(
    screen.getByRole("button", { name: "Remove simulated result" }),
  );
  expect(screen.getByText("No simulated results")).toBeTruthy();
  openTab("Predictions");
  expect(nomButton().getAttribute("aria-pressed")).toBe("false");
});

it("locks a contender outside the default top 12 from the Predictions picker", () => {
  const { services } = startApp()();
  openTab("Predictions");

  // Digger starts outside the displayed top 12.
  expect(screen.queryByRole("row", { name: /Digger/ })).toBeNull();

  const picker = screen.getByRole("combobox", {
    name: /Find a contender to lock/,
  });
  const options = searchContender(picker, "Digger");
  expect(options).toHaveLength(1);
  chooseOption(options[0], "Digger");

  // Selecting a contender focuses its lock actions.
  const group = within(
    screen.getByRole("group", { name: "Selected contender locks" }),
  );
  const lockNominee = group.getByRole("button", { name: "Lock nominee" });
  expect(document.activeElement).toBe(lockNominee);
  fireEvent.click(lockNominee);

  // The locked contender joins the table at 100% nomination.
  const row = () => within(screen.getByRole("row", { name: /Digger/ }));
  const cells = row().getAllByRole("cell");
  expect(cells[1].textContent).toBe("100%");
  expect(
    row()
      .getByRole("button", { name: "Lock as nominee" })
      .getAttribute("aria-pressed"),
  ).toBe("true");

  // Nomination expectation still respects the slot count (10 slots, 0.99 cap).
  const oscars = services.prediction.getTarget("oscars");
  const pic = oscars.cats[0];
  const settings = services.settings.getSnapshot();
  const preds = services.prediction.predict(
    "oscars",
    pic,
    services.scenario.effectiveResults(),
    settings,
  );
  const capped = preds.filter((p) => p.nomP === 0.99).length;
  const expected = Math.min(pic.slots, preds.length);
  const sum = preds.reduce((a, p) => a + p.nomP, 0);
  expect(sum).toBeLessThanOrEqual(expected + 1e-3);
  expect(sum).toBeGreaterThanOrEqual(expected - capped * 0.01 - 1e-3);

  // The pool entry reports its lock state.
  const optionsAfter = searchContender(picker, "Digger");
  expect(optionsAfter).toHaveLength(1);
  expect(optionsAfter[0].textContent).toContain("Locked nominee");
  fireEvent.keyDown(picker, { key: "Escape" });

  // The pick is listed under What-If.
  openTab("What-If");
  const scenarioSection = screen.getByRole("group", {
    name: "Your scenario (1)",
  });
  expect(within(scenarioSection).getByText("Digger")).toBeTruthy();

  // Unlocking from the row removes the pick and the extra table row.
  openTab("Predictions");
  fireEvent.click(row().getByRole("button", { name: "Lock as nominee" }));
  expect(screen.queryByRole("row", { name: /Digger/ })).toBeNull();
  openTab("What-If");
  expect(screen.getByText("No simulated results")).toBeTruthy();
});

it("shares What-If picks with Predictions and restores them on reload", () => {
  const renderApp = startApp();
  let app = renderApp();
  openTab("What-If");
  fireEvent.change(screen.getByRole("combobox", { name: /^Event/ }), {
    target: { value: "oscar.winners" },
  });
  // Pick a contender explicitly; the picker does not preselect.
  const winner = screen.getByRole("combobox", { name: /^Winner$/ });
  const options = searchContender(winner, "Digger");
  chooseOption(options[0], "Digger");
  fireEvent.click(screen.getByRole("button", { name: "Add win" }));
  expect(screen.getByText("1 simulated")).toBeTruthy();
  openTab("Predictions");
  const lockedWinner = () => {
    const locked = screen
      .getAllByRole("button", { name: "Lock as winner" })
      .filter((b) => b.getAttribute("aria-pressed") === "true");
    if (locked.length !== 1) throw new Error("Expected one locked winner");
    return locked[0];
  };
  lockedWinner();
  app.unmount();
  app = renderApp();
  openTab("Predictions");
  fireEvent.click(lockedWinner());
  openTab("What-If");
  expect(screen.getByText("No simulated results")).toBeTruthy();
  app.unmount();
  renderApp();
  openTab("Predictions");
  expect(
    screen
      .getAllByRole("button", { name: "Lock as winner" })
      .some((b) => b.getAttribute("aria-pressed") === "true"),
  ).toBe(false);
  openTab("What-If");
  expect(screen.getByText("No simulated results")).toBeTruthy();
});

it("offers winner locks only for announced fields from the Predictions picker", () => {
  startApp()();
  openTab("Predictions");
  fireEvent.change(screen.getByRole("combobox", { name: "Award target" }), {
    target: { value: "cca" },
  });

  const picker = screen.getByRole("combobox", {
    name: /Find a contender to lock/,
  });
  const options = searchContender(picker, "You Can See Everything");
  expect(options).toHaveLength(1);
  chooseOption(options[0], "You Can See Everything");

  const group = within(
    screen.getByRole("group", { name: "Selected contender locks" }),
  );
  expect(group.queryByRole("button", { name: "Lock nominee" })).toBeNull();
  fireEvent.click(group.getByRole("button", { name: "Lock winner" }));

  const row = () =>
    within(screen.getByRole("row", { name: /You Can See Everything/ }));
  expect(row().getAllByRole("cell")[1].textContent).toBe("100%");
  expect(
    row()
      .getByRole("button", { name: "Lock as winner" })
      .getAttribute("aria-pressed"),
  ).toBe("true");
});

it("lists announced nominees first for unmodeled events in What-If", () => {
  startApp()();
  openTab("What-If");
  fireEvent.change(screen.getByRole("combobox", { name: /^Event/ }), {
    target: { value: "london.winners" },
  });
  fireEvent.change(screen.getByRole("combobox", { name: /^Category/ }), {
    target: { value: "pic" },
  });
  const winner = screen.getByRole("combobox", { name: /^Winner$/ });
  fireEvent.focus(winner);
  const listbox = screen.getByRole("listbox");
  const options = within(listbox).getAllByRole("option");
  const announced = options.findIndex((o) =>
    o.textContent?.includes("You Can See Everything"),
  );
  const digger = options.findIndex((o) => o.textContent?.includes("Digger"));
  expect(announced).toBeGreaterThanOrEqual(0);
  expect(digger).toBeGreaterThanOrEqual(0);
  expect(announced).toBeLessThan(digger);
  chooseOption(options[announced], "You Can See Everything");
  fireEvent.click(screen.getByRole("button", { name: "Add win" }));
  expect(screen.getByText("1 simulated")).toBeTruthy();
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

const confidenceBadge = () =>
  screen.findByRole("button", {
    name: /(Low|Medium|High) · (\d+% of evidence in|No weighted precursors)/,
  });

it("shows confidence details once the stability batch resolves", async () => {
  startApp()();
  openTab("Predictions");
  // Confidence resolves asynchronously (worker or chunked fallback).
  await confidenceBadge();
  // Win ranges render under the point odds as interpolated percentiles.
  await screen.findAllByText(/\(\d+–\d+\)/);

  openTab("Dashboard");
  expect(
    screen.getByRole("progressbar", { name: "Oscar season evidence" }),
  ).toBeTruthy();
});

it("changes Predictions point odds when tempering is switched off", async () => {
  startApp()();
  openTab("Predictions");
  await confidenceBadge();
  const winOdds = () => {
    const [, row] = screen.getAllByRole("row");
    if (!row) throw new Error("No contenders");
    return within(row).getAllByRole("cell")[2]?.querySelector(".minibar-label")
      ?.textContent;
  };
  const before = winOdds();
  expect(before).toBeDefined();
  expect(before).toMatch(/%$/);

  openTab("Method");
  fireEvent.click(
    screen.getByRole("checkbox", {
      name: "Temper odds when evidence is thin",
    }),
  );
  openTab("Predictions");
  await confidenceBadge();
  expect(winOdds()).not.toBe(before);
});

it("marks real plus simulated coverage under a What-If scenario", async () => {
  const { services } = startApp()();
  openTab("What-If");
  // A simulated CCA picture win lifts only the simulated evidence share.
  act(() => {
    services.scenario.add({
      event: "cca.winners" as EventId,
      cat: "pic" as CategoryId,
      type: "win",
      film: "odyssey" as FilmId,
    });
  });
  await screen.findAllByText(/Real \+ simulated \d+%/);
});
