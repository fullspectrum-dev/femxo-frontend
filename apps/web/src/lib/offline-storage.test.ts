import { beforeEach, describe, expect, it, vi } from "vitest";

// One phone, two riders: offline work must never carry over to the next person who signs in.
const store = new Map<string, string>();
const localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

beforeEach(() => {
  store.clear();
  vi.resetModules(); // a fresh import is a page reload: in-memory state is gone, localStorage is not
  vi.stubGlobal("window", { localStorage, addEventListener() {}, removeEventListener() {} });
});

const queuedOrder = { key: "k1", label: "Rider A's order", payload: {} as never };

describe("offline queues belong to the user who made them", () => {
  it("are wiped when another user signs in after a reload", async () => {
    const a = await import("./offline-storage");
    a.claimOfflineQueues("rider-a");
    store.set("fx-delivery-queue", JSON.stringify([{ kind: "deliver", key: "d1", stopId: "s1", label: "A", body: { otp: "4321" } }]));

    const b = await import("./offline-storage"); // browser closed, reopened, rider B signs in
    b.claimOfflineQueues("rider-b");
    expect(store.get("fx-delivery-queue")).toBeUndefined();
  });

  it("survive a reload for the same user", async () => {
    (await import("./offline-storage")).claimOfflineQueues("rider-a");
    store.set("fx-delivery-queue", "[]");
    (await import("./offline-storage")).claimOfflineQueues("rider-a");
    expect(store.get("fx-delivery-queue")).toBe("[]");
  });

  it("field orders already read in this tab are gone once the queues are cleared", async () => {
    const field = await import("../features/field/offline");
    const { clearOfflineQueues } = await import("./offline-storage");
    field.queueOrder(queuedOrder);
    clearOfflineQueues();
    // Anything that reads the queue now (the next flush) must see nothing of rider A's.
    field.queueOrder({ ...queuedOrder, key: "k2", label: "Rider B's order" });
    expect(JSON.parse(store.get("fx-field-order-queue")!).map((q: { key: string }) => q.key)).toEqual(["k2"]);
  });
});
