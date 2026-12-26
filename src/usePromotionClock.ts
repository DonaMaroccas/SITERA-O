import { useEffect, useState } from "react";
import type { Promotion } from "./catalog";

export function usePromotionClock(offers: Pick<Promotion, "start" | "end">[]) {
  const [now, refresh] = useState(Date.now);
  useEffect(() => {
    if (!offers.length) return;
    if (Date.now() - now > 1000) {
      refresh(Date.now());
      return;
    }
    const sync = () => refresh(Date.now());
    const next = Math.min(
      ...offers.flatMap((o) => [o.start, o.end]).filter((t) => t > now),
    );
    const timer = window.setTimeout(
      sync,
      Math.min(60000, Math.max(0, next - Date.now())),
    );
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("focus", sync);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("focus", sync);
    };
  }, [offers, now]);
  return [now, refresh] as const;
}
