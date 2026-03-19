import { db } from "@/db";
import { rooms, roomPlayers, rounds, roundGuesses, games } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { ROUND_TIMER_SECONDS, TOTAL_ROUNDS } from "@/lib/constants";

export const runtime = "edge";

/**
 * GET /api/room/[code]/stream — SSE stream for real-time game updates.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;
  const encoder = new TextEncoder();

  let lastState = "";

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: object) => {
        try {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        } catch {
          // Controller closed
        }
      };

      const poll = async () => {
        try {
          const room = await db.query.rooms.findFirst({
            where: eq(rooms.code, code.toUpperCase()),
          });
          if (!room) {
            send("error", { message: "Room not found" });
            controller.close();
            return false;
          }

          const players = await db.query.roomPlayers.findMany({
            where: eq(roomPlayers.roomId, room.id),
          });

          // Build state for current round
          let currentPanoId: string | null = null;
          let guessesForRound: { roomPlayerId: string; guessedAt: string | null; timedOut: boolean }[] = [];

          if (room.status === "playing" && room.gameId && room.currentRound) {
            const round = await db.query.rounds.findFirst({
              where: and(
                eq(rounds.gameId, room.gameId),
                eq(rounds.roundNumber, room.currentRound)
              ),
            });
            if (round) {
              currentPanoId = round.panoId;
              const guesses = await db.query.roundGuesses.findMany({
                where: eq(roundGuesses.roundId, round.id),
              });
              guessesForRound = guesses.map((g) => ({
                roomPlayerId: g.roomPlayerId,
                guessedAt: g.guessedAt?.toISOString() ?? null,
                timedOut: g.timedOut ?? false,
              }));

              // Server-side timer enforcement: if time expired and not all guessed
              if (room.roundStartedAt && guesses.length < 2) {
                const elapsed = (Date.now() - room.roundStartedAt.getTime()) / 1000;
                if (elapsed > ROUND_TIMER_SECONDS + 3) {
                  // Auto-timeout missing players
                  for (const p of players) {
                    const hasGuessed = guesses.some((g) => g.roomPlayerId === p.id);
                    if (!hasGuessed) {
                      await db.insert(roundGuesses).values({
                        roundId: round.id,
                        roomPlayerId: p.id,
                        score: 0,
                        timedOut: true,
                        guessedAt: new Date(),
                      });
                    }
                  }
                  // Advance round
                  const isLast = room.currentRound >= TOTAL_ROUNDS;
                  if (isLast) {
                    await db.update(rooms).set({ status: "finished" }).where(eq(rooms.id, room.id));
                    await db.update(games).set({ completed: true }).where(eq(games.id, room.gameId));
                  } else {
                    await db.update(rooms).set({
                      currentRound: room.currentRound + 1,
                      roundStartedAt: new Date(),
                    }).where(eq(rooms.id, room.id));
                    await db.update(games).set({
                      currentRound: room.currentRound + 1,
                    }).where(eq(games.id, room.gameId));
                  }
                }
              }
            }
          }

          // Build previous round results if available
          let prevRoundResult = null;
          const prevRoundNum = room.status === "playing"
            ? (room.currentRound ?? 1) - 1
            : room.status === "finished"
              ? TOTAL_ROUNDS
              : 0;

          if (prevRoundNum > 0 && room.gameId) {
            const prevRound = await db.query.rounds.findFirst({
              where: and(
                eq(rounds.gameId, room.gameId),
                eq(rounds.roundNumber, prevRoundNum)
              ),
            });
            if (prevRound) {
              const prevGuesses = await db.query.roundGuesses.findMany({
                where: eq(roundGuesses.roundId, prevRound.id),
              });
              prevRoundResult = {
                roundNumber: prevRoundNum,
                actualLat: prevRound.actualLat,
                actualLng: prevRound.actualLng,
                guesses: prevGuesses.map((g) => ({
                  roomPlayerId: g.roomPlayerId,
                  guessLat: g.guessLat,
                  guessLng: g.guessLng,
                  distanceKm: g.distanceKm,
                  score: g.score,
                  timedOut: g.timedOut,
                })),
              };
            }
          }

          const state = {
            status: room.status,
            playerCount: players.length,
            players: players.map((p) => ({ id: p.id, seatIndex: p.seatIndex })),
            gameId: room.gameId,
            currentRound: room.currentRound,
            roundStartedAt: room.roundStartedAt?.toISOString() ?? null,
            panoId: currentPanoId,
            guesses: guessesForRound,
            prevRoundResult,
          };

          const stateStr = JSON.stringify(state);
          if (stateStr !== lastState) {
            lastState = stateStr;
            send("state", state);
          }
        } catch (e) {
          // DB error, skip this poll
        }
      };

      // Initial send
      await poll();

      const interval = setInterval(poll, 1000);

      req.signal.addEventListener("abort", () => {
        clearInterval(interval);
        try { controller.close(); } catch {}
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
