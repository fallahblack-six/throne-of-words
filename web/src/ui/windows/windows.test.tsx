// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import App from "../../App";
import { gameLink } from "../share";
import { hashFor, screenFromHash } from "../screens";

import { TIMING } from "../desktop/preload";

/** PC (wide landscape): the windows sit on the Sound frame. */
const btn = (n: string) => screen.getByRole("button", { name: n });
const go = async (route: string, id: string) => {
  window.history.replaceState(null, "", `/#/${route}`);
  render(<App />);
  return screen.findByTestId(id, {}, { timeout: 4000 });
};

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  Object.assign(TIMING, { minShowMs: 0, holdMs: 0, failedHoldMs: 0, fadeMs: 0, resourceTimeoutMs: 800, totalTimeoutMs: 2000 });
  window.matchMedia = ((q: string) => ({ matches: true, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  class FakeImage { onload: (() => void) | null = null; set src(_u: string) { setTimeout(() => this.onload?.(), 1); } }
  vi.stubGlobal("Image", FakeImage);
  window.HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve());
  window.HTMLMediaElement.prototype.pause = vi.fn();
  Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
  Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("routes", () => {
  it("each window has its own address and Sound is still #/sound", async () => {
    for (const r of ["language", "login", "about", "share", "sound", "guide"]) {
      expect(screenFromHash(`#/${r}`)).toBe(r);
      expect(hashFor(r as never)).toBe(`#/${r}`);
    }
  });
});

describe("Language window", () => {
  it("shows the 4 languages, marks the current one and really switches the game language", async () => {
    await go("language", "language-window");
    expect(screen.getByTestId("language-window")).toBeTruthy();
    const b = (c: string) => document.querySelector(`[data-lang="${c}"]`) as HTMLButtonElement;
    expect(["en", "fa", "tr", "ar"].map((c) => !!b(c))).toEqual([true, true, true, true]);
    expect(b("en").getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(b("fa"));
    expect(b("fa").getAttribute("aria-pressed")).toBe("true");
    expect(b("en").getAttribute("aria-pressed")).toBe("false");
    expect(document.documentElement.lang).toBe("fa");
    expect(document.documentElement.dir).toBe("rtl");
    expect(screen.getByRole("heading", { name: "زبان" })).toBeTruthy();
    expect(JSON.parse(localStorage.getItem("throne_settings_v1")!).language).toBe("fa");
  });
  it("languages without a word bank are shown but not selectable (no fake switch)", async () => {
    await go("language", "language-window");
    for (const c of ["tr", "ar"]) expect((document.querySelector(`[data-lang="${c}"]`) as HTMLButtonElement).disabled).toBe(true);
  });
  it("Back and X return to Settings (like Sound), Home goes to the main menu", async () => {
    await go("language", "language-window"); fireEvent.click(btn("Back"));
    expect(window.location.hash).toBe("#/settings");
    cleanup(); await go("language", "language-window"); fireEvent.click(btn("Close"));
    expect(window.location.hash).toBe("#/settings");
    cleanup(); await go("language", "language-window"); fireEvent.click(btn("Home"));
    expect(window.location.hash).toBe("");
  });
});

describe("Login window", () => {
  it("has email + password fields, Login and Create Account, and never fakes a sign-in", async () => {
    await go("login", "login-window");
    expect(screen.getByTestId("login-window")).toBeTruthy();
    const email = screen.getByLabelText("Email") as HTMLInputElement;
    const pw = screen.getByLabelText("Password") as HTMLInputElement;
    expect(pw.type).toBe("password");
    fireEvent.click(btn("Show password")); expect(pw.type).toBe("text");
    fireEvent.click(btn("Login"));
    await waitFor(() => expect(screen.getAllByRole("alert").length).toBe(2));
    fireEvent.change(email, { target: { value: "a@b.com" } });
    fireEvent.change(pw, { target: { value: "longenough1" } });
    fireEvent.click(btn("Create Account"));
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("not available yet"));
    expect(window.location.hash).toBe("#/login");
    expect(JSON.stringify(localStorage)).not.toContain("longenough1");
    expect(document.body.textContent).not.toMatch(/Google|Facebook/);
  });
  it("Back returns to Settings", async () => {
    await go("login", "login-window"); fireEvent.click(btn("Back"));
    expect(window.location.hash).toBe("#/settings");
  });
});

describe("About window", () => {
  it("shows only confirmed information", async () => {
    await go("about", "about-window");
    const text = screen.getByTestId("about-window").textContent!;
    expect(text).toContain("Developed by:");
    expect(text).toContain("F.BLACK");
    expect(text).toContain("Pair of Six Games Studio");
    expect(text).not.toMatch(/pairofsix|info@|Version/);
    fireEvent.click(btn("Back"));
    expect(window.location.hash).toBe("#/settings");
  });
  it("Persian text comes from the translation system", async () => {
    localStorage.setItem("throne_settings_v1", JSON.stringify({ language: "fa" }));
    await go("about", "about-window");
    expect(screen.getByRole("heading", { name: "درباره بازی" })).toBeTruthy();
    expect(screen.getByTestId("about-window").textContent).toContain("توسعه‌دهنده:");
  });
});

describe("Share window", () => {
  it("has Copy Link and Share... that really work, and no coin reward", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    await go("share", "share-window");
    expect(screen.getByTestId("share-window")).toBeTruthy();
    expect(screen.getByTestId("share-window").textContent).not.toMatch(/Coins|100|WhatsApp|Instagram/);
    expect((screen.getByLabelText("Game link") as HTMLInputElement).value).toBe(gameLink());
    fireEvent.click(btn("Copy Link"));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(gameLink()));
    const share = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "share", { value: share, configurable: true });
    fireEvent.click(btn("Share..."));
    await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
  });
});

describe("existing screens are untouched", () => {
  it("Sound Settings still lives at #/sound with its 2 switches and 2 sliders", async () => {
    await go("sound", "settings-stage");
    expect(screen.getAllByRole("switch").length).toBe(2);
    expect(screen.getAllByRole("slider").length).toBe(2);
  });
  it("Game Guide uses the same frame and follows the game language", async () => {
    await go("guide", "guide-page");
    expect(document.querySelector(".stage .gw")).toBeTruthy();
    expect(screen.getByText("The goal")).toBeTruthy();
    cleanup(); localStorage.setItem("throne_settings_v1", JSON.stringify({ language: "fa" }));
    await go("guide", "guide-page");
    expect(screen.queryByText("The goal")).toBeNull();
    expect(document.querySelector(".gw h2")!.textContent!.length).toBeGreaterThan(0);
  });
});
