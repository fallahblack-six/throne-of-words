// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import App from "../../App";
import { runPreload, TIMING } from "./preload";
import { REF_H, REF_W, ROOM_RECTS, pos } from "./layout";
import { ROOMS } from "./DesktopMenu";

let failUrls: string[] = [];

beforeEach(() => {
  localStorage.clear();
  failUrls = [];
  Object.assign(TIMING, { minShowMs: 0, holdMs: 0, failedHoldMs: 0, fadeMs: 0, resourceTimeoutMs: 800, totalTimeoutMs: 2000 });
  // PC: wide landscape
  window.matchMedia = ((q: string) => ({ matches: true, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  // images "load" (or fail) asynchronously, like a browser
  class FakeImage {
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    set src(url: string) {
      setTimeout(() => (failUrls.some((f) => url.includes(f)) ? this.onerror?.() : this.onload?.()), 5);
    }
  }
  vi.stubGlobal("Image", FakeImage);
  window.HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve());
  window.HTMLMediaElement.prototype.pause = vi.fn();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("PC loading screen", () => {
  it("shows a real progress bar that reaches 100% and then opens the desktop menu", async () => {
    render(<App />);
    const bar = screen.getByRole("progressbar");
    expect(bar.getAttribute("aria-valuemin")).toBe("0");
    expect(bar.getAttribute("aria-valuemax")).toBe("100");
    expect(screen.getByTestId("loading-screen")).toBeTruthy();
    await waitFor(() => expect(screen.getByTestId("desktop-menu")).toBeTruthy(), { timeout: 4000 });
    expect(screen.queryByTestId("loading-screen")).toBeNull();
  });

  it("still continues to the menu when a resource fails, and says so", async () => {
    failUrls = ["menu-bg"];
    TIMING.failedHoldMs = 150;
    render(<App />);
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("could not be loaded"), { timeout: 4000 });
    await waitFor(() => expect(screen.getByTestId("desktop-menu")).toBeTruthy(), { timeout: 4000 });
  });

  it("never hangs: a resource that never settles is cut off by the timeout", async () => {
    TIMING.resourceTimeoutMs = 50;
    TIMING.totalTimeoutMs = 300;
    const progress: number[] = [];
    const res = await runPreload(
      [
        { id: "ok", weight: 1, load: () => Promise.resolve() },
        { id: "stuck", weight: 1, load: () => new Promise(() => {}) },
        { id: "boom", weight: 1, load: () => Promise.reject(new Error("x")) },
      ],
      (p) => progress.push(p),
    );
    expect(res.failed.sort()).toEqual(["boom", "stuck"]);
    expect(progress[progress.length - 1]).toBe(1);
    expect(progress).toEqual([...progress].sort((a, b) => a - b)); // monotonic
  });
});

describe("PC main menu", () => {
  const openMenu = async () => {
    render(<App />);
    await waitFor(() => expect(screen.getByTestId("desktop-menu")).toBeTruthy(), { timeout: 4000 });
  };

  it("has all 8 rooms in the approved order with real, clickable buttons", async () => {
    await openMenu();
    const names = ["Online Race", "Offline Mode", "Daily Challenge", "Daily Mini Game", "Wheel House", "Rewards", "Locked Words", "VIP"];
    expect(ROOMS.length).toBe(8);
    const menu = screen.getByTestId("desktop-menu");
    const labels = Array.from(menu.querySelectorAll(".r-room")).map((b) => b.textContent);
    names.forEach((n, i) => expect(labels[i]).toContain(n));
    expect(labels[1]).toContain("Play vs Bot");
  });

  it("has Play Game, Online Race, More Games, How to Play and the 5 top buttons", async () => {
    await openMenu();
    for (const n of ["Play Game", "More Games", "How to Play", "Language", "Settings", "Statistics", "Achievements", "Exit"]) {
      expect(screen.getAllByRole("button", { name: new RegExp(n) }).length, n).toBeGreaterThan(0);
    }
    expect(screen.getAllByRole("button", { name: /Online Race/ }).length).toBe(2); // room 1 + bottom button, as in the design
    expect(screen.getByRole("heading", { name: "Throne of Words" })).toBeTruthy();
  });

  it("Offline Mode opens an honest placeholder (bot logic is not built)", async () => {
    await openMenu();
    fireEvent.click(screen.getByRole("button", { name: /Offline Mode/ }));
    expect(screen.getByText("This section is not built yet.")).toBeTruthy();
    expect(screen.getByText(/Planned for: Phase 3/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByTestId("desktop-menu")).toBeTruthy();
  });

  it("every room routes to its own section", async () => {
    await openMenu();
    const expected = ["Online Race", "Offline Mode", "Daily Challenge", "Daily Mini Game", "Wheel House", "Rewards", "Locked Words", "VIP"];
    for (let i = 0; i < 8; i++) {
      const btn = screen.getByTestId("desktop-menu").querySelectorAll(".r-room")[i] as HTMLElement;
      fireEvent.click(btn);
      expect(screen.getByRole("region", { name: expected[i] }), expected[i]).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: "Back" }));
    }
  });

  it("top Settings button opens settings; Persian works and Turkish/Arabic stay pending", async () => {
    await openMenu();
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    expect(document.querySelector('button[data-lang="tr"]')).toHaveProperty("disabled", true);
    expect(document.querySelector('button[data-lang="ar"]')).toHaveProperty("disabled", true);
    fireEvent.click(document.querySelector('button[data-lang="fa"]')!);
    expect(document.documentElement.dir).toBe("rtl");
    fireEvent.click(screen.getByRole("button", { name: "بازگشت" }));
    expect(screen.getByRole("button", { name: /شروع بازی/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /خروج/ })).toBeTruthy();
  });
});

describe("layout geometry", () => {
  it("room rectangles are inside the reference image and do not overlap", () => {
    for (const r of ROOM_RECTS) {
      expect(r.x0).toBeGreaterThanOrEqual(0); expect(r.x1).toBeLessThanOrEqual(REF_W);
      expect(r.y0).toBeGreaterThanOrEqual(0); expect(r.y1).toBeLessThanOrEqual(REF_H);
    }
    for (let i = 0; i < ROOM_RECTS.length; i++) for (let j = i + 1; j < ROOM_RECTS.length; j++) {
      const a = ROOM_RECTS[i], b = ROOM_RECTS[j];
      expect(a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1, `${i} vs ${j}`).toBe(false);
    }
  });
  it("pos() converts reference pixels to stage percentages", () => {
    expect(pos({ x0: 0, y0: 0, x1: REF_W, y1: REF_H })).toEqual({ left: "0%", top: "0%", width: "100%", height: "100%" });
  });
});
