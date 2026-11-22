import { afterEach, describe, expect, it } from "vitest";
import {
  clearSignedIn,
  consumeSignInRedirect,
  hasSignedInHint,
  markSignedIn,
} from "../src/cloud/signInHint";

afterEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("sign in hint", () => {
  it("is off until a sign in is remembered, and off again once cleared", () => {
    expect(hasSignedInHint()).toBe(false);
    markSignedIn();
    expect(hasSignedInHint()).toBe(true);
    clearSignedIn();
    expect(hasSignedInHint()).toBe(false);
  });
});

describe("consumeSignInRedirect", () => {
  it("does nothing for an ordinary address", () => {
    window.history.replaceState(null, "", "/d/abc?x=1");
    expect(consumeSignInRedirect()).toEqual({ signedIn: false, installed: false, error: null });
    expect(window.location.search).toBe("?x=1");
  });

  it("remembers a successful sign in and removes the marker from the address", () => {
    window.history.replaceState(null, "", "/?signed-in=1");
    expect(consumeSignInRedirect()).toEqual({ signedIn: true, installed: false, error: null });
    expect(hasSignedInHint()).toBe(true);
    expect(window.location.search).toBe("");
  });

  it("reports why sign in failed, without remembering anything", () => {
    window.history.replaceState(null, "", "/?auth-error=bad_user");
    expect(consumeSignInRedirect()).toEqual({
      signedIn: false,
      installed: false,
      error: "bad_user",
    });
    expect(hasSignedInHint()).toBe(false);
    expect(window.location.search).toBe("");
  });
});

describe("returning from installing the app", () => {
  it("notices the install marker and removes it from the address", () => {
    window.history.replaceState(null, "", "/?installed=1");
    expect(consumeSignInRedirect()).toEqual({ signedIn: false, installed: true, error: null });
    expect(window.location.search).toBe("");
  });
});
