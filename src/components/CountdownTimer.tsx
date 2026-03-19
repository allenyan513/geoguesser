"use client";

import { useEffect, useState, useRef } from "react";

interface CountdownTimerProps {
  /** ISO timestamp of when the round started */
  startedAt: string;
  /** Duration in seconds */
  duration: number;
  /** Called when timer expires */
  onExpired: () => void;
}

/**
 * Countdown timer that syncs with a server timestamp.
 */
export function CountdownTimer({ startedAt, duration, onExpired }: CountdownTimerProps) {
  const [remaining, setRemaining] = useState(duration);
  const expiredRef = useRef(false);

  useEffect(() => {
    expiredRef.current = false;

    const update = () => {
      const elapsed = (Date.now() - new Date(startedAt).getTime()) / 1000;
      const left = Math.max(0, duration - elapsed);
      setRemaining(left);

      if (left <= 0 && !expiredRef.current) {
        expiredRef.current = true;
        onExpired();
      }
    };

    update();
    const interval = setInterval(update, 100);
    return () => clearInterval(interval);
  }, [startedAt, duration, onExpired]);

  const seconds = Math.ceil(remaining);
  const progress = remaining / duration;
  const isUrgent = remaining <= 3;

  return (
    <div className="flex items-center gap-2">
      {/* Circular progress */}
      <div className="relative h-8 w-8">
        <svg className="h-8 w-8 -rotate-90" viewBox="0 0 32 32">
          <circle
            cx="16" cy="16" r="14"
            fill="none"
            stroke="var(--color-border)"
            strokeWidth="3"
          />
          <circle
            cx="16" cy="16" r="14"
            fill="none"
            stroke={isUrgent ? "var(--color-danger)" : "var(--color-primary)"}
            strokeWidth="3"
            strokeDasharray={`${progress * 88} 88`}
            strokeLinecap="round"
            className="transition-all duration-100"
          />
        </svg>
      </div>
      <span
        className={`text-sm font-bold tabular-nums ${isUrgent ? "text-[var(--color-danger)]" : ""}`}
      >
        {seconds}s
      </span>
    </div>
  );
}
