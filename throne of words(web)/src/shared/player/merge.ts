export interface ProfileData { readonly name: string | null; readonly avatar: string | null }

/**
 * Which name and avatar this device shows after sign-in. `owner` is the account that last used
 * the device (null: none yet). Another account never inherits what the previous one left here.
 */
export function mergeProfile(owner: string | null, user: string, local: ProfileData, server: ProfileData): ProfileData {
  if (owner !== null && owner !== user) return server;
  return {
    name: server.name ?? local.name,
    // the same account may have picked a new avatar since the last sync; a first link takes the server's
    avatar: owner === user ? local.avatar ?? server.avatar : server.avatar ?? local.avatar,
  };
}
