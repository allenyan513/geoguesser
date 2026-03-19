"use client";

import { useSession, signIn, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function HomePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [creatingRoom, setCreatingRoom] = useState(false);
  const [joinCode, setJoinCode] = useState("");

  const startGame = async () => {
    if (creating) return;
    setCreating(true);
    try {
      const res = await fetch("/api/game", { method: "POST" });
      const data = await res.json();
      if (data.gameId) {
        router.push(`/game/${data.gameId}`);
      } else {
        alert(data.error || "Failed to create game");
      }
    } catch {
      alert("Something went wrong. Please try again.");
    } finally {
      setCreating(false);
    }
  };

  const createRoom = async () => {
    if (creatingRoom) return;
    setCreatingRoom(true);
    try {
      const res = await fetch("/api/room", { method: "POST" });
      const data = await res.json();
      if (data.code) {
        router.push(`/room/${data.code}`);
      } else {
        alert(data.error || "Failed to create room");
      }
    } catch {
      alert("Something went wrong. Please try again.");
    } finally {
      setCreatingRoom(false);
    }
  };

  const handleJoin = () => {
    const code = joinCode.trim().toUpperCase();
    if (code.length >= 4) {
      router.push(`/join/${code}`);
    }
  };

  const isLoading = status === "loading";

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
        <div className="mb-2 text-6xl">🌍</div>
        <h1 className="mb-2 text-4xl font-bold tracking-tight">GeoGuesser</h1>
        <p className="mb-8 text-[var(--color-text-muted)]">
          Explore the world. Guess the location. How well do you know Earth?
        </p>

        {isLoading ? (
          <div className="h-10 w-10 mx-auto animate-spin rounded-full border-2 border-[var(--color-primary)] border-t-transparent" />
        ) : (
          <div>
            {/* User info */}
            {session && (
              <div
                className="mb-6 flex items-center justify-center gap-3 rounded-xl p-4"
                style={{
                  background: "var(--color-surface)",
                  border: "1px solid var(--color-border)",
                }}
              >
                {session.user?.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={session.user.image}
                    alt=""
                    className="h-10 w-10 rounded-full"
                  />
                )}
                <div className="text-left">
                  <div className="font-medium">{session.user?.name}</div>
                  <div className="text-sm text-[var(--color-text-muted)]">
                    {session.user?.email}
                  </div>
                </div>
              </div>
            )}

            {/* Solo play */}
            <button
              onClick={startGame}
              disabled={creating}
              className="mb-3 w-full rounded-xl py-4 text-lg font-bold text-white transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
              style={{ background: "var(--color-primary)" }}
            >
              {creating ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Preparing...
                </span>
              ) : (
                "SOLO PLAY"
              )}
            </button>

            {/* Create room */}
            <button
              onClick={createRoom}
              disabled={creatingRoom}
              className="mb-3 w-full rounded-xl py-4 text-lg font-bold transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
              style={{
                background: "var(--color-surface)",
                border: "2px solid var(--color-primary)",
                color: "var(--color-primary)",
              }}
            >
              {creatingRoom ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-[var(--color-primary)] border-t-transparent" />
                  Creating...
                </span>
              ) : (
                "CREATE ROOM (2 Players)"
              )}
            </button>

            {/* Join room */}
            <div
              className="mb-6 flex gap-2 rounded-xl p-3"
              style={{
                background: "var(--color-surface)",
                border: "1px solid var(--color-border)",
              }}
            >
              <input
                type="text"
                placeholder="Enter room code"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                onKeyDown={(e) => e.key === "Enter" && handleJoin()}
                maxLength={6}
                className="flex-1 bg-transparent text-center text-lg font-bold tracking-[0.2em] outline-none placeholder:text-sm placeholder:font-normal placeholder:tracking-normal"
              />
              <button
                onClick={handleJoin}
                disabled={joinCode.trim().length < 4}
                className="rounded-lg px-5 py-2 text-sm font-bold text-white disabled:opacity-40"
                style={{ background: "var(--color-primary)" }}
              >
                JOIN
              </button>
            </div>

            {/* How it works */}
            <div
              className="mb-6 rounded-xl p-5 text-left text-sm"
              style={{
                background: "var(--color-surface)",
                border: "1px solid var(--color-border)",
              }}
            >
              <div className="mb-3 font-medium">How to Play</div>
              <div className="space-y-2 text-[var(--color-text-muted)]">
                <p>🔍 You&apos;ll see a street view photo from somewhere in the world</p>
                <p>📍 Click on the map to guess where it was taken</p>
                <p>⏱️ You have 10 seconds per round!</p>
                <p>📊 The closer your guess, the higher your score (max 5,000)</p>
                <p>🏆 5 rounds per game — aim for 25,000!</p>
              </div>
            </div>

            {/* Sign in / Sign out */}
            {session ? (
              <button
                onClick={() => signOut()}
                className="text-sm text-[var(--color-text-muted)] hover:underline"
              >
                Sign out
              </button>
            ) : (
              <button
                onClick={() => signIn("github")}
                className="flex w-full items-center justify-center gap-3 rounded-xl py-3 text-sm font-medium transition-all hover:scale-[1.02] active:scale-[0.98]"
                style={{
                  background: "var(--color-surface)",
                  border: "1px solid var(--color-border)",
                }}
              >
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                </svg>
                Sign in with GitHub to track scores
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
