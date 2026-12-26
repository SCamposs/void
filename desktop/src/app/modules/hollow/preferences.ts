import { create } from "zustand";
import { readStoredJson, writeStoredJson } from "../../lib/persistence";

const key = "void.hollow.v1";
export type Scope = "all" | "mind" | "fixed" | "off";
export type Tone = "mood" | "violet";
type Options = { scope: Scope; tone: Tone };

const saved = readStoredJson<Partial<Options> | null>(key, null);
export const useHollow = create<Options & { change(update: Partial<Options>): void }>((set, get) => ({
  scope: saved?.scope === "mind" || saved?.scope === "fixed" || saved?.scope === "off" ? saved.scope : "all",
  tone: saved?.tone === "violet" ? "violet" : "mood",
  change(update) {
    const { scope, tone } = get();
    writeStoredJson(key, { scope, tone, ...update });
    set(update);
  },
}));
