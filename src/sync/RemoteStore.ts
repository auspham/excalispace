/** A file to write in a commit. */
export interface FileWrite {
  path: string;
  content: string;
}

/** Everything one commit changes. `baseCommit` is null when the repo has no commits yet. */
export interface CommitChange {
  baseCommit: string | null;
  message: string;
  writes: FileWrite[];
  deletes: string[];
}

/** The remote moved on since it was read, so the change must be merged again before it is uploaded. */
export class HeadMovedError extends Error {
  constructor() {
    super("The remote changed while syncing");
  }
}

/** A request could not reach the remote at all, which usually means the device is offline. */
export class NetworkError extends Error {}

/** The user's session ended, so syncing cannot go on until they sign in again. */
export class SessionEndedError extends Error {}

/**
 * Where the library is kept remotely: a git repo, seen as files at a commit. Keeping the sync engine
 * to this small interface is what lets tests use memory and another backend be added later.
 */
export interface RemoteStore {
  /** The latest commit, or null when the repo is empty. */
  readHead(): Promise<string | null>;
  /** A file's text at a commit, or null if it does not exist. */
  readText(commit: string, path: string): Promise<string | null>;
  /** Makes one commit on top of `baseCommit` and returns it. Throws `HeadMovedError` if the head moved. */
  commit(change: CommitChange): Promise<string>;
}
