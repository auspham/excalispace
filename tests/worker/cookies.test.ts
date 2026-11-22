// @vitest-environment node
import { describe, expect, it } from "vitest";
import { fromBase64Url, toBase64Url } from "../../worker/session/base64url";
import { open, seal } from "../../worker/session/cookieCrypto";
import { clearCookie, readCookie, setCookie } from "../../worker/session/cookies";

describe("seal and open", () => {
  it("gives back what was sealed", async () => {
    expect(await open("secret", await seal("secret", "hello"))).toBe("hello");
  });

  it("does not show the plain text, and differs each time", async () => {
    const first = await seal("secret", "hello");
    expect(first).not.toContain("hello");
    expect(await seal("secret", "hello")).not.toBe(first);
  });

  it("refuses a different secret, a changed value and rubbish", async () => {
    const sealed = await seal("secret", "hello");
    expect(await open("other", sealed)).toBeNull();
    expect(await open("secret", `${sealed.slice(0, -2)}AA`)).toBeNull();
    expect(await open("secret", "!!!")).toBeNull();
  });
});

describe("base64url", () => {
  it("round trips every byte value and avoids characters that need escaping", () => {
    const bytes = Uint8Array.from({ length: 256 }, (_, index) => index);
    const text = toBase64Url(bytes);
    expect(text).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(fromBase64Url(text)).toEqual(bytes);
  });
});

describe("cookies", () => {
  it("reads one cookie out of several", () => {
    const request = new Request("https://x.test", {
      headers: { Cookie: "a=1; session=abc=; b=2" },
    });
    expect(readCookie(request, "session")).toBe("abc=");
    expect(readCookie(request, "missing")).toBeNull();
  });

  it("sets cookies that scripts cannot read and that only go to the auth routes", () => {
    const header = setCookie("session", "v", 60);
    expect(header).toContain("HttpOnly");
    expect(header).toContain("Secure");
    expect(header).toContain("SameSite=Lax");
    expect(header).toContain("Path=/api/auth");
  });

  it("clears a cookie by expiring it at once", () => {
    expect(clearCookie("session")).toContain("Max-Age=0");
  });
});
