// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import App from "../../App";
import { gameLink } from "../share";
import { hashFor, screenFromHash } from "../screens";

/** Landscape: the art windows. matchMedia is mocked so only the window query matches. */
function landscape(on: boolean) {
  window.matchMedia = ((q: string) => ({
    matches: on && q.includes("11/10"), media: q, addEventListener: () => {}, removeEventListener: () => {},
    addListener: () => {}, removeListener: () => {}, onchange: null, dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}
const btn = (n: string) => screen.getByRole("button", { name: n });
const go = (route: string) => { window.history.replaceState(null, "", `/#/${route}`); render(<App />); };

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  window.HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve());
  window.HTMLMediaElement.prototype.pause = vi.fn();
  Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
  Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
  landscape(true);
});
afterEach(cleanup);

describe("routes", () => {
  it("each window has its own address and Sound is still #/sound", () => {
    for (const r of ["language", "login", "about", "share", "sound", "guide"]) {
      expect(screenFromHash(`#/${r}`)).toBe(r);
      expect(hashFor(r as never)).toBe(`#/${r}`);
    }
  });
});

describe("Language window", () => {
  it("shows the 4 languages, marks the current one and really switches the game language", () => {
    go("language");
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
  it("languages without a word bank are shown but not selectable (no fake switch)", () => {
    go("language");
    for (const c of ["tr", "ar"]) expect((document.querySelector(`[data-lang="${c}"]`) as HTMLButtonElement).disabled).toBe(true);
  });
  it("Back returns to Settings, Close to the main menu", () => {
    go("language"); fireEvent.click(btn("Back"));
    expect(window.location.hash).toBe("#/settings");
    cleanup(); go("language"); fireEvent.click(btn("Close"));
    expect(window.location.hash).toBe("");
  });
});

describe("Login window", () => {
  it("has email + password fields, Login and Create Account, and never fakes a sign-in", async () => {
    go("login");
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
  it("Back returns to Settings", () => {
    go("login"); fireEvent.click(btn("Back"));
    expect(window.location.hash).toBe("#/settings");
  });
});

describe("About window", () => {
  it("shows only confirmed information", () => {
    go("about");
    const text = screen.getByTestId("about-window").textContent!;
    expect(text).toContain("Developed by:");
    expect(text).toContain("F.BLACK");
    expect(text).toContain("Pair of Six Games Studio");
    expect(text).not.toMatch(/pairofsix|info@|Version/);
    fireEvent.click(btn("Back"));
    expect(window.location.hash).toBe("#/settings");
  });
  it("Persian text comes from the translation system", () => {
    localStorage.setItem("throne_settings_v1", JSON.stringify({ language: "fa" }));
    go("about");
    expect(screen.getByRole("heading", { name: "درباره بازی" })).toBeTruthy();
    expect(screen.getByTestId("about-window").textContent).toContain("توسعه‌دهنده:");
  });
});

describe("Share window", () => {
  it("has Copy Link and Share... that really work, and no coin reward", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    go("share");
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
  it("Sound Settings still lives at #/sound with its 2 switches and 2 sliders", () => {
    go("sound");
    expect(screen.getAllByRole("switch").length).toBe(2);
    expect(screen.getAllByRole("slider").length).toBe(2);
  });
  it("Game Guide keeps its current structure", () => {
    go("guide");
    expect(screen.getByTestId("guide-page")).toBeTruthy();
  });
});
