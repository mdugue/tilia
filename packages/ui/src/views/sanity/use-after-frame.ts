import { useEffect, useState } from "react";

/**
 * What `compute` gives, worked out after the current frame, so a large tree
 * never blocks the view from appearing. The previous result stays meanwhile
 * and `pending` says so. `compute` must be referentially stable (memoised).
 */
export const useAfterFrame = <Result>(
  compute: () => Result
): { result: Result | null; pending: boolean } => {
  const [done, setDone] = useState<{
    compute: () => Result;
    result: Result;
  } | null>(null);
  useEffect(() => {
    const handle = setTimeout(() => {
      setDone({ compute, result: compute() });
    }, 0);
    return () => {
      clearTimeout(handle);
    };
  }, [compute]);
  return { pending: done?.compute !== compute, result: done?.result ?? null };
};
