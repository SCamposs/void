import { create } from "zustand";
import { readStoredJson, writeStoredJson } from "../../lib/persistence";

const key = "void.hollow.v1";
export type Scope = "all" | "mind" | "fixed" | "off";
export type Tone = "mood" | "violet";
type Options = { scope: Scope; tone: Tone; invitations:boolean; learning:boolean; bonding:boolean };

const saved = readStoredJson<Partial<Options> | null>(key, null);
export const useHollow = create<Options & { change(update: Partial<Options>): void }>((set, get) => ({
  bonding:saved?.bonding!==false,
  learning:saved?.learning!==false,
  invitations:saved?.invitations!==false,
  scope: saved?.scope === "mind" || saved?.scope === "fixed" || saved?.scope === "off" ? saved.scope : "all",
  tone: saved?.tone === "violet" ? "violet" : "mood",
  change(update) {
    const { scope, tone, invitations, learning, bonding } = get();
    writeStoredJson(key, { scope, tone, invitations, learning, bonding, ...update });
    set(update);
  },
}));
