"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { formatDistance } from "@/lib/scoring";

interface PlayerScore {
  roomPlayerId: string;
  seatIndex: number;
  totalScore: number;
}

interface RoundGuess {
  roomPlayerId: string;
  guessLat: number | null;
  guessLng: number | null;
  distanceKm: number | null;
  score: number;
  timedOut: boolean;
}

interface RoundData {
  roundNumber: number;
  panoId: string;
  actualLat: number;
  actualLng: number;
  guesses: RoundGuess[];
}

interface Results {
  code: string;
  status: string;
  players: PlayerScore[];
  rounds: RoundData[];
}

export default function MultiplayerResultsPage() {
  const params = useParams();
  const router = useRouter();
  const code = (params.code as string).toUpperCase();

  const [results, setResults] = useState<Results | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/room/${code}/results`)
      .then((r) => r.json())
      .then(setResults)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [code]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-[var(--color-primary)] border-t-transparent" />
      </div>
    );
  }

  if (!results) {
    return (
      <div className="flex h-screen items-center justify-center">
        <p>Results not found</p>
      </div>
    );
  }

  const sorted = [...results.players].sort((a, b) => b.totalScore - a.totalScore);
  const winner = sorted[0];
  const isDraw = sorted.length === 2 && sorted[0].totalScore === sorted[1].totalScore;

  return (
    <div className="min-h-screen px-4 py-12">
      <div className="mx-auto max-w-2xl">
        {/* Winner banner */}
        <div
          className="mb-8 rounded-2xl p-8 text-center"
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
          }}
        >
          <div className="mb-2 text-5xl">{isDraw ? "🤝" : "🏆"}</div>
          <h1 className="mb-4 text-2xl font-bold">
            {isDraw ? "It's a Draw!" : `Player ${winner.seatIndex + 1} Wins!`}
          </h1>

          {/* Score comparison */}
          <div className="flex items-center justify-center gap-8">
            {sorted.map((p, i) => (
              <div key={p.roomPlayerId} className="text-center">
                <div className="mb-1 text-sm text-[var(--color-text-muted)]">
                  Player {p.seatIndex + 1}
                </div>
                <div
                  className={`text-3xl font-bold ${
                    i === 0 && !isDraw ? "text-[var(--color-success)]" : ""
                  }`}
                >
                  {p.totalScore.toLocaleString()}
                </div>
                <div className="text-sm text-[var(--color-text-muted)]">points</div>
              </div>
            ))}
          </div>
        </div>

        {/* Round breakdown */}
        <h2 className="mb-4 text-lg font-semibold">Round Breakdown</h2>
        <div className="space-y-3">
          {results.rounds.map((round) => (
            <div
              key={round.roundNumber}
              className="rounded-xl p-4"
              style={{
                background: "var(--color-surface)",
                border: "1px solid var(--color-border)",
              }}
            >
              <div className="mb-3 text-sm text-[var(--color-text-muted)]">
                Round {round.roundNumber}
              </div>
              <div className="flex gap-4">
                {round.guesses.map((g) => {
                  const playerIdx =
                    results.players.find((p) => p.roomPlayerId === g.roomPlayerId)
                      ?.seatIndex ?? 0;
                  return (
                    <div key={g.roomPlayerId} className="flex-1">
                      <div className="mb-1 text-xs text-[var(--color-text-muted)]">
                        Player {playerIdx + 1}
                      </div>
                      <div className="text-lg font-bold">
                        {g.timedOut ? "⏰ 0" : g.score.toLocaleString()} pts
                      </div>
                      <div className="text-sm text-[var(--color-text-muted)]">
                        {g.timedOut
                          ? "Timed out"
                          : g.distanceKm != null
                            ? `${formatDistance(g.distanceKm)} away`
                            : "No guess"}
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--color-border)]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${(g.score / 5000) * 100}%`,
                            background:
                              g.score >= 4000
                                ? "var(--color-success)"
                                : g.score >= 2000
                                  ? "var(--color-warning)"
                                  : "var(--color-danger)",
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="mt-8 flex flex-col items-center gap-3">
          <button
            onClick={async () => {
              const res = await fetch("/api/room", { method: "POST" });
              const data = await res.json();
              if (data.code) router.push(`/room/${data.code}`);
            }}
            className="rounded-lg px-8 py-3 font-bold text-white"
            style={{ background: "var(--color-primary)" }}
          >
            PLAY AGAIN
          </button>
          <button
            onClick={() => router.push("/")}
            className="text-sm text-[var(--color-text-muted)] hover:underline"
          >
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}
