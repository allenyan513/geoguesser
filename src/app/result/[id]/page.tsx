"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { formatDistance } from "@/lib/scoring";

interface RoundData {
  roundNumber: number;
  panoId: string;
  guessed: boolean;
  actualLat: number;
  actualLng: number;
  guessLat: number;
  guessLng: number;
  distanceKm: number;
  score: number;
}

interface GameResult {
  id: string;
  totalScore: number;
  totalRounds: number;
  rounds: RoundData[];
}

export default function ResultPage() {
  const router = useRouter();
  const params = useParams();
  const gameId = params.id as string;
  const [game, setGame] = useState<GameResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/game/${gameId}`)
      .then((res) => res.json())
      .then(setGame)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [gameId]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-[var(--color-primary)] border-t-transparent" />
      </div>
    );
  }

  if (!game) {
    return (
      <div className="flex h-screen items-center justify-center">
        <p>Game not found</p>
      </div>
    );
  }

  const maxScore = game.totalRounds * 5000;
  const percentage = Math.round((game.totalScore / maxScore) * 100);

  return (
    <div className="min-h-screen px-4 py-12">
      <div className="mx-auto max-w-2xl">
        {/* Score summary */}
        <div
          className="mb-8 rounded-2xl p-8 text-center"
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
          }}
        >
          <h1 className="mb-2 text-lg text-[var(--color-text-muted)]">
            Game Complete
          </h1>
          <div className="mb-2 text-5xl font-bold">
            {game.totalScore.toLocaleString()}
          </div>
          <div className="mb-6 text-[var(--color-text-muted)]">
            out of {maxScore.toLocaleString()} points ({percentage}%)
          </div>

          {/* Score bar */}
          <div className="mx-auto mb-6 h-3 max-w-md overflow-hidden rounded-full bg-[var(--color-border)]">
            <div
              className="h-full rounded-full transition-all duration-1000"
              style={{
                width: `${percentage}%`,
                background:
                  percentage >= 70
                    ? "var(--color-success)"
                    : percentage >= 40
                      ? "var(--color-warning)"
                      : "var(--color-danger)",
              }}
            />
          </div>

          <button
            onClick={async () => {
              const res = await fetch("/api/game", { method: "POST" });
              const data = await res.json();
              if (data.gameId) router.push(`/game/${data.gameId}`);
            }}
            className="rounded-lg px-8 py-3 font-bold text-white transition-colors"
            style={{ background: "var(--color-primary)" }}
            onMouseOver={(e) =>
              (e.currentTarget.style.background = "var(--color-primary-hover)")
            }
            onMouseOut={(e) =>
              (e.currentTarget.style.background = "var(--color-primary)")
            }
          >
            PLAY AGAIN
          </button>
        </div>

        {/* Round breakdown */}
        <h2 className="mb-4 text-lg font-semibold">Round Breakdown</h2>
        <div className="space-y-3">
          {game.rounds
            .filter((r) => r.guessed)
            .map((round) => (
              <div
                key={round.roundNumber}
                className="flex items-center gap-4 rounded-xl p-4"
                style={{
                  background: "var(--color-surface)",
                  border: "1px solid var(--color-border)",
                }}
              >
                {/* Thumbnail */}
                <div className="h-16 w-24 flex-shrink-0 overflow-hidden rounded-lg bg-black">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`https://maps.googleapis.com/maps/api/streetview?size=256x160&pano=${round.panoId}&key=${process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}`}
                    alt={`Round ${round.roundNumber}`}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[var(--color-text-muted)]">
                      Round {round.roundNumber}
                    </span>
                    <span className="font-bold">
                      {round.score.toLocaleString()} pts
                    </span>
                  </div>
                  <div className="mt-1 text-sm text-[var(--color-text-muted)]">
                    {formatDistance(round.distanceKm)} away
                  </div>
                  {/* Mini score bar */}
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--color-border)]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${(round.score / 5000) * 100}%`,
                        background:
                          round.score >= 4000
                            ? "var(--color-success)"
                            : round.score >= 2000
                              ? "var(--color-warning)"
                              : "var(--color-danger)",
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
        </div>

        {/* Back to home */}
        <div className="mt-8 text-center">
          <button
            onClick={() => router.push("/")}
            className="text-sm text-[var(--color-text-muted)] underline-offset-2 hover:underline"
          >
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}
