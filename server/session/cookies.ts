/** Cookies are only sent to the auth routes, which keeps them out of every other request. */
const COOKIE_PATH = "/api/auth";

/** The value of a request cookie, or null. */
export const readCookie = (request: Request, name: string): string | null => {
  for (const part of (request.headers.get("Cookie") ?? "").split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === name) return value.join("=");
  }
  return null;
};

/** A `Set-Cookie` header value: HttpOnly so scripts cannot read it, Secure, and SameSite=Lax. */
export const setCookie = (name: string, value: string, maxAgeSeconds: number): string =>
  `${name}=${value}; Max-Age=${maxAgeSeconds}; Path=${COOKIE_PATH}; HttpOnly; Secure; SameSite=Lax`;

/** A `Set-Cookie` header value that removes the cookie. */
export const clearCookie = (name: string): string => setCookie(name, "", 0);
