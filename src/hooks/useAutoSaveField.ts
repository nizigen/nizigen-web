"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type AutoSaveState = "idle" | "dirty" | "saving" | "saved" | "error" | "retrying";

type SaveResult = {
  ok: boolean;
  message?: string;
};

export async function runSaveWithSingleRetry<T>(
  onSave: (value: T) => Promise<SaveResult>,
  value: T
): Promise<{ ok: true; retried: boolean } | { ok: false; retried: boolean; message: string }> {
  try {
    const first = await onSave(value);
    if (first.ok) {
      return { ok: true, retried: false };
    }
  } catch {
    // retry once below
  }

  try {
    const second = await onSave(value);
    if (second.ok) {
      return { ok: true, retried: true };
    }
    return { ok: false, retried: true, message: second.message ?? "保存失败" };
  } catch {
    return { ok: false, retried: true, message: "网络错误" };
  }
}

type AutoSaveFieldOptions<T> = {
  serverValue: T;
  onSave: (value: T) => Promise<SaveResult>;
  debounceMs?: number;
  isEqual?: (left: T, right: T) => boolean;
};

export type AutoSaveFieldReturn<T> = {
  value: T;
  setValue: (next: T) => void;
  state: AutoSaveState;
  errorMessage: string | null;
  flush: () => void;
  reset: () => void;
};

const RETRY_DELAY_MS = 200;
const SAVED_BADGE_MS = 2000;

export function useAutoSaveField<T>({
  serverValue,
  onSave,
  debounceMs = 800,
  isEqual = Object.is
}: AutoSaveFieldOptions<T>): AutoSaveFieldReturn<T> {
  const [value, setValueState] = useState<T>(serverValue);
  const [state, setState] = useState<AutoSaveState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedBadgeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingValueRef = useRef<T | null>(null);
  const serverValueRef = useRef(serverValue);
  const requestIdRef = useRef(0);

  const clearDebounceTimer = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  }, []);

  const clearSavedBadgeTimer = useCallback(() => {
    if (savedBadgeTimerRef.current) {
      clearTimeout(savedBadgeTimerRef.current);
      savedBadgeTimerRef.current = null;
    }
  }, []);

  const markSaved = useCallback(() => {
    setState("saved");
    clearSavedBadgeTimer();
    savedBadgeTimerRef.current = setTimeout(() => {
      setState("idle");
    }, SAVED_BADGE_MS);
  }, [clearSavedBadgeTimer]);

  const doSave = useCallback(
    async (nextValue: T, attempt = 0): Promise<void> => {
      const requestId = ++requestIdRef.current;
      setState(attempt === 0 ? "saving" : "retrying");
      setErrorMessage(null);
      try {
        const result = await onSave(nextValue);
        if (requestId !== requestIdRef.current) {
          return;
        }
        if (!result.ok) {
          if (attempt === 0) {
            setState("retrying");
            setTimeout(() => {
              void doSave(nextValue, 1);
            }, RETRY_DELAY_MS);
            return;
          }
          setState("error");
          setErrorMessage(result.message ?? "保存失败");
          return;
        }
        pendingValueRef.current = null;
        serverValueRef.current = nextValue;
        setValueState(nextValue);
        markSaved();
      } catch {
        if (requestId !== requestIdRef.current) {
          return;
        }
        if (attempt === 0) {
          setState("retrying");
          setTimeout(() => {
            void doSave(nextValue, 1);
          }, RETRY_DELAY_MS);
          return;
        }
        setState("error");
        setErrorMessage("网络错误");
      }
    },
    [markSaved, onSave]
  );

  const scheduleSave = useCallback(
    (nextValue: T) => {
      clearDebounceTimer();
      pendingValueRef.current = nextValue;
      debounceTimerRef.current = setTimeout(() => {
        void doSave(nextValue);
      }, debounceMs);
    },
    [clearDebounceTimer, debounceMs, doSave]
  );

  const setValue = useCallback(
    (next: T) => {
      setValueState(next);
      setState("dirty");
      setErrorMessage(null);
      scheduleSave(next);
    },
    [scheduleSave]
  );

  const flush = useCallback(() => {
    clearDebounceTimer();
    if (pendingValueRef.current === null) {
      return;
    }
    if (isEqual(pendingValueRef.current, serverValueRef.current)) {
      pendingValueRef.current = null;
      setState("idle");
      return;
    }
    void doSave(pendingValueRef.current);
  }, [clearDebounceTimer, doSave, isEqual]);

  const reset = useCallback(() => {
    clearDebounceTimer();
    clearSavedBadgeTimer();
    pendingValueRef.current = null;
    setValueState(serverValueRef.current);
    setState("idle");
    setErrorMessage(null);
  }, [clearDebounceTimer, clearSavedBadgeTimer]);

  useEffect(() => {
    if (isEqual(serverValueRef.current, serverValue)) {
      return;
    }
    serverValueRef.current = serverValue;
    if (state === "idle") {
      setValueState((current) => (isEqual(current, serverValue) ? current : serverValue));
    }
  }, [isEqual, serverValue, state]);

  useEffect(() => {
    return () => {
      clearDebounceTimer();
      clearSavedBadgeTimer();
    };
  }, [clearDebounceTimer, clearSavedBadgeTimer]);

  return { value, setValue, state, errorMessage, flush, reset };
}
