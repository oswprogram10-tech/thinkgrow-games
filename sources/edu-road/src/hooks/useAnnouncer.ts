import { useCallback, useEffect, useRef, useState } from 'react';

const MIN_GAP_MS = 1000;
const MIN_DELAY_MS = 150;

// Text for a polite live region: at most one message per second, the latest one wins.
export function useAnnouncer() {
  const [message, setMessage] = useState('');
  const pendingRef = useRef<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const lastRef = useRef(0);
  const flipRef = useRef(false);

  const announce = useCallback((text: string) => {
    pendingRef.current = text;
    if (timerRef.current !== null) return;
    const wait = Math.max(MIN_DELAY_MS, lastRef.current + MIN_GAP_MS - Date.now());
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      lastRef.current = Date.now();
      const next = pendingRef.current;
      pendingRef.current = null;
      if (next === null) return;
      // A trailing no-break space makes a repeated message count as a change.
      flipRef.current = !flipRef.current;
      setMessage(flipRef.current ? next : `${next} `);
    }, wait);
  }, []);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
  }, []);

  return { message, announce };
}
