// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import App from "./App";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  window.HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve());
  window.HTMLMediaElement.prototype.pause = vi.fn();
});
afterEach(cleanup);

describe("main menu", () => {
  it("shows the logo, the shortcuts and the 10 rooms in the approved order", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "Throne of Words" })).toBeTruthy();
    const names = ["Offline", "Online 2 Players", "Cup", "Themed", "Random", "Penalty", "Duel", "Private Room", "Daily Game", "World Cup"];
    const rooms = Array.from(document.querySelectorAll(".hot-room")).map((b) => b.getAttribute("aria-label") ?? "");
    expect(rooms.length).toBe(10);
    names.forEach((n, i) => expect(rooms[i], n).toContain(n));
    for (const n of ["Language", "Settings", "Statistics", "Achievements", "Join the Adventure", "How to Play"]) {
      expect(screen.getAllByRole("button", { name: new RegExp(n) }).length, n).toBeGreaterThan(0);
    }
  });
  it("shows placeholder currency values of 0 (no invented economy)", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Cup" }));
    expect(screen.getByTitle("Coins").textContent).toBe("0");
    expect(screen.getByTitle("Gems").textContent).toBe("0");
    expect(screen.getByTitle("Trophies").textContent).toBe("0");
  });
  it("unspecified sections open an honest placeholder, not a fake game", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /Online 2 Players/ }));
    expect(window.location.hash).toBe("#/online");
    expect(screen.getByText("This section is not built yet.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByTestId("mobile-menu")).toBeTruthy();
  });
  it("bottom navigation reaches Shop, Friends, Settings and Home", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Cup" }));
    const nav = screen.getByRole("navigation");
    const click = (label: string) => fireEvent.click(Array.from(nav.querySelectorAll("button")).find((b) => b.textContent === label)!);
    click("Shop");
    expect(screen.getByRole("region", { name: "Shop" })).toBeTruthy();
    click("Friends");
    expect(screen.getByRole("region", { name: "Friends" })).toBeTruthy();
    click("Settings");
    expect(screen.getByRole("region", { name: "Settings" })).toBeTruthy();
    click("Home");
    expect(screen.getByTestId("mobile-menu")).toBeTruthy();
  });
});

describe("settings screen", () => {
  const openSettings = () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
  };

  it("the Language shortcut opens its own language picker, not Settings", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Language" }));
    expect(window.location.hash).toBe("#/language");
    expect(screen.getByRole("region", { name: "Language" })).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Settings" })).toBeNull();
    expect(document.querySelector('button[data-lang="fa"]')).toBeTruthy();
    expect(screen.queryByRole("switch")).toBeNull();
  });
  it("lists four languages; Turkish and Arabic are disabled and marked Pending", () => {
    openSettings();
    const btn = (code: string) => document.querySelector(`button[data-lang="${code}"]`) as HTMLButtonElement;
    expect(btn("en").disabled).toBe(false);
    expect(btn("fa").disabled).toBe(false);
    expect(btn("tr").disabled).toBe(true);
    expect(btn("ar").disabled).toBe(true);
    expect(btn("tr").textContent).toContain("Pending");
    expect(btn("ar").textContent).toContain("Pending");
    expect(screen.getAllByText("No vocabulary yet. Not implemented.").length).toBe(2);
  });
  it("shows real vocabulary counts for available languages", async () => {
    openSettings();
    await waitFor(() => expect(screen.getByText("9,904 words")).toBeTruthy());
    await waitFor(() => expect(screen.getByText("1,021 words")).toBeTruthy());
  });
  it("switching to Persian sets RTL, translates the UI and persists", async () => {
    openSettings();
    fireEvent.click(document.querySelector('button[data-lang="fa"]')!);
    expect(document.documentElement.dir).toBe("rtl");
    expect(document.documentElement.lang).toBe("fa");
    expect(screen.getByRole("region", { name: "تنظیمات" })).toBeTruthy();
    expect(JSON.parse(localStorage.getItem("throne_settings_v1")!).language).toBe("fa");
    fireEvent.click(document.querySelector('button[data-lang="en"]')!);
    expect(document.documentElement.dir).toBe("ltr");
  });
  it("clicking a disabled pending language does not change the language", () => {
    openSettings();
    fireEvent.click(document.querySelector('button[data-lang="tr"]')!);
    expect(document.documentElement.lang).toBe("en");
  });
  it("music toggle changes state and is saved", () => {
    openSettings();
    const sw = screen.getByRole("switch", { name: "Music" });
    expect(sw.getAttribute("aria-checked")).toBe("true");
    fireEvent.click(sw);
    expect(sw.getAttribute("aria-checked")).toBe("false");
    expect(JSON.parse(localStorage.getItem("throne_settings_v1")!).music).toBe(false);
    expect(window.HTMLMediaElement.prototype.pause).toHaveBeenCalled();
  });
});
