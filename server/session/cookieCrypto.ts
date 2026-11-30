import { fromBase64Url, toBase64Url } from "./base64url";

const IV_BYTES = 12;
const encoder = new TextEncoder();

/** An AES key derived from the secret, so any string works as `SESSION_SECRET`. */
const keyFrom = async (secret: string): Promise<CryptoKey> => {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(secret));
  return crypto.subtle.importKey("raw", digest, "AES-GCM", false, ["encrypt", "decrypt"]);
};

/** Encrypts text with AES-GCM. A fresh random IV is stored in front of the ciphertext. */
export async function seal(secret: string, plaintext: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const data = encoder.encode(plaintext);
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await keyFrom(secret),
    data,
  );
  return toBase64Url(new Uint8Array([...iv, ...new Uint8Array(encrypted)]));
}

/** Decrypts `seal`'s output. Returns null for anything tampered with, malformed or from another secret. */
export async function open(secret: string, sealed: string): Promise<string | null> {
  try {
    const bytes = fromBase64Url(sealed);
    const iv = bytes.slice(0, IV_BYTES);
    const data = bytes.slice(IV_BYTES);
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, await keyFrom(secret), data);
    return new TextDecoder().decode(plain);
  } catch {
    return null;
  }
}
