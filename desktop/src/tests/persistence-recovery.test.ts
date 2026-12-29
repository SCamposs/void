import { afterEach, expect, it, vi } from "vitest";
import { exportAppData, importAppData, resetAppData, storageKeys } from "../app/lib/persistence";

afterEach(() => vi.unstubAllGlobals());

function fixture() {
  const data = new Map([[storageKeys.sidebar as string, "false"], ["void-mind:state", "private"], ["void.test", "old"]]);
  vi.stubGlobal("localStorage", {
    get length() { return data.size; },
    key: (index: number) => [...data.keys()][index],
    getItem: (key: string) => data.get(key) ?? null,
    setItem(key: string, value: string) {
      if (key === "void.full") throw new Error("Quota exceeded");
      data.set(key, value);
    },
    removeItem: (key: string) => data.delete(key)
  });
  return data;
}

const backup = (data: Record<string, string>) => JSON.stringify({ format: "void-local-backup", data });

it("restores overwritten entries and removes new ones after a quota failure", () => {
  const data = fixture();
  const before = new Map(data);
  expect(() => importAppData(backup({
    [storageKeys.sidebar]: "true", "void.new": "added", "void.test": "changed", "void.full": "overflow"
  }))).toThrow("Previous values were kept");
  expect(data).toEqual(before);
});

it("keeps standalone Mind data separate from app export, import and reset", () => {
  const data = fixture();
  expect(JSON.parse(exportAppData()).data).not.toHaveProperty("void-mind:state");
  expect(() => importAppData(backup({ "void-mind:state": "changed" }))).toThrow("unsupported");
  resetAppData();
  expect(data.get("void-mind:state")).toBe("private");
  expect(data.has("void.test")).toBe(false);
});
