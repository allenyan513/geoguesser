"use client";

import { formatDistance } from "@/lib/scoring";

interface RoundResultProps {
  distanceKm: number;
  score: number;
  totalScore: number;
  roundNumber: number;
  totalRounds: number;
  isLastRound: boolean;
  onNext: () => void;
}

/**
 * Overlay showing the result after each guess.
 */
export function RoundResult({
  distanceKm,
  score,
  totalScore,
  roundNumber,
  totalRounds,
  isLastRound,
  onNext,
}: RoundResultProps) {
  const scorePercent = (score / 5000) * 100;
  const barColor =
    scorePercent >= 80
      ? "var(--color-success)"
      : scorePercent >= 40
        ? "var(--color-warning)"
        : "var(--color-danger)";

  return (
    <div className="absolute left-4 top-4 z-20 w-80 rounded-xl p-5"
      style={{
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
      }}
    >
      <div className="mb-3 text-sm text-[var(--color-text-muted)]">
        Round {roundNumber} of {totalRounds}
      </div>

      <div className="mb-1 text-3xl font-bold">{score.toLocaleString()}</div>
      <div className="mb-4 text-sm text-[var(--color-text-muted)]">
        points — {formatDistance(distanceKm)} away
      </div>

      {/* Score bar */}
      <div className="mb-4 h-2 overflow-hidden rounded-full bg-[var(--color-border)]">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${scorePercent}%`, background: barColor }}
        />
      </div>

      <div className="mb-4 flex justify-between text-sm">
        <span className="text-[var(--color-text-muted)]">Total</span>
        <span className="font-semibold">{totalScore.toLocaleString()} pts</span>
      </div>

      <button
        onClick={onNext}
        className="w-full rounded-lg px-4 py-3 font-bold text-white transition-colors"
        style={{ background: "var(--color-primary)" }}
        onMouseOver={(e) =>
          (e.currentTarget.style.background = "var(--color-primary-hover)")
        }
        onMouseOut={(e) =>
          (e.currentTarget.style.background = "var(--color-primary)")
        }
      >
        {isLastRound ? "VIEW RESULTS" : "NEXT ROUND"}
      </button>
    </div>
  );
}
