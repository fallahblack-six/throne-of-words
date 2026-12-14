import type { AvatarId } from "../../shared/player/avatar";

export const avatarUrl = (id: AvatarId, face = false): string =>
  new URL(`${import.meta.env.BASE_URL}assets/avatars/${id}${face ? "-face" : ""}.webp`, document.baseURI).href;
