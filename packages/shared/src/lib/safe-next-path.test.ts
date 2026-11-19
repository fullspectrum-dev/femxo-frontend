import { describe, expect, it } from "vitest";
import { safeNextPath } from "./safe-next-path";

describe("safeNextPath (open-redirect guard)", () => {
  it("keeps local paths, with a query", () => {
    expect(safeNextPath("/admin/orders")).toBe("/admin/orders");
    expect(safeNextPath("/p/rice?variant=v1")).toBe("/p/rice?variant=v1");
  });

  it.each([
    "//evil.com", String.raw`/\evil.com`, "/%09/evil.com", "/%5Cevil.com", "/\t/evil.com", "/\n/evil.com", "/%0a/evil.com",
    "https://evil.com", "javascript:alert(1)", "evil.com", "/%2F/evil.com", "/%2F%2Fevil.com", "/%E0%A4%A",
  ])("refuses %s", (value) => {
    expect(safeNextPath(value, "/account")).toBe("/account");
  });

  it("falls back for empty values; the fallback is the store home unless given", () => {
    expect(safeNextPath(null)).toBe("/");
    expect(safeNextPath(undefined)).toBe("/");
    expect(safeNextPath("", "/x")).toBe("/x");
  });
});
