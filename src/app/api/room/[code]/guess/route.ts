import { NextResponse } from "next/server";
import { db } from "@/db";
import { rooms, roomPlayers, rounds, roundGuesses, games } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { getPlayerIdentity } from "@/lib/player";
import { haversineDistance, calculateScore } from "@/lib/scoring";
import { ROUND_TIMER_SECONDS, TOTAL_ROUNDS } from "@/lib/constants";

/**
 * POST /api/room/[code]/guess — Submit a guess in multiplayer.
 * Body: { lat: number, lng: number } or { timedOut: true }
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;
  const player = await getPlayerIdentity();
  const body = await req.json();

  const room = await db.query.rooms.findFirst({
    where: eq(rooms.code, code.toUpperCase()),
  });

  if (!room || room.status !== "playing") {
    return NextResponse.json({ error: "Game not active" }, { status: 404 });
  }

  // Find this player in the room
  const players = await db.query.roomPlayers.findMany({
    where: eq(roomPlayers.roomId, room.id),
  });
  const me = players.find(
    (p) =>
      (player.userId && p.userId === player.userId) ||
      (player.guestId && p.guestId === player.guestId)
  );
  if (!me) {
    return NextResponse.json({ error: "Not in this room" }, { status: 403 });
  }

  // Get current round
  const round = await db.query.rounds.findFirst({
    where: and(
      eq(rounds.gameId, room.gameId!),
      eq(rounds.roundNumber, room.currentRound!)
    ),
  });
  if (!round) {
    return NextResponse.json({ error: "Round not found" }, { status: 404 });
  }

  // Check if already guessed
  const existing = await db.query.roundGuesses.findFirst({
    where: and(
      eq(roundGuesses.roundId, round.id),
      eq(roundGuesses.roomPlayerId, me.id)
    ),
  });
  if (existing) {
    return NextResponse.json({ error: "Already guessed" }, { status: 400 });
  }

  const isTimedOut = body.timedOut === true;
  let distanceKm = 0;
  let score = 0;
  let guessLat: number | null = null;
  let guessLng: number | null = null;

  if (!isTimedOut) {
    if (typeof body.lat !== "number" || typeof body.lng !== "number") {
      return NextResponse.json({ error: "Invalid coordinates" }, { status: 400 });
    }
    guessLat = body.lat;
    guessLng = body.lng;
    distanceKm = haversineDistance(round.actualLat, round.actualLng, guessLat!, guessLng!);
    score = calculateScore(distanceKm);
  }

  // Insert guess
  await db.insert(roundGuesses).values({
    roundId: round.id,
    roomPlayerId: me.id,
    guessLat,
    guessLng,
    distanceKm: isTimedOut ? null : distanceKm,
    score,
    timedOut: isTimedOut,
    guessedAt: new Date(),
  });

  // Check if both players have guessed
  const allGuesses = await db.query.roundGuesses.findMany({
    where: eq(roundGuesses.roundId, round.id),
  });

  if (allGuesses.length >= 2) {
    await advanceRound(room.id, room.gameId!, room.currentRound!);
  }

  return NextResponse.json({ score, distanceKm, timedOut: isTimedOut });
}

async function advanceRound(roomId: string, gameId: string, currentRound: number) {
  const isLastRound = currentRound >= TOTAL_ROUNDS;

  if (isLastRound) {
    await db
      .update(rooms)
      .set({ status: "finished", currentRound })
      .where(eq(rooms.id, roomId));
    await db
      .update(games)
      .set({ completed: true })
      .where(eq(games.id, gameId));
  } else {
    await db
      .update(rooms)
      .set({
        currentRound: currentRound + 1,
        roundStartedAt: new Date(),
      })
      .where(eq(rooms.id, roomId));
    await db
      .update(games)
      .set({ currentRound: currentRound + 1 })
      .where(eq(games.id, gameId));
  }
}
