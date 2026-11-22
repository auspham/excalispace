/** A JSON response. */
export const json = (body: unknown, status = 200, cookies: readonly string[] = []): Response => {
  const headers = new Headers({ "Content-Type": "application/json", "Cache-Control": "no-store" });
  for (const cookie of cookies) headers.append("Set-Cookie", cookie);
  return new Response(JSON.stringify(body), { status, headers });
};

/** A JSON error with a stable `code` the client can switch on. */
export const failure = (code: string, status: number, cookies: readonly string[] = []): Response =>
  json({ code }, status, cookies);

/** A redirect that can also set cookies. */
export const redirect = (location: string, cookies: readonly string[] = []): Response => {
  const headers = new Headers({ Location: location, "Cache-Control": "no-store" });
  for (const cookie of cookies) headers.append("Set-Cookie", cookie);
  return new Response(null, { status: 302, headers });
};

/**
 * Whether a request came from this site's own pages. Browsers always send `Origin` on POST, so a
 * missing or different one is refused. This backs up the cookie's SameSite setting.
 */
export const isSameOrigin = (request: Request): boolean =>
  request.headers.get("Origin") === new URL(request.url).origin;
