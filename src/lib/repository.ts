import { openDB, type IDBPDatabase } from "idb";
import type { Issue } from "./issues";

export interface Batch {
  put: Issue[];
  remove: string[];
}

/** The only thing the store knows about storage. A server version could replace it without UI changes. */
export interface Repository {
  /** Raw records. The store validates them, because old or damaged data may be on disk. */
  load(): Promise<unknown[]>;
  /** All or nothing. */
  write(batch: Batch): Promise<void>;
  /** Calls back when another tab has saved something. Returns a stop function. */
  subscribe(onChange: (batch: Batch) => void): () => void;
}

const STORE = "issues";

export function indexedDbRepository(name = "mini-board"): Repository {
  let connection: Promise<IDBPDatabase> | undefined;
  let channel: BroadcastChannel | undefined;

  // Opened on first use, so importing this file on the server is safe.
  const open = () => {
    connection ??= openDB(name, 1, {
      upgrade(db, oldVersion) {
        // Migrations: add `if (oldVersion < 2)` and so on. Never edit an old step.
        if (oldVersion < 1) db.createObjectStore(STORE, { keyPath: "id" });
      },
      terminated() {
        connection = undefined;
      },
    }).catch((error: unknown) => {
      connection = undefined; // Let the next attempt open it again.
      throw error;
    });
    return connection;
  };
  const tabs = () => (channel ??= new BroadcastChannel(name));

  return {
    load: async () => (await open()).getAll(STORE),
    async write(batch) {
      const tx = (await open()).transaction(STORE, "readwrite");
      await Promise.all([
        ...batch.put.map((issue) => tx.store.put(issue)),
        ...batch.remove.map((id) => tx.store.delete(id)),
        tx.done,
      ]);
      tabs().postMessage(batch);
    },
    subscribe(onChange) {
      const listener = (event: MessageEvent<Batch>) => onChange(event.data);
      const source = tabs();
      source.addEventListener("message", listener);
      return () => source.removeEventListener("message", listener);
    },
  };
}
