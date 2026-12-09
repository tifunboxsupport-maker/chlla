import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Debounces a rapidly changing value (e.g., search input or filter object)
 * so API calls only fire after the user pauses typing for `delay` ms.
 */
export function useDebouncedValue(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(value);
    }, delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

/**
 * Throttles a callback (e.g., Refresh / Search submit / Load more)
 * so rapid repeated clicks cannot fire duplicate API calls within `wait` ms.
 */
export function useThrottledCallback(callback, wait = 800) {
  const lastRunRef = useRef(0);
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  return useCallback(
    (...args) => {
      const now = Date.now();
      if (now - lastRunRef.current < wait) {
        return;
      }
      lastRunRef.current = now;
      return callbackRef.current(...args);
    },
    [wait]
  );
}
