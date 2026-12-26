import config from "../../../data/config/online.json";
import type { LanguageCode } from "../../shared/vocabulary";
import { friendsRpc, type Friend, type Hit, type Match, type State } from "../app/friends";
import { el } from "./dom";
import { at, btn, nameOf, row } from "./friends-parts";
import { FRIENDS_TEXT, type FriendsMessage } from "./friends-strings";

export interface FriendsActions { readonly lang: LanguageCode; readonly onBack: () => void; readonly onMatch: (m: Match) => void }
const entered = new Set<string>(); // matches already opened from an invite

export function buildFriendsScreen(a: FriendsActions): { root: HTMLElement; dispose: () => void } {
  const lang = a.lang === "fa" ? "fa" : "en", t = FRIENDS_TEXT[lang], num = (n: number): string => n.toLocaleString(lang === "fa" ? "fa-IR" : "en-US");
  let page = 1, q = "", alive = true, busy = false, seq = 0, timer: ReturnType<typeof setTimeout> | undefined, typing: ReturnType<typeof setTimeout> | undefined, last = "";
  const box = (cls: string, rect: string): HTMLElement => el("div", { class: cls, style: rect });
  const head = (rect: string): HTMLElement => box("fr-head", rect);
  const count = box("fr-count", at(1522, 138, 1630, 207)), mineHead = head(at(472, 232, 728, 286)), recHead = head(at(1104, 228, 1398, 276)), sentHead = head(at(1100, 558, 1398, 602)), addHead = head(at(1088, 781, 1292, 825));
  addHead.textContent = t.add;
  const list = box("fr-list", at(358, 302, 988, 808)), pager = box("fr-pager", at(358, 815, 988, 884));
  const rec = box("fr-list fr-small", at(1025, 280, 1643, 532)), sent = box("fr-list fr-small", at(1025, 608, 1643, 758));
  const results = box("fr-pop", at(1025, 560, 1643, 826)), dialog = box("fr-dialog", at(560, 270, 1110, 690)), note = box("fr-note", at(560, 112, 1110, 140));
  results.hidden = dialog.hidden = true;
  note.setAttribute("role", "status");
  const say = (k: FriendsMessage): void => { note.textContent = t.msg[k]; };
  const close = (): void => { dialog.hidden = true; dialog.replaceChildren(); };

  /** One server action at a time, then a fresh read. */
  const act = async (fn: string, args: Record<string, unknown>, done?: (data: unknown) => void): Promise<void> => {
    if (busy) return;
    busy = true; note.textContent = "";
    try { const data = await friendsRpc(fn, args); if (alive) done?.(data); } catch (e) { if (alive) say(e as FriendsMessage); }
    busy = false; last = ""; void load();
  };

  const ask = (title: string, ...buttons: HTMLElement[]): void => { dialog.replaceChildren(el("p", {}, title), ...buttons, btn(t.no, "fr-grey", close)); dialog.hidden = false; };
  const invite = (f: Friend): void => ask(`${t.room} — ${nameOf(f, t)}`, ...config.rooms.map((r) =>
    btn(`${num(r.room)} · ${num(r.fee)} ${t.coins}`, "fr-purple", () => { close(); void act("invite_send", { p_friend: f.id, p_room: r.room, p_lang: lang }, () => { note.textContent = t.invited; }); })));

  const draw = (s: State): void => {
    count.replaceChildren(el("b", {}, num(s.total)), el("span", {}, t.friends));
    mineHead.textContent = `${t.mine} (${num(s.total)})`;
    recHead.textContent = `${t.received} (${num(s.received.length)})`;
    sentHead.textContent = `${t.sent} (${num(s.sent.length)})`;
    page = s.page;
    list.replaceChildren(...s.friends.map((f) => row(f, t, f.online ? t.online : t.offline, f.online ? "fr-on" : "fr-off",
      btn(`${t.invite} ▶`, "fr-purple fr-wide", () => invite(f), t.invite),
      el("button", { class: "fr-btn fr-purple fr-icon", disabled: true, title: t.gift, "aria-label": t.gift }, "🎁"),
      btn("🗑", "fr-purple fr-icon", () => ask(`${t.confirm} ${nameOf(f, t)}`, btn(t.yes, "fr-red", () => { close(); void act("friend_remove", { p_other: f.id }); })), t.remove))));
    if (!s.friends.length) list.append(el("p", { class: "fr-empty" }, t.empty));
    const step = (d: number): void => { page += d; last = ""; void load(); };
    const prev = btn("◀", "fr-purple", () => step(-1)), next = btn("▶", "fr-purple", () => step(1));
    prev.disabled = s.page <= 1; next.disabled = s.page >= s.pages;
    pager.replaceChildren(prev, el("span", {}, `${num(s.page)} / ${num(s.pages)}`), next);
    rec.replaceChildren(...s.received.map((f) => row(f, t, t.wants, "",
      btn(`✓ ${t.accept}`, "fr-green", () => void act("friend_respond", { p_id: f.request, p_accept: true })),
      btn(`✕ ${t.reject}`, "fr-red", () => void act("friend_respond", { p_id: f.request, p_accept: false })))));
    sent.replaceChildren(...s.sent.map((f) => row(f, t, t.was, "",
      el("span", { class: "fr-btn fr-grey" }, `◷ ${t.pending}`), btn(`✕ ${t.cancel}`, "fr-red", () => void act("friend_cancel", { p_id: f.request })))));
    if (!s.received.length) rec.append(el("p", { class: "fr-empty" }, t.none));
    if (!s.sent.length) sent.append(el("p", { class: "fr-empty" }, t.none));
  };

  const invites = (s: State): boolean => {
    const match = s.outgoing?.match;
    if (match && !entered.has(match.match_id)) { entered.add(match.match_id); a.onMatch(match); return true; }
    if (s.outgoing?.status === "declined") note.textContent = t.declined;
    const inv = s.incoming;
    if (inv && dialog.dataset.invite !== inv.id) {
      dialog.dataset.invite = inv.id;
      const answer = (yes: boolean): void => { close(); void act("invite_respond", { p_id: inv.id, p_accept: yes, p_lang: lang }, (m) => { if (yes) { entered.add((m as Match).match_id); a.onMatch(m as Match); } else close(); }); };
      dialog.replaceChildren(el("p", {}, `${nameOf(inv.from, t)} ${t.from} (${num(inv.room)})`), btn(t.accept, "fr-green", () => answer(true)), btn(t.reject, "fr-red", () => answer(false)));
      dialog.hidden = false;
    }
    return false;
  };

  const load = async (): Promise<void> => {
    clearTimeout(timer);
    const mine = ++seq;
    try {
      const s = await friendsRpc<State>("friends_state", { p_q: q, p_page: page });
      if (!alive || mine !== seq || invites(s)) return;
      const key = JSON.stringify([s.friends, s.received, s.sent, s.total, s.page, s.pages]);
      if (key !== last) { last = key; draw(s); } // unchanged lists keep their scroll position
    } catch (e) { if (alive && mine === seq) { say(e as FriendsMessage); list.querySelector(".fr-wait")?.remove(); } }
    if (alive && mine === seq) timer = setTimeout(() => void load(), 3000);
  };

  const input = (rect: string, hint: string): HTMLInputElement => el("input", { class: "fr-input", style: rect, placeholder: hint, "aria-label": hint, maxlength: 16, dir: "auto" });
  const search = input(at(446, 148, 1378, 200), t.search), player = input(at(1032, 832, 1390, 884), `🔍 ${t.enter}`);
  search.addEventListener("input", () => { clearTimeout(typing); typing = setTimeout(() => { q = search.value; page = 1; last = ""; void load(); }, 300); });

  const find = (): void => void act("friend_search", { p_q: player.value }, (data) => {
    const hits = data as Hit[];
    if (!hits.length) { results.hidden = true; return say("notfound"); }
    results.replaceChildren(btn("✕", "fr-grey fr-close", () => { results.hidden = true; }, t.no), ...hits.map((h) => row(h, t, h.code, "",
      h.relation === "none" ? btn(t.send, "fr-purple", () => { results.hidden = true; void act("friend_send", { p_to: h.id }, (r) => say(r as FriendsMessage)); })
        : el("span", { class: "fr-btn fr-grey" }, t.msg[h.relation]))));
    results.hidden = false;
  });
  player.addEventListener("keydown", (e) => { if (e.key === "Enter") find(); });

  list.append(el("p", { class: "fr-empty fr-wait" }, t.loading));
  const stage = el("div", { class: "stage fr-stage", dir: lang === "fa" ? "rtl" : "ltr" },
    el("h1", { class: "fr-title", style: at(838, 30, 1140, 108) }, t.title),
    el("button", { class: "fr-back", style: at(28, 828, 266, 892), onclick: a.onBack }, el("span", {}, t.back)),
    count, mineHead, recHead, sentHead, addHead, search, list, pager, rec, sent, player,
    el("button", { class: "fr-btn fr-purple fr-send", style: at(1412, 828, 1634, 886), onclick: find }, `➤ ${t.send}`), note, results, dialog);
  const bg = new URL(`${import.meta.env.BASE_URL}assets/friends/bg.webp`, document.baseURI).href;
  const root = el("div", { class: "dk", style: `--bg:url(${bg})` }, stage);
  void load();
  return { root, dispose: () => { alive = false; clearTimeout(timer); clearTimeout(typing); } };
}
