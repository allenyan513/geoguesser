import { NextResponse } from "next/server";
import { db } from "@/db";
import { rooms, roomPlayers, rounds, roundGuesses, games } from "@/db/schema";
import { eq, asc } from "drizzle-orm";

/**
 * GET /api/room/[code]/results — Get final multiplayer game results.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;

  const room = await db.query.rooms.findFirst({
    where: eq(rooms.code, code.toUpperCase()),
  });

  if (!room || !room.gameId) {
    return NextResponse.json({ error: "Room not found" }, { status: 404 });
  }

  const players = await db.query.roomPlayers.findMany({
    where: eq(roomPlayers.roomId, room.id),
  });

  const gameRounds = await db.query.rounds.findMany({
    where: eq(rounds.gameId, room.gameId),
    orderBy: [asc(rounds.roundNumber)],
  });

  // Get all guesses
  const allGuesses = await Promise.all(
    gameRounds.map(async (r) => {
      const guesses = await db.query.roundGuesses.findMany({
        where: eq(roundGuesses.roundId, r.id),
      });
      return {
        roundNumber: r.roundNumber,
        panoId: r.panoId,
        actualLat: r.actualLat,
        actualLng: r.actualLng,
        guesses: guesses.map((g) => ({
          roomPlayerId: g.roomPlayerId,
          guessLat: g.guessLat,
          guessLng: g.guessLng,
          distanceKm: g.distanceKm,
          score: g.score ?? 0,
          timedOut: g.timedOut,
        })),
      };
    })
  );

  // Calculate total scores per player
  const playerScores = players.map((p) => {
    let total = 0;
    for (const r of allGuesses) {
      const guess = r.guesses.find((g) => g.roomPlayerId === p.id);
      total += guess?.score ?? 0;
    }
    return { roomPlayerId: p.id, seatIndex: p.seatIndex, totalScore: total };
  });

  return NextResponse.json({
    code: room.code,
    status: room.status,
    players: playerScores,
    rounds: allGuesses,
  });
}
