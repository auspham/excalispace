import { toBase64Url } from "../session/base64url";

/** A random URL-safe string, for the sign-in `state` and the PKCE verifier. */
export const randomToken = (): string => toBase64Url(crypto.getRandomValues(new Uint8Array(32)));

/** The PKCE challenge for a verifier: its SHA-256 hash. GitHub only accepts this `S256` method. */
export const challengeOf = async (verifier: string): Promise<string> =>
  toBase64Url(
    new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))),
  );
