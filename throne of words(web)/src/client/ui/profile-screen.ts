import type { LanguageCode } from "../../shared/vocabulary";
import { friendsRpc } from "../app/friends";
import type { AvatarId } from "../../shared/player/avatar";
import { NAME_MAX } from "../../shared/player/identity";
import { displayName, playerCode, saveName } from "../app/identity-store";
import { pushProfile } from "../app/supabase";
import { avatarUrl } from "./avatar-art";
import { buildCounters, type WalletView } from "./counters";
import { el } from "./dom";
import { pos } from "./layout";
import { PROFILE_TEXT } from "./profile-strings";

export interface ProfileOptions {
  readonly lang: LanguageCode;
  readonly avatar: AvatarId;
  readonly wallet: WalletView;
  readonly storage: Pick<Storage, "getItem" | "setItem">;
  readonly onAvatars: () => void;
  readonly onBack: () => void;
}

const box = (x0: number, y0: number, x1: number, y1: number): string =>
  Object.entries(pos({ x0, y0, x1, y1 })).map(([k, v]) => `${k}:${v}`).join(";");

/** Player profile on the approved art (1672 x 941). Every number is live. */
export function buildProfileScreen(o: ProfileOptions): { root: HTMLElement; dispose: () => void } {
  const s = PROFILE_TEXT[o.lang === "en" ? "en" : "fa"];
  const dir = o.lang === "fa" ? "rtl" : "ltr";
  const counters = buildCounters(o.wallet, [
    { x0: 1203, y0: 34, x1: 1298, y1: 70 }, { x0: 1418, y0: 34, x1: 1475, y1: 70 }, { x0: 1596, y0: 34, x1: 1645, y1: 70 }]);
  const text = (cls: string, rect: string, value: string): HTMLElement => el("div", { class: `pf ${cls}`, style: rect, dir }, value);
  const nameBox = el("bdi", { class: "pf pf-name", style: box(735, 215, 1065, 275) }, displayName(s.player));

  const input = el("input", { class: "pf-input", maxlength: NAME_MAX, "aria-label": s.rename, dir: "auto" });
  const error = el("p", { role: "alert" });
  const dialog = el("div", { class: "av-dialog", role: "dialog", "aria-label": s.rename, dir });
  const close = (): void => dialog.classList.remove("show");
  const save = (): void => {
    const res = saveName(o.storage, input.value);
    if (!res.ok) { error.textContent = s[res.error]; return; }
    nameBox.textContent = res.name;
    void pushProfile({ name: res.name });
    close();
  };
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") save(); });
  dialog.append(input, error, el("button", { class: "gbtn", onclick: save }, s.save), el("button", { class: "gbtn alt", onclick: close }, s.cancel));
  const open = (): void => { input.value = displayName(""); error.textContent = ""; dialog.classList.add("show"); input.focus(); };

  const vote = (kind: "up" | "down", icon: string): HTMLElement =>
    el("span", { class: `pf-vote ${kind}` }, el("i", { "aria-hidden": "true" }, icon), el("b", { "data-vote": kind }, "—"));
  const rows = [408, 486, 563, 640, 716].flatMap((y, i) => [
    text("pf-label", box(760, y, 1285, y + 48), `${s.stats[i]!}:`),
    i === 0 ? el("div", { class: "pf pf-num pf-votes", style: box(1240, y, 1462, y + 48), dir: "ltr" }, vote("up", "👍"), vote("down", "👎"))
      : el("div", { class: "pf pf-num", style: box(1320, y, 1462, y + 48), "data-stat": i }, "—"),
  ]);
  const hot = (rect: string, label: string, onclick: () => void): HTMLElement =>
    el("button", { class: "hot", style: rect, "aria-label": label, onclick });

  const stage = el("div", { class: "stage", role: "region", "aria-label": s.title },
    el("h1", { class: "pf pf-title", style: box(640, 70, 1032, 150), dir }, s.title),
    el("img", { class: "av-full", src: avatarUrl(o.avatar), alt: "", draggable: false, style: box(198, 200, 525, 698) }),
    nameBox,
    text("pf-label", box(940, 318, 1190, 370), `${s.id}:`),
    el("bdi", { class: "pf pf-label", style: box(760, 318, 930, 370), dir: "ltr" }, `#${playerCode(o.storage) ?? "—"}`),
    ...rows, ...counters.nodes,
    text("pf-rename", box(1300, 214, 1462, 276), s.rename),
    text("pf-pick", box(306, 714, 500, 770), s.pick),
    text("pf-back", box(140, 842, 340, 906), s.back),
    hot(box(195, 199, 527, 698), s.pick, o.onAvatars), hot(box(212, 703, 510, 778), s.pick, o.onAvatars),
    hot(box(1192, 202, 1478, 284), s.rename, open), hot(box(28, 828, 380, 918), s.back, o.onBack),
    dialog);
  // Online matches only, counted by the server; a dash stays when signed out or unreachable.
  friendsRpc<Record<"likes" | "dislikes" | "matches" | "wins" | "losses" | "words", number>>("my_online_stats").then((st) => {
    const set = (at: string, n: number | undefined): void => { const node = stage.querySelector(at); if (node && n !== undefined) node.textContent = n.toLocaleString("en-US"); };
    [st.matches, st.wins, st.losses, st.words].forEach((n, i) => set(`[data-stat="${i + 1}"]`, n));
    set('[data-vote="up"]', st.likes); set('[data-vote="down"]', st.dislikes);
  }, () => {});
  const art = new URL(`${import.meta.env.BASE_URL}assets/desktop/profile-bg-v2.webp`, document.baseURI).href;
  return { root: el("div", { class: "dk", style: `--bg:url(${art})` }, stage), dispose: counters.dispose };
}
