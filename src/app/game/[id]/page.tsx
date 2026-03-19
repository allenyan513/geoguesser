"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import { StreetViewImage } from "@/components/StreetViewImage";
import { GuessMap } from "@/components/GuessMap";
import { RoundResult } from "@/components/RoundResult";
import { GameHeader } from "@/components/GameHeader";
import { ROUND_TIMER_SECONDS } from "@/lib/constants";

interface RoundData {
  id: string;
  roundNumber: number;
  panoId: string;
  guessed: boolean;
  actualLat?: number;
  actualLng?: number;
  guessLat?: number;
  guessLng?: number;
  distanceKm?: number;
  score?: number;
}

interface GameData {
  id: string;
  currentRound: number;
  totalRounds: number;
  totalScore: number;
  completed: boolean;
  rounds: RoundData[];
}

interface GuessResult {
  actualLat: number;
  actualLng: number;
  guessLat: number;
  guessLng: number;
  distanceKm: number;
  score: number;
  totalScore: number;
  isLastRound: boolean;
  nextRound: number | null;
}

export default function GamePage() {
  const router = useRouter();
  const params = useParams();
  const gameId = params.id as string;

  const [game, setGame] = useState<GameData | null>(null);
  const [guessResult, setGuessResult] = useState<GuessResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [roundStartedAt, setRoundStartedAt] = useState<string | null>(null);
  const timerExpiredRef = useRef(false);

  // Fetch game state
  const fetchGame = useCallback(async () => {
    try {
      const res = await fetch(`/api/game/${gameId}`);
      if (!res.ok) throw new Error("Failed to load game");
      const data = await res.json();

      if (data.completed) {
        router.push(`/result/${gameId}`);
        return;
      }

      setGame(data);
      setRoundStartedAt(new Date().toISOString());
      timerExpiredRef.current = false;
      setLoading(false);
    } catch {
      setError("Failed to load game. Please try again.");
      setLoading(false);
    }
  }, [gameId, router]);

  useEffect(() => {
    fetchGame();
  }, [fetchGame]);

  // Submit guess
  const handleGuess = async (lat: number, lng: number) => {
    if (submitting || guessResult) return;
    setSubmitting(true);

    try {
      const res = await fetch(`/api/game/${gameId}/guess`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lat, lng }),
      });

      if (!res.ok) throw new Error("Failed to submit guess");
      const result = await res.json();
      setGuessResult(result);
    } catch {
      setError("Failed to submit guess. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  // Timer expired — auto-submit with score 0
  const handleTimerExpired = useCallback(async () => {
    if (timerExpiredRef.current || guessResult || submitting) return;
    timerExpiredRef.current = true;
    setSubmitting(true);

    try {
      const res = await fetch(`/api/game/${gameId}/guess`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ timedOut: true }),
      });

      if (!res.ok) throw new Error("Failed");
      const result = await res.json();
      setGuessResult(result);
    } catch {
      setError("Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }, [gameId, guessResult, submitting]);

  // Move to next round
  const handleNext = () => {
    if (guessResult?.isLastRound) {
      router.push(`/result/${gameId}`);
    } else {
      setGuessResult(null);
      fetchGame();
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <div className="mb-4 h-10 w-10 mx-auto animate-spin rounded-full border-2 border-[var(--color-primary)] border-t-transparent" />
          <p className="text-[var(--color-text-muted)]">Loading game...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <p className="mb-4 text-[var(--color-danger)]">{error}</p>
          <button
            onClick={() => router.push("/")}
            className="rounded-lg px-6 py-2 text-white"
            style={{ background: "var(--color-primary)" }}
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  if (!game) return null;

  const currentRound = game.rounds.find(
    (r) => r.roundNumber === game.currentRound
  );
  if (!currentRound) return null;

  return (
    <div className="relative h-screen w-screen overflow-hidden">
      {/* Street View Image — full screen background */}
      <StreetViewImage panoId={currentRound.panoId} />

      {/* HUD */}
      {!guessResult && (
        <GameHeader
          roundNumber={game.currentRound}
          totalRounds={game.totalRounds}
          totalScore={game.totalScore}
          timerStartedAt={roundStartedAt ?? undefined}
          timerDuration={ROUND_TIMER_SECONDS}
          onTimerExpired={handleTimerExpired}
        />
      )}

      {/* Map for guessing */}
      <GuessMap
        onGuess={handleGuess}
        disabled={!!guessResult || submitting}
        result={
          guessResult
            ? {
                actualLat: guessResult.actualLat,
                actualLng: guessResult.actualLng,
                guessLat: guessResult.guessLat,
                guessLng: guessResult.guessLng,
              }
            : null
        }
      />

      {/* Round result overlay */}
      {guessResult && (
        <RoundResult
          distanceKm={guessResult.distanceKm}
          score={guessResult.score}
          totalScore={guessResult.totalScore}
          roundNumber={game.currentRound}
          totalRounds={game.totalRounds}
          isLastRound={guessResult.isLastRound}
          onNext={handleNext}
        />
      )}

      {/* Loading overlay for guess submission */}
      {submitting && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/30">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-white border-t-transparent" />
        </div>
      )}
    </div>
  );
}
