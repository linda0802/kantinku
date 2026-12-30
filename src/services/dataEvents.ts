import { useEffect, useState } from 'react';

const listeners = new Set<() => void>();

export function emitDataChange(): void {
  listeners.forEach((fn) => fn());
}

export function useDataVersion(): number {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    listeners.add(bump);
    return () => {
      listeners.delete(bump);
    };
  }, []);
  return version;
}
