"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

export default function JoinPage() {
  const params = useParams();
  const router = useRouter();
  const code = (params.code as string).toUpperCase();
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(true);

  useEffect(() => {
    fetch(`/api/room/${code}/join`, { method: "POST" })
      .then((r) => r.json())
      .then((data) => {
        if (data.error) {
          setError(data.error);
          setJoining(false);
        } else {
          router.push(`/room/${code}`);
        }
      })
      .catch(() => {
        setError("Failed to join room");
        setJoining(false);
      });
  }, [code, router]);

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="text-center">
        {joining ? (
          <>
            <div className="mb-4 h-10 w-10 mx-auto animate-spin rounded-full border-2 border-[var(--color-primary)] border-t-transparent" />
            <p className="text-[var(--color-text-muted)]">Joining room {code}...</p>
          </>
        ) : error ? (
          <>
            <p className="mb-4 text-[var(--color-danger)]">{error}</p>
            <button
              onClick={() => router.push("/")}
              className="rounded-lg px-6 py-2 text-white"
              style={{ background: "var(--color-primary)" }}
            >
              Back to Home
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
