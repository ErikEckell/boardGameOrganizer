import { useEffect, useState } from 'react';

const TYPING_PAUSE_MILLISECONDS = 400;

/** Follows a value only after it stops changing, to avoid one request per letter. */
export function useDebouncedValue<Value>(value: Value, delay = TYPING_PAUSE_MILLISECONDS): Value {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
}
