import { useEffect, useState } from 'react';

/** Persist UI preferences without preventing the app from working in private mode. */
export function useStoredState<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = window.localStorage.getItem(key);
      if (saved !== null) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(fallback)) {
          if (Array.isArray(parsed) && parsed.every((item) => typeof item === 'string' || typeof item === 'number')) return parsed as T;
        } else if (typeof parsed === typeof fallback && parsed !== null) {
          return parsed as T;
        }
      }
    } catch {
      // The UI also works when storage is unavailable or contains invalid JSON.
    }
    return fallback;
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage is optional; never interrupt the current interaction.
    }
  }, [key, value]);

  return [value, setValue] as const;
}
