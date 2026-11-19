/*
 * Work saved on this device while offline (delivery actions, field orders) belongs to the person who
 * made it. It is wiped when they sign out, when their session ends, or when another user signs in.
 * The owner is kept in storage beside the queues, so this holds across a reload or a closed browser too.
 */
const OFFLINE_KEYS = ["fx-delivery-queue", "fx-field-order-queue"] as const;
const OWNER_KEY = "fx-offline-owner";

export function clearOfflineQueues(): void {
  try {
    for (const key of OFFLINE_KEYS) window.localStorage.removeItem(key);
    window.localStorage.removeItem(OWNER_KEY);
  } catch {
    // Storage blocked: nothing was saved.
  }
}

/** Call with the signed-in user (null once signed out): the queues of anyone else are wiped first. */
export function claimOfflineQueues(userId: string | null): void {
  try {
    if (window.localStorage.getItem(OWNER_KEY) !== userId) clearOfflineQueues();
    if (userId) window.localStorage.setItem(OWNER_KEY, userId);
  } catch {
    // Storage blocked: nothing was saved.
  }
}
