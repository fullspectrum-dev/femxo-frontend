import { afterEach, describe, expect, it, vi } from "vitest";
import { buildCsp } from "./csp";

describe("buildCsp upload origins", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("lets the browser PUT to every FEMXO_UPLOAD_ORIGIN bucket, and nothing else", () => {
    vi.stubEnv("FEMXO_UPLOAD_ORIGIN", "https://pub.s3.amazonaws.com/x, https://priv.s3.amazonaws.com not-a-url");
    const connect = buildCsp("n").split("; ").find((d) => d.startsWith("connect-src"));
    expect(connect).toContain("https://pub.s3.amazonaws.com");
    expect(connect).toContain("https://priv.s3.amazonaws.com");
    expect(connect).not.toContain("/x");
    expect(connect).not.toContain("not-a-url");
  });
});
