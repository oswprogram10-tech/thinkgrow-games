import { useEffect, useState } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

// True while the system asks for less motion; follows changes.
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => (typeof matchMedia === 'function' ? matchMedia(QUERY).matches : false));
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const mq = matchMedia(QUERY);
    const onChange = () => setReduced(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}
