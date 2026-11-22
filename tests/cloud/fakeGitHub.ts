/** A small model of GitHub's repo API: just the endpoints the sync code uses, over an in-memory git store. */
export class FakeGitHub {
  head: string | null = null;
  readonly commits = new Map<string, { tree: string; parent: string | null }>();
  readonly trees = new Map<string, Map<string, string>>();
  readonly calls: string[] = [];
  offline = false;
  rejectTokensOnce = 0;
  private counter = 0;

  fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    if (this.offline) throw new TypeError("Failed to fetch");
    const url = new URL(String(input));
    const method = init?.method ?? "GET";
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    const headers = new Headers(init?.headers);
    this.calls.push(`${method} ${url.pathname}${url.search}`);
    if (this.rejectTokensOnce > 0) {
      this.rejectTokensOnce -= 1;
      return json({ message: "Bad credentials" }, 401);
    }
    return this.route(method, url, body, headers);
  };

  files(): Map<string, string> {
    const commit = this.head ? this.commits.get(this.head) : undefined;
    return commit ? (this.trees.get(commit.tree) as Map<string, string>) : new Map();
  }

  private route(method: string, url: URL, body: unknown, headers: Headers): Response {
    const path = url.pathname.replace(/^\/repos\/[^/]+\/[^/]+/, "");
    if (path === "") return json({ default_branch: "main" });
    if (path.startsWith("/git/ref/heads/")) return this.ref(headers);
    if (path === "/contents/") return this.listing();
    if (path.startsWith("/contents/"))
      return method === "PUT"
        ? this.firstCommit(path, body as { content: string })
        : this.read(path, url);
    if (path.startsWith("/git/commits/"))
      return json({ tree: { sha: this.commits.get(path.split("/").pop()!)!.tree } });
    if (path.startsWith("/git/trees/")) return this.listTree(path);
    if (path === "/git/trees")
      return this.createTree(body as Parameters<FakeGitHub["createTree"]>[0]);
    if (path === "/git/commits")
      return this.createCommit(body as Parameters<FakeGitHub["createCommit"]>[0]);
    if (path.startsWith("/git/refs/heads/"))
      return this.moveRef(body as Parameters<FakeGitHub["moveRef"]>[0]);
    return json({ message: "Not Found" }, 404);
  }

  private ref(headers: Headers): Response {
    if (!this.head) return json({ message: "Not Found" }, 404);
    if (headers.get("If-None-Match") === `"${this.head}"`)
      return new Response(null, { status: 304 });
    return json({ object: { sha: this.head } }, 200, { ETag: `"${this.head}"` });
  }

  private read(path: string, url: URL): Response {
    const commit = this.commits.get(url.searchParams.get("ref") ?? "");
    const text =
      commit &&
      this.trees.get(commit.tree)?.get(decodeURIComponent(path.slice("/contents/".length)));
    return text === undefined || text === null
      ? json({ message: "Not Found" }, 404)
      : new Response(text);
  }

  private listing(): Response {
    if (!this.head) return json({ message: "This repository is empty." }, 404);
    const names = [...new Set([...this.files().keys()].map((file) => file.split("/")[0]))];
    return json(names.map((name) => ({ name })));
  }

  private firstCommit(path: string, body: { content: string }): Response {
    if (this.head) return json({ message: "sha wasn't supplied" }, 422);
    const tree = this.addTree(
      new Map([[decodeURIComponent(path.slice("/contents/".length)), atob(body.content)]]),
    );
    this.head = this.addCommit(tree, null);
    return json({ commit: { sha: this.head } }, 201);
  }

  private listTree(path: string): Response {
    const files = this.trees.get(path.split("/").pop()!)!;
    return json({ tree: [...files.keys()].map((file) => ({ path: file })), truncated: false });
  }

  private createTree(body: {
    base_tree: string;
    tree: { path: string; content?: string; sha?: null }[];
  }): Response {
    const files = new Map(this.trees.get(body.base_tree));
    for (const entry of body.tree) {
      if (entry.sha === null && !files.has(entry.path))
        return json({ message: "GitRPC::BadObjectState" }, 422);
      if (entry.sha === null) files.delete(entry.path);
      else files.set(entry.path, entry.content ?? "");
    }
    return json({ sha: this.addTree(files) }, 201);
  }

  private createCommit(body: { tree: string; parents: string[] }): Response {
    return json({ sha: this.addCommit(body.tree, body.parents[0] ?? null) }, 201);
  }

  private moveRef(body: { sha: string; force: boolean }): Response {
    if (this.commits.get(body.sha)?.parent !== this.head)
      return json({ message: "Update is not a fast forward" }, 422);
    this.head = body.sha;
    return json({ object: { sha: body.sha } });
  }

  private addTree(files: Map<string, string>): string {
    const sha = `tree-${++this.counter}`;
    this.trees.set(sha, files);
    return sha;
  }

  private addCommit(tree: string, parent: string | null): string {
    const sha = `commit-${++this.counter}`;
    this.commits.set(sha, { tree, parent });
    return sha;
  }
}

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers });
