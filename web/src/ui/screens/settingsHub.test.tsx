// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import App from "../../App";
import { gameLink, shareGame } from "../share";
import { validateAuth } from "../../state/auth";

const NAMES = ["Sound", "Language", "Login", "About", "Share", "Game Guide"];

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  window.HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve());
  window.HTMLMediaElement.prototype.pause = vi.fn();
  Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
  Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
});
afterEach(cleanup);

const openHub = () => { render(<App />); fireEvent.click(screen.getByRole("button", { name: "Settings" })); };
const btn = (n: string) => screen.getByRole("button", { name: n });

describe("Settings menu", () => {
  it("has exactly 6 options in the approved order, plus Back and Close", () => {
    openHub();
    expect(window.location.hash).toBe("#/settings");
    const items = Array.from(document.querySelectorAll("[data-item]")).map((b) => b.getAttribute("data-item"));
    expect(items).toEqual(["sound", "language", "login", "about", "share", "guide"]);
    for (const n of [...NAMES, "Back", "Close"]) expect(btn(n), n).toBeTruthy();
  });
  it("Back and Close both return to the main menu", () => {
    openHub(); fireEvent.click(btn("Back"));
    expect(screen.getByTestId("mobile-menu")).toBeTruthy(); expect(window.location.hash).toBe("");
    fireEvent.click(btn("Settings")); fireEvent.click(btn("Close"));
    expect(screen.getByTestId("mobile-menu")).toBeTruthy();
  });
  it("Sound opens the existing Sound Settings; Language opens #/language", () => {
    openHub(); fireEvent.click(btn("Sound"));
    expect(window.location.hash).toBe("#/sound");
    expect(screen.getAllByRole("switch").length).toBe(2);
    expect(screen.getAllByRole("slider").length).toBe(2);
    fireEvent.click(btn("Close"));
    fireEvent.click(btn("Language"));
    expect(window.location.hash).toBe("#/language");
    expect(screen.getByRole("region", { name: "Language" })).toBeTruthy();
  });
  it("About shows the game information and returns to the menu", () => {
    openHub(); fireEvent.click(btn("About"));
    expect(screen.getByTestId("about-page").textContent).toContain("Throne of Words");
    expect(screen.getByText("F.BLACK")).toBeTruthy();
    expect(screen.getByText("Pair of Six Games Studio")).toBeTruthy();
    fireEvent.click(btn("Back"));
    expect(window.location.hash).toBe("#/settings");
  });
  it("Game Guide explains what exists and does not present unbuilt rooms as playable", () => {
    openHub(); fireEvent.click(btn("Game Guide"));
    const page = screen.getByTestId("guide-page");
    expect(page.querySelectorAll(".rp-rooms li").length).toBe(10);
    expect(page.querySelectorAll(".rp-rooms small").length).toBe(10); // every room marked Coming soon
    expect(page.textContent).toContain("not playable yet");
    fireEvent.click(btn("Close"));
    expect(window.location.hash).toBe("#/settings");
  });
  it("Persian: the menu is translated and RTL", () => {
    localStorage.setItem("throne_settings_v1", JSON.stringify({ language: "fa" }));
    window.history.replaceState(null, "", "/#/settings");
    render(<App />);
    expect(screen.getByRole("button", { name: "اشتراک‌گذاری" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "راهنمای بازی" })).toBeTruthy();
    expect(document.documentElement.dir).toBe("rtl");
  });
});

describe("Login", () => {
  const open = () => { openHub(); fireEvent.click(btn("Login")); };
  it("validates fields and shows an honest 'not available' message, never a fake success", async () => {
    open();
    fireEvent.click(document.querySelector(".rp-submit")!);
    await waitFor(() => expect(screen.getAllByRole("alert").length).toBe(2)); // email + password
    fireEvent.change(document.querySelector('input[name="email"]')!, { target: { value: "a@b.com" } });
    fireEvent.change(document.querySelector('input[name="password"]')!, { target: { value: "longenough1" } });
    fireEvent.click(document.querySelector(".rp-submit")!);
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("not available yet"));
    expect(window.location.hash).toBe("#/login"); // not signed in, not redirected
    expect(JSON.stringify(localStorage)).not.toContain("longenough1");
  });
  it("Create Account asks for name and matching passwords", async () => {
    open();
    fireEvent.click(screen.getByRole("tab", { name: "Create Account" }));
    fireEvent.change(document.querySelector('input[name="email"]')!, { target: { value: "a@b.com" } });
    fireEvent.change(document.querySelector('input[name="password"]')!, { target: { value: "longenough1" } });
    fireEvent.change(document.querySelector('input[name="confirm"]')!, { target: { value: "different11" } });
    fireEvent.click(document.querySelector(".rp-submit")!);
    await waitFor(() => expect(screen.getAllByRole("alert").length).toBe(2)); // name + confirm
  });
  it("validateAuth rules", () => {
    expect(validateAuth({ mode: "signin", name: "", email: "x", password: "123", confirm: "" })).toEqual(["email", "password"]);
    expect(validateAuth({ mode: "register", name: "Ali", email: "a@b.co", password: "12345678", confirm: "12345678" })).toEqual([]);
  });
});

describe("Share", () => {
  const openShare = () => { openHub(); fireEvent.click(btn("Share")); };
  it("the Settings option opens the Share window at #/share", () => {
    openShare();
    expect(window.location.hash).toBe("#/share");
    expect(screen.getByTestId("share-page")).toBeTruthy();
    expect(document.body.textContent).not.toContain("100"); // no reward idea until the reward system is approved
  });
  it("Share... uses the Web Share API when available", async () => {
    const share = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "share", { value: share, configurable: true });
    openShare(); fireEvent.click(btn("Share..."));
    await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
    expect((share.mock.calls[0] as unknown[])[0]).toMatchObject({ title: "Throne of Words", url: gameLink() });
  });
  it("Share... copies the link when Web Share is missing", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    openShare(); fireEvent.click(btn("Share..."));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(gameLink()));
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Game link copied"));
  });
  it("Copy Link really copies the game link", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    openShare(); fireEvent.click(btn("Copy Link"));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(gameLink()));
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Game link copied"));
  });
  it("when copying fails the link stays visible to copy by hand", async () => {
    document.execCommand = vi.fn(() => false);
    openShare(); fireEvent.click(btn("Copy Link"));
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Press and hold"));
    expect((screen.getByLabelText("Game link") as HTMLInputElement).value).toBe(gameLink());
  });
  it("closing the share sheet is not an error", async () => {
    const err = Object.assign(new Error("x"), { name: "AbortError" });
    Object.defineProperty(navigator, "share", { value: vi.fn(() => Promise.reject(err)), configurable: true });
    expect(await shareGame({ title: "t", text: "x", url: "u" })).toBe("cancelled");
  });
});
