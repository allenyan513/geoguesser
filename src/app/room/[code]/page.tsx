"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";

interface RoomState {
  status: string;
  playerCount: number;
  players: { id: string; seatIndex: number }[];
  gameId: string | null;
  currentRound: number | null;
  roundStartedAt: string | null;
  panoId: string | null;
}

export default function RoomPage() {
  const params = useParams();
  const router = useRouter();
  const code = (params.code as string).toUpperCase();

  const [room, setRoom] = useState<RoomState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isHost, setIsHost] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);

  // Check if we're the host
  useEffect(() => {
    fetch(`/api/room/${code}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) {
          setError(data.error);
          return;
        }
        // Host is seatIndex 0, and was first to load this page
        // We'll determine host from the start API response
        setIsHost(data.players?.[0]?.seatIndex === 0 && data.players.length >= 1);
      })
      .catch(() => setError("Failed to load room"));
  }, [code]);

  // SSE stream
  useEffect(() => {
    const es = new EventSource(`/api/room/${code}/stream`);
    eventSourceRef.current = es;

    es.addEventListener("state", (e) => {
      const data: RoomState = JSON.parse(e.data);
      setRoom(data);

      // If game started, redirect to multiplayer game
      if (data.status === "playing" && data.gameId) {
        es.close();
        router.push(`/room/${code}/game`);
      }
    });

    es.addEventListener("error", () => {
      // EventSource auto-reconnects
    });

    return () => es.close();
  }, [code, router]);

  const handleStart = async () => {
    setStarting(true);
    try {
      const res = await fetch(`/api/room/${code}/start`, { method: "POST" });
      const data = await res.json();
      if (data.error) {
        setError(data.error);
        setStarting(false);
      }
      // SSE will handle redirect
    } catch {
      setError("Failed to start game");
      setStarting(false);
    }
  };

  const copyLink = () => {
    const url = `${window.location.origin}/join/${code}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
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

  const playerCount = room?.playerCount ?? 1;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <div
        className="pointer-events-none fixed inset-0 opacity-30"
        style={{
          background:
            "radial-gradient(ellipse at 50% 0%, rgba(108,99,255,0.15) 0%, transparent 60%)",
        }}
      />

      <div className="relative z-10 w-full max-w-md text-center">
        <div className="mb-2 text-5xl">🎮</div>
        <h1 className="mb-2 text-3xl font-bold">Multiplayer Room</h1>
        <p className="mb-8 text-[var(--color-text-muted)]">
          Share the code or link with a friend
        </p>

        {/* Room code */}
        <div
          className="mb-6 rounded-xl p-6"
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
          }}
        >
          <div className="mb-2 text-sm text-[var(--color-text-muted)]">Room Code</div>
          <div className="mb-4 text-4xl font-bold tracking-[0.3em]">{code}</div>
          <button
            onClick={copyLink}
            className="w-full rounded-lg px-4 py-2 text-sm font-medium transition-colors"
            style={{
              background: copied ? "var(--color-success)" : "var(--color-primary)",
              color: "white",
            }}
          >
            {copied ? "Copied!" : "Copy Invite Link"}
          </button>
        </div>

        {/* Player slots */}
        <div className="mb-6 space-y-3">
          {[0, 1].map((seat) => {
            const filled = seat < playerCount;
            return (
              <div
                key={seat}
                className="flex items-center gap-3 rounded-xl p-4"
                style={{
                  background: "var(--color-surface)",
                  border: `1px solid ${filled ? "var(--color-success)" : "var(--color-border)"}`,
                }}
              >
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-full text-lg"
                  style={{
                    background: filled ? "var(--color-success)" : "var(--color-border)",
                    color: filled ? "white" : "var(--color-text-muted)",
                  }}
                >
                  {filled ? "✓" : "?"}
                </div>
                <div className="text-left">
                  <div className="font-medium">
                    {seat === 0 ? "Player 1 (Host)" : "Player 2"}
                  </div>
                  <div className="text-sm text-[var(--color-text-muted)]">
                    {filled ? "Ready" : "Waiting..."}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Start button (host only, when 2 players) */}
        <button
          onClick={handleStart}
          disabled={playerCount < 2 || starting}
          className="mb-4 w-full rounded-xl py-4 text-lg font-bold text-white transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-40"
          style={{ background: "var(--color-primary)" }}
        >
          {starting ? (
            <span className="flex items-center justify-center gap-2">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
              Preparing...
            </span>
          ) : playerCount < 2 ? (
            "Waiting for Player 2..."
          ) : (
            "START GAME"
          )}
        </button>

        <button
          onClick={() => router.push("/")}
          className="text-sm text-[var(--color-text-muted)] hover:underline"
        >
          Leave Room
        </button>
      </div>
    </div>
  );
}
