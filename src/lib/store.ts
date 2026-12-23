import { createStore } from "zustand/vanilla";
import { apply, changedIds, invert, type Command } from "./commands";
import { issueSchema, type Issue, type Issues } from "./issues";
import type { Batch, Repository } from "./repository";

const HISTORY_LIMIT = 100;

export interface Notice {
  id: number;
  text: string;
  undoable: boolean;
  /** The issues it is about. */
  ids: string[];
}

export interface BoardState {
  issues: Issues;
  ready: boolean;
  /** "failed" means the screen is ahead of the disk. */
  saving: "saved" | "saving" | "failed";
  undoStack: Command[];
  redoStack: Command[];
  /** Last thing that happened, for the status message. */
  notice: Notice | null;
  start(): () => void;
  /** Builds a command from the latest issues and runs it. A null command does nothing. */
  run(build: (issues: Issues) => Command | null): void;
  undo(): void;
  redo(): void;
  retry(): Promise<void>;
  /** Shows a message that is not about a command. */
  say(text: string): void;
  /** Removes the current message, so it does not come back when the view changes. */
  dismiss(): void;
}

/** Drops anything that is not a valid issue: old, damaged, or sent by a tab running another version. */
const readable = (records: unknown[]): Issue[] =>
  records.flatMap((record) => {
    const result = issueSchema.safeParse(record);
    return result.success ? [result.data] : [];
  });

const byId = (list: Issue[]): Issues => Object.fromEntries(list.map((issue) => [issue.id, issue]));

export function createBoardStore(repository: Repository, firstRun: () => Issue[]) {
  /** Ids whose latest version is not on disk yet. */
  const unsaved = new Set<string>();
  let loaded = false;
  let loading: Promise<void> | undefined;
  let writing = false;
  let noticeId = 0;
  const notice = (text: string, about?: Command, undoable = false): Notice => ({
    id: ++noticeId,
    text,
    undoable,
    ids: about ? changedIds(about) : [],
  });

  return createStore<BoardState>()((set, get) => {
    /** Shares one load between callers: React runs effects twice in development. */
    const load = () => (loading ??= readStorage().finally(() => (loading = undefined)));

    async function readStorage() {
      try {
        const records = await repository.load();
        const stored = readable(records);
        const damaged = records.length - stored.length;
        loaded = true;
        // Damaged records stay on disk untouched. Sample issues are only for a truly empty board.
        if (damaged > 0) get().say(`${damaged} saved ${damaged === 1 ? "issue" : "issues"} could not be read`);
        if (records.length > 0) {
          // After a failed start, what is on disk wins over the temporary copy in memory.
          stored.forEach((issue) => unsaved.delete(issue.id));
          const madeWhileOffline = Object.values(get().issues).filter((issue) => unsaved.has(issue.id));
          set({ issues: { ...byId(madeWhileOffline), ...byId(stored) }, ready: true });
        } else {
          if (!get().ready) set({ issues: byId(firstRun()), ready: true });
          Object.keys(get().issues).forEach((id) => unsaved.add(id));
        }
        await flush();
      } catch {
        // Storage is blocked: keep working in memory and say so.
        if (!get().ready) set({ issues: byId(firstRun()), ready: true });
        set({ saving: "failed" });
      }
    }

    /** Writes everything unsaved. One write at a time, so an old version never lands last. */
    async function flush() {
      if (writing) return;
      if (!loaded) return set({ saving: "failed" });
      writing = true;
      set({ saving: "saving" });
      while (unsaved.size > 0) {
        const ids = [...unsaved];
        unsaved.clear();
        const { issues } = get();
        const batch: Batch = {
          put: ids.flatMap((id) => issues[id] ?? []),
          remove: ids.filter((id) => !issues[id]),
        };
        try {
          await repository.write(batch);
        } catch {
          ids.forEach((id) => unsaved.add(id));
          writing = false;
          return set({ saving: "failed" });
        }
      }
      writing = false;
      set({ saving: "saved" });
    }

    function commit(command: Command, change: Partial<BoardState>) {
      set({ issues: apply(get().issues, command), ...change });
      changedIds(command).forEach((id) => unsaved.add(id));
      void flush();
    }

    function receive(batch: Batch) {
      const issues: Record<string, Issue> = { ...get().issues };
      // Our own unsaved edits are newer, so they are kept and written after this.
      for (const issue of readable(batch.put)) if (!unsaved.has(issue.id)) issues[issue.id] = issue;
      for (const id of batch.remove) if (!unsaved.has(id)) delete issues[id];
      set({ issues });
    }

    return {
      issues: {},
      ready: false,
      saving: "saved",
      undoStack: [],
      redoStack: [],
      notice: null,

      start() {
        const stop = repository.subscribe(receive);
        if (!loaded) void load();
        return stop;
      },

      run(build) {
        const command = build(get().issues);
        if (!command) return;
        commit(command, {
          undoStack: [...get().undoStack, command].slice(-HISTORY_LIMIT),
          redoStack: [],
          notice: notice(command.label, command, true),
        });
      },

      undo() {
        const { undoStack, redoStack } = get();
        const command = undoStack.at(-1);
        if (!command) return;
        commit(invert(command), {
          undoStack: undoStack.slice(0, -1),
          redoStack: [...redoStack, command],
          notice: notice(`Undone: ${command.label}`, command),
        });
      },

      redo() {
        const { undoStack, redoStack } = get();
        const command = redoStack.at(-1);
        if (!command) return;
        commit(command, {
          undoStack: [...undoStack, command],
          redoStack: redoStack.slice(0, -1),
          notice: notice(`Redone: ${command.label}`, command, true),
        });
      },

      say: (text) => set({ notice: notice(text) }),
      dismiss: () => set({ notice: null }),
      retry: () => (loaded ? flush() : load()),
    };
  });
}
