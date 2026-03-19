"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { StreetViewImage } from "@/components/StreetViewImage";
import { GuessMap } from "@/components/GuessMap";
import { RoundResult } from "@/components/RoundResult";
import { GameHeader } from "@/components/GameHeader";
import { ROUND_TIMER_SECONDS } from "@/lib/constants";

interface RoomState {
  status: string;
  playerCount: number;
  players: { id: string; seatIndex: number }[];
  gameId: string | null;
  currentRound: number | null;
  roundStartedAt: string | null;
  panoId: string | null;
  guesses: { roomPlayerId: string; guessedAt: string | null; timedOut: boolean }[];
  prevRoundResult: {
    roundNumber: number;
    actualLat: number;
    actualLng: number;
    guesses: {
      roomPlayerId: string;
      guessLat: number | null;
      guessLng: number | null;
      distanceKm: number | null;
      score: number | null;
      timedOut: boolean;
    }[];
  } | null;
}

export default function MultiplayerGamePage() {
  const params = useParams();
  const router = useRouter();
  const code = (params.code as string).toUpperCase();

  const [state, setState] = useState<RoomState | null>(null);
  const [myPlayerId, setMyPlayerId] = useState<string | null>(null);
  const [hasGuessed, setHasGuessed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [myScore, setMyScore] = useState(0);
  const [totalScore, setTotalScore] = useState(0);
  const [lastRound, setLastRound] = useState(0);
  const eventSourceRef = useRef<EventSource | null>(null);
  const timerExpiredRef = useRef(false);

  // Determine our player ID
  useEffect(() => {
    fetch(`/api/room/${code}`)
      .then((r) => r.json())
      .then((data) => {
        // We need to figure out which player we are
        // The simplest approach: try all players, the API will tell us
        if (data.players?.length > 0) {
          // For now, store all player IDs; we'll match via guess response
          setMyPlayerId(null); // Will be set after first state update
        }
      });
  }, [code]);

  // SSE stream
  useEffect(() => {
    const es = new EventSource(`/api/room/${code}/stream`);
    eventSourceRef.current = es;

    es.addEventListener("state", (e) => {
      const data: RoomState = JSON.parse(e.data);
      setState((prev) => {
        // Detect round change
        if (prev && data.currentRound !== prev.currentRound && data.currentRound) {
          setHasGuessed(false);
          setShowResult(false);
          timerExpiredRef.current = false;

          // Show previous round result briefly
          if (prev.currentRound && data.prevRoundResult) {
            setShowResult(true);
            setTimeout(() => setShowResult(false), 3000);
          }
        }

        // Game finished
        if (data.status === "finished") {
          es.close();
          setTimeout(() => router.push(`/room/${code}/results`), 2000);
        }

        return data;
      });
    });

    return () => es.close();
  }, [code, router]);

  // Submit guess
  const handleGuess = async (lat: number, lng: number) => {
    if (submitting || hasGuessed) return;
    setSubmitting(true);

    try {
      const res = await fetch(`/api/room/${code}/guess`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lat, lng }),
      });
      const data = await res.json();
      if (!data.error) {
        setHasGuessed(true);
        setMyScore(data.score);
        setTotalScore((prev) => prev + data.score);
      }
    } catch {
      // ignore
    } finally {
      setSubmitting(false);
    }
  };

  // Timer expired
  const handleTimerExpired = useCallback(async () => {
    if (timerExpiredRef.current || hasGuessed || submitting) return;
    timerExpiredRef.current = true;
    setSubmitting(true);

    try {
      await fetch(`/api/room/${code}/guess`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ timedOut: true }),
      });
      setHasGuessed(true);
      setMyScore(0);
    } catch {
      // ignore
    } finally {
      setSubmitting(false);
    }
  }, [code, hasGuessed, submitting]);

  if (!state || !state.panoId) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-[var(--color-primary)] border-t-transparent" />
      </div>
    );
  }

  const opponentGuessed =
    state.guesses.length > (hasGuessed ? 1 : 0);

  return (
    <div className="relative h-screen w-screen overflow-hidden">
      <StreetViewImage panoId={state.panoId} />

      <GameHeader
        roundNumber={state.currentRound ?? 1}
        totalRounds={5}
        totalScore={totalScore}
        timerStartedAt={state.roundStartedAt ?? undefined}
        timerDuration={ROUND_TIMER_SECONDS}
        onTimerExpired={handleTimerExpired}
        opponentGuessed={opponentGuessed}
      />

      <GuessMap
        onGuess={handleGuess}
        disabled={hasGuessed || submitting}
        result={null}
      />

      {/* Guessed overlay */}
      {hasGuessed && !showResult && state.status === "playing" && (
        <div
          className="absolute left-4 top-20 z-20 rounded-xl p-4"
          style={{
            background: "rgba(10,10,10,0.9)",
            border: "1px solid var(--color-border)",
          }}
        >
          <div className="text-lg font-bold">{myScore.toLocaleString()} pts</div>
          <div className="text-sm text-[var(--color-text-muted)]">
            {opponentGuessed
              ? "Both guessed! Next round..."
              : "Waiting for opponent..."}
          </div>
        </div>
      )}

      {/* Loading overlay */}
      {submitting && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/30">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-white border-t-transparent" />
        </div>
      )}
    </div>
  );
}
