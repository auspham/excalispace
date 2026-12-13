import {
  HeadMovedError,
  NetworkError,
  SessionEndedError,
  type CommitChange,
  type RemoteStore,
} from "../../src/sync/RemoteStore";

/** A git-like remote in memory: every commit is a full snapshot of files. */
export class MemoryRemote implements RemoteStore {
  head: string | null = null;
  readonly commits = new Map<string, Map<string, string>>();
  /** Runs just before a commit is checked, so a test can make another device commit first. */
  beforeCommit: (() => Promise<void>) | null = null;
  offline = false;
  sessionEnded = false;
  commitCount = 0;

  async readHead(): Promise<string | null> {
    this.check();
    return this.head;
  }

  async readText(commit: string, path: string): Promise<string | null> {
    this.check();
    return this.commits.get(commit)?.get(path) ?? null;
  }

  async commit(change: CommitChange): Promise<string> {
    this.check();
    const hook = this.beforeCommit;
    this.beforeCommit = null;
    await hook?.();
    if (change.baseCommit !== this.head) throw new HeadMovedError();
    const files = new Map(this.head ? this.commits.get(this.head) : []);
    for (const path of change.deletes) files.delete(path);
    for (const write of change.writes) files.set(write.path, write.content);
    const id = `commit-${++this.commitCount}`;
    this.commits.set(id, files);
    this.head = id;
    return id;
  }

  files(): Map<string, string> {
    return this.head ? (this.commits.get(this.head) as Map<string, string>) : new Map();
  }

  private check(): void {
    if (this.offline) throw new NetworkError("offline");
    if (this.sessionEnded) throw new SessionEndedError("signed out");
  }
}
