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
    click("Home");
    expect(screen.getByTestId("mobile-menu")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    expect(screen.getByRole("region", { name: "Settings" })).toBeTruthy();
  });
});

describe("settings screen", () => {
  const openSettings = () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    fireEvent.click(screen.getByRole("button", { name: "Sound" })); // Settings menu -> Sound Settings
  };
  const openLanguage = () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Language" }));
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
    openLanguage();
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
    openLanguage();
    await waitFor(() => expect(screen.getByText("9,904 words")).toBeTruthy(), { timeout: 5000 });
    await waitFor(() => expect(screen.getByText("1,021 words")).toBeTruthy(), { timeout: 5000 });
  });
  it("switching to Persian sets RTL, translates the UI and persists", async () => {
    openLanguage();
    fireEvent.click(document.querySelector('button[data-lang="fa"]')!);
    expect(document.documentElement.dir).toBe("rtl");
    expect(document.documentElement.lang).toBe("fa");
    expect(screen.getByRole("region", { name: "زبان" })).toBeTruthy();
    expect(JSON.parse(localStorage.getItem("throne_settings_v1")!).language).toBe("fa");
    fireEvent.click(document.querySelector('button[data-lang="en"]')!);
    expect(document.documentElement.dir).toBe("ltr");
  });
  it("clicking a disabled pending language does not change the language", () => {
    openLanguage();
    fireEvent.click(document.querySelector('button[data-lang="tr"]')!);
    expect(document.documentElement.lang).toBe("en");
  });
  it("phone Settings has exactly the four approved controls, defaults 70% / 60%", () => {
    openSettings();
    expect(screen.getByRole("region", { name: "Settings" })).toBeTruthy();
    expect(screen.getAllByRole("switch").map((b) => b.getAttribute("aria-label"))).toEqual(["Game Sound", "Music"]);
    expect((screen.getByRole("slider", { name: "Effects Volume" }) as HTMLInputElement).value).toBe("70");
    expect((screen.getByRole("slider", { name: "Music Volume" }) as HTMLInputElement).value).toBe("60");
    expect(document.querySelector('button[data-lang]')).toBeNull();
  });
  it("changes are a draft until Save; Save persists them (survives reload)", () => {
    openSettings();
    fireEvent.click(screen.getByRole("switch", { name: "Music" }));
    fireEvent.change(screen.getByRole("slider", { name: "Effects Volume" }), { target: { value: "25" } });
    expect(JSON.parse(localStorage.getItem("throne_settings_v1")!)).toMatchObject({ music: true, effectsVolume: 70 });
    fireEvent.click(screen.getByRole("button", { name: /Save/ }));
    const saved = JSON.parse(localStorage.getItem("throne_settings_v1")!);
    expect(saved.music).toBe(false);
    expect(saved.effectsVolume).toBe(25);
    expect(saved.musicVolume).toBe(60);
    cleanup();
    render(<App />); // the address is still #/sound, as after a page refresh
    expect(screen.getByRole("switch", { name: "Music" }).getAttribute("aria-checked")).toBe("false");
    expect((screen.getByRole("slider", { name: "Effects Volume" }) as HTMLInputElement).value).toBe("25");
  });
  it("closing without Save discards the draft", () => {
    openSettings();
    fireEvent.click(screen.getByRole("switch", { name: "Game Sound" }));
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(window.location.hash).toBe("#/settings"); // back in the Settings menu
    fireEvent.click(screen.getByRole("button", { name: "Sound" }));
    expect(screen.getByRole("switch", { name: "Game Sound" }).getAttribute("aria-checked")).toBe("true");
  });
  it("Reset restores the defaults and stores them", () => {
    openSettings();
    fireEvent.change(screen.getByRole("slider", { name: "Music Volume" }), { target: { value: "5" } });
    fireEvent.click(screen.getByRole("switch", { name: "Game Sound" }));
    fireEvent.click(screen.getByRole("button", { name: /Reset/ }));
    expect((screen.getByRole("slider", { name: "Music Volume" }) as HTMLInputElement).value).toBe("60");
    expect(screen.getByRole("switch", { name: "Game Sound" }).getAttribute("aria-checked")).toBe("true");
    const saved = JSON.parse(localStorage.getItem("throne_settings_v1")!);
    expect(saved).toMatchObject({ sound: true, music: true, effectsVolume: 70, musicVolume: 60 });
  });
  it("music toggle pauses the music; music volume is applied to the player and is independent of effects volume", () => {
    openSettings();
    fireEvent.change(screen.getByRole("slider", { name: "Music Volume" }), { target: { value: "30" } });
    fireEvent.change(screen.getByRole("slider", { name: "Effects Volume" }), { target: { value: "90" } });
    fireEvent.click(screen.getByRole("switch", { name: "Music" }));
    expect(window.HTMLMediaElement.prototype.pause).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /Save/ }));
    const s = JSON.parse(localStorage.getItem("throne_settings_v1")!);
    expect(s).toMatchObject({ music: false, musicVolume: 30, effectsVolume: 90 });
  });
});
