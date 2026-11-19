/**
 * Where to go after sign-in: the `next` param if it is a path on this site, else the fallback.
 * Rejects protocol-relative (`//host`), backslash (`/\host`) and control-character tricks
 * (browsers strip tabs and newlines, so a tab between two slashes becomes `//host`), also percent-encoded.
 */
const UNSAFE = /[\\\u0000-\u001f\u007f]/;
export function safeNextPath(next: string | null | undefined, fallback = "/") {
  if (!next || !next.startsWith("/") || UNSAFE.test(next)) return fallback;
  let decoded: string;
  try {
    decoded = decodeURIComponent(next);
  } catch {
    return fallback;
  }
  // "/%09/evil.com" decodes to a tab between the slashes, which a browser reads as "//evil.com".
  if (UNSAFE.test(decoded) || decoded.replace(/\s/g, "").startsWith("//")) return fallback;
  return next;
}
