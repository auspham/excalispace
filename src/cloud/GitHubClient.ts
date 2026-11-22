import type { z } from "zod";
import { NetworkError } from "../sync/RemoteStore";
import type { TokenSource } from "./authClient";

const API = "https://api.github.com";

/** GitHub answered with an error status. `status` lets callers tell a missing file from a real failure. */
export class GitHubError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export interface RequestOptions {
  method?: string;
  body?: unknown;
  /** The `Accept` header. `raw` gets a file's plain text. */
  accept?: string;
  headers?: Record<string, string>;
}

/**
 * Calls GitHub's API from the browser with the signed-in user's token. A token GitHub rejects is
 * replaced once and the call repeated. A call that cannot reach GitHub becomes a `NetworkError`.
 */
export class GitHubClient {
  constructor(
    private readonly tokens: TokenSource,
    private readonly fetchFn: typeof fetch = (...args) => fetch(...args),
  ) {}

  /** Sends a request and returns the response whatever its status, so callers can handle 404 and 304. */
  async send(path: string, options: RequestOptions = {}): Promise<Response> {
    const response = await this.attempt(path, options);
    if (response.status !== 401) return response;
    this.tokens.invalidate();
    return this.attempt(path, options);
  }

  /** Sends a request, checks the answer against the schema, and throws `GitHubError` on a bad status. */
  async json<T>(path: string, schema: z.ZodType<T>, options: RequestOptions = {}): Promise<T> {
    const response = await this.send(path, options);
    if (!response.ok) throw await errorFrom(response, path);
    return schema.parse(await response.json());
  }

  private async attempt(path: string, options: RequestOptions): Promise<Response> {
    const { accessToken } = await this.tokens.get();
    const headers: Record<string, string> = {
      Authorization: `Bearer ${accessToken}`,
      Accept: options.accept ?? "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...options.headers,
    };
    if (options.body !== undefined) headers["Content-Type"] = "application/json";
    return this.fetchFn(`${API}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    }).catch(() => {
      throw new NetworkError("Could not reach GitHub");
    });
  }
}

/** An error carrying GitHub's own message when there is one. */
export async function errorFrom(response: Response, path: string): Promise<GitHubError> {
  const body = (await response.json().catch(() => null)) as { message?: string } | null;
  return new GitHubError(
    response.status,
    `GitHub ${response.status} on ${path}: ${body?.message ?? "request failed"}`,
  );
}
