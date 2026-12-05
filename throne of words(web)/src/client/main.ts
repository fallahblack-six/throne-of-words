import { ROOM_CATALOG } from "../shared/rooms/room-catalog";

/** Phase 1 shell: proves the build pipeline. The real UI is built in later phases. */
const app = document.getElementById("app");
if (app) {
  const title = document.createElement("h1");
  title.textContent = "Throne of Words";
  const list = document.createElement("ol");
  for (const room of ROOM_CATALOG) {
    const li = document.createElement("li");
    li.textContent = `${room.displayName} (${room.playMode})`;
    list.append(li);
  }
  app.append(title, list);
}
