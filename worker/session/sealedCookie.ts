import type { z } from "zod";
import type { WorkerEnv } from "../env";
import { parseJson } from "../json";
import { open, seal } from "./cookieCrypto";
import { readCookie, setCookie } from "./cookies";

/** Reads an encrypted cookie and checks its contents against the schema. Null if absent or invalid. */
export async function readSealed<T>(
  request: Request,
  env: WorkerEnv,
  name: string,
  schema: z.ZodType<T>,
): Promise<T | null> {
  const sealed = readCookie(request, name);
  const plain = sealed && (await open(env.SESSION_SECRET, sealed));
  return plain ? (schema.safeParse(parseJson(plain)).data ?? null) : null;
}

/** A `Set-Cookie` header value holding the data encrypted, so the browser cannot read or change it. */
export async function sealedCookie(
  env: WorkerEnv,
  name: string,
  data: unknown,
  maxAgeSeconds: number,
): Promise<string> {
  return setCookie(name, await seal(env.SESSION_SECRET, JSON.stringify(data)), maxAgeSeconds);
}
