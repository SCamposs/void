export type TypingSession = {
  timestamp: string;
  wpm: number;
  accuracy: number;
  correctWords: number;
  incorrectWords: number;
  correctChars: number;
  incorrectChars: number;
  durationSeconds: number;
  language: "pt-BR" | "en";
  mode: string;
};

export type TypingSummary = {
  totalSessions: number;
  bestWpm: number;
  averageWpm: number;
  averageAccuracy: number;
};

export const STORAGE_SCHEMA_VERSION = 3;
export const storageKeys = {
  schema: "void.storage.schema",
  sidebar: "void.app.sidebar.v2",
  typingSessions: "void.typing.sessions.v2",
  mindState: "void.mind.state.v1",
} as const;

const LEGACY_KEYS: Record<string, string> = {
  "void-sidebar-collapsed": storageKeys.sidebar,
  "void-typing-sessions": storageKeys.typingSessions,
};

function isVoidKey(key: string): boolean {
  if (key.startsWith("void-mind:")) return false;
  return key.startsWith("void.") || key.startsWith("void_") || key.startsWith("void-");
}

export function initializeStorage(): void {
  try {
    for (const [legacy, current] of Object.entries(LEGACY_KEYS)) {
      if (localStorage.getItem(current) === null) {
        const value = localStorage.getItem(legacy);
        if (value !== null) localStorage.setItem(current, value);
      }
    }
    localStorage.setItem(storageKeys.schema, String(STORAGE_SCHEMA_VERSION));
  } catch {
    // The app remains usable in restricted WebViews where storage is unavailable.
  }
}

export function readStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStoredJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage failures should not interrupt the active module.
  }
}

export type VoidDataBackup = {
  format: "void-local-backup";
  schemaVersion: number;
  exportedAt: string;
  data: Record<string, string>;
};

export function exportAppData(): string {
  initializeStorage();
  const data: Record<string, string> = {};
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (!key || !isVoidKey(key)) continue;
    const value = localStorage.getItem(key);
    if (value !== null) data[key] = value;
  }
  const backup: VoidDataBackup = {
    format: "void-local-backup",
    schemaVersion: STORAGE_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data,
  };
  return JSON.stringify(backup, null, 2);
}

function applyStorageChanges(entries: [string, string | null][]): void {
  const changes = entries.map(([key, value]) => ({ key, value, previous: localStorage.getItem(key) }))
    .filter(({ value, previous }) => value !== previous);
  const write = (key: string, value: string | null) => {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  };
  let applied = 0;
  try {
    for (const { key, value } of changes) {
      write(key, value);
      applied++;
    }
  } catch {
    // Undo in reverse so each step restores a previously valid storage size.
    let restored = true;
    for (let i = applied - 1; i >= 0; i--) {
      const { key, previous } = changes[i];
      try { write(key, previous); }
      catch { restored = false; }
    }
    throw new Error(restored
      ? "Could not update local data. Previous values were kept. Check available storage and try again."
      : "Some local data could not be restored. Check available storage before retrying.");
  }
}

export function importAppData(raw: string): number {
  const parsed = JSON.parse(raw) as Partial<VoidDataBackup>;
  if (
    !parsed || parsed.format !== "void-local-backup" ||
    !parsed.data ||
    typeof parsed.data !== "object" ||
    Array.isArray(parsed.data)
  ) {
    throw new Error("This file is not a VOID data backup.");
  }
  const entries = Object.entries(parsed.data);
  if (entries.some(([key, value]) => !isVoidKey(key) || typeof value !== "string")) {
    throw new Error("The backup contains unsupported data.");
  }
  applyStorageChanges(entries);
  initializeStorage();
  return entries.length;
}

export function resetAppData(): number {
  const keys: string[] = [];
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (key && isVoidKey(key)) keys.push(key);
  }
  applyStorageChanges(keys.map((key) => [key, null]));
  initializeStorage();
  return keys.length;
}

initializeStorage();

export const typingRepo = {
  all(): TypingSession[] {
    const sessions = readStoredJson<unknown>(storageKeys.typingSessions, []);
    if (!Array.isArray(sessions)) return [];
    return sessions.filter((session): session is TypingSession => {
      if (!session || typeof session !== "object") return false;
      const value = session as Partial<TypingSession>;
      return typeof value.timestamp === "string" &&
        Number.isFinite(value.wpm) &&
        Number.isFinite(value.accuracy);
    });
  },
  save(session: TypingSession): void {
    const list = this.all();
    list.unshift(session);
    writeStoredJson(storageKeys.typingSessions, list.slice(0, 250));
  },
  reset(): void {
    writeStoredJson(storageKeys.typingSessions, []);
  },
  summary(): TypingSummary {
    const sessions = this.all();
    if (sessions.length === 0) return { totalSessions: 0, bestWpm: 0, averageWpm: 0, averageAccuracy: 0 };
    const total = sessions.length;
    const bestWpm = Math.max(...sessions.map((session) => session.wpm));
    const averageWpm = sessions.reduce((sum, session) => sum + session.wpm, 0) / total;
    const averageAccuracy = sessions.reduce((sum, session) => sum + session.accuracy, 0) / total;
    return {
      totalSessions: total,
      bestWpm: Number(bestWpm.toFixed(2)),
      averageWpm: Number(averageWpm.toFixed(2)),
      averageAccuracy: Number(averageAccuracy.toFixed(2)),
    };
  },
};
