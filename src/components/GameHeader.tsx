"use client";

import { CountdownTimer } from "./CountdownTimer";

interface GameHeaderProps {
  roundNumber: number;
  totalRounds: number;
  totalScore: number;
  /** ISO timestamp for countdown start */
  timerStartedAt?: string;
  /** Timer duration in seconds */
  timerDuration?: number;
  onTimerExpired?: () => void;
  /** Multiplayer: opponent status */
  opponentGuessed?: boolean;
}

/**
 * Top bar showing round progress, score, and optional timer during gameplay.
 */
export function GameHeader({
  roundNumber,
  totalRounds,
  totalScore,
  timerStartedAt,
  timerDuration,
  onTimerExpired,
  opponentGuessed,
}: GameHeaderProps) {
  return (
    <div
      className="absolute left-4 top-4 z-10 flex items-center gap-4 rounded-lg px-4 py-2"
      style={{
        background: "rgba(10, 10, 10, 0.85)",
        border: "1px solid var(--color-border)",
        backdropFilter: "blur(8px)",
      }}
    >
      {/* Round indicator */}
      <div className="flex items-center gap-2">
        {Array.from({ length: totalRounds }).map((_, i) => (
          <div
            key={i}
            className="h-2.5 w-2.5 rounded-full transition-colors"
            style={{
              background:
                i < roundNumber - 1
                  ? "var(--color-success)"
                  : i === roundNumber - 1
                    ? "var(--color-primary)"
                    : "var(--color-border)",
            }}
          />
        ))}
      </div>

      <div className="h-5 w-px bg-[var(--color-border)]" />

      <div className="text-sm">
        <span className="text-[var(--color-text-muted)]">Round </span>
        <span className="font-semibold">
          {roundNumber}/{totalRounds}
        </span>
      </div>

      <div className="h-5 w-px bg-[var(--color-border)]" />

      <div className="text-sm">
        <span className="text-[var(--color-text-muted)]">Score </span>
        <span className="font-semibold">{totalScore.toLocaleString()}</span>
      </div>

      {/* Timer */}
      {timerStartedAt && timerDuration && onTimerExpired && (
        <>
          <div className="h-5 w-px bg-[var(--color-border)]" />
          <CountdownTimer
            startedAt={timerStartedAt}
            duration={timerDuration}
            onExpired={onTimerExpired}
          />
        </>
      )}

      {/* Opponent status */}
      {opponentGuessed !== undefined && (
        <>
          <div className="h-5 w-px bg-[var(--color-border)]" />
          <div className="text-xs">
            {opponentGuessed ? (
              <span className="text-[var(--color-success)]">Opponent guessed</span>
            ) : (
              <span className="text-[var(--color-text-muted)]">Opponent guessing...</span>
            )}
          </div>
        </>
      )}
    </div>
  );
}
