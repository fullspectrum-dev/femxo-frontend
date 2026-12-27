import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthApiError } from "@/features/auth/services/auth-client";
import { once, withOutcome } from "./staff-api";

const failWith = (error: unknown) => vi.fn((key: string) => Promise.reject(Object.assign(error as Error, { key })));
const keyAfter = async (request: string) => once(request, async (key) => key);

describe("once", () => {
  afterEach(() => void vi.useRealTimers());

  it.each([
    ["no answer", new AuthApiError("TIMEOUT", "slow")],
    ["a gateway failure", new AuthApiError("NETWORK", "bad gateway", 502)],
  ])("reuses the key after %s, then starts afresh", async (name, error) => {
    const send = failWith(error);
    await expect(once(name, send)).rejects.toBe(error);
    expect(await keyAfter(name)).toBe(send.mock.calls[0]![0]);
    expect(await keyAfter(name)).not.toBe(send.mock.calls[0]![0]);
  });

  it("uses a new key after a refusal, for another request, and once the window has passed", async () => {
    vi.useFakeTimers();
    const refused = failWith(new AuthApiError("NETWORK", "refused", 409));
    await expect(once("a", refused)).rejects.toThrow();
    expect(await keyAfter("a")).not.toBe(refused.mock.calls[0]![0]);

    const lost = failWith(new AuthApiError("NETWORK", "lost"));
    await expect(once("b", lost)).rejects.toThrow();
    expect(await keyAfter("c")).not.toBe(lost.mock.calls[0]![0]);
    vi.advanceTimersByTime(5 * 60_000);
    expect(await keyAfter("b")).not.toBe(lost.mock.calls[0]![0]);
  });
});

it("only says nothing was changed when the server refused", () => {
  expect(withOutcome("No stock.", new AuthApiError("NETWORK", "x", 409))).toBe("No stock. Nothing was changed.");
  expect(withOutcome("Slow.", new AuthApiError("TIMEOUT", "x"))).toMatch(/may still have been saved/);
});
