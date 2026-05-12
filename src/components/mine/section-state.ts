import type { AutoSaveState } from "@/hooks/useAutoSaveField";

const PRIORITY: AutoSaveState[] = ["error", "retrying", "saving", "dirty", "saved", "idle"];

export function pickSectionState(states: AutoSaveState[]): AutoSaveState {
  for (const level of PRIORITY) {
    if (states.includes(level)) {
      return level;
    }
  }
  return "idle";
}
