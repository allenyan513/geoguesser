import { NextResponse } from "next/server";
import { db } from "@/db";
import { games, rounds } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { haversineDistance, calculateScore } from "@/lib/scoring";
import { getPlayerIdentity, isGameOwner } from "@/lib/player";

/**
 * POST /api/game/[id]/guess — Submit a guess for the current round (single-player).
 * Body: { lat: number, lng: number } or { timedOut: true }
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const player = await getPlayerIdentity();
  const body = await req.json();

  // Fetch game
  const game = await db.query.games.findFirst({
    where: eq(games.id, id),
  });

  if (!game || !isGameOwner(game, player)) {
    return NextResponse.json({ error: "Game not found" }, { status: 404 });
  }

  if (game.completed) {
    return NextResponse.json({ error: "Game already completed" }, { status: 400 });
  }

  // Get current round
  const currentRound = await db.query.rounds.findFirst({
    where: and(
      eq(rounds.gameId, id),
      eq(rounds.roundNumber, game.currentRound!)
    ),
  });

  if (!currentRound || currentRound.guessLat !== null) {
    return NextResponse.json({ error: "Round already guessed" }, { status: 400 });
  }

  const isTimedOut = body.timedOut === true;
  let distanceKm = 0;
  let score = 0;
  let guessLat: number | null = null;
  let guessLng: number | null = null;

  if (isTimedOut) {
    // Mark round as timed out with 0 score
    // Use actualLat/Lng as "guess" so result display works, but score stays 0
    guessLat = 0;
    guessLng = 0;
  } else {
    if (typeof body.lat !== "number" || typeof body.lng !== "number") {
      return NextResponse.json({ error: "Invalid coordinates" }, { status: 400 });
    }
    guessLat = body.lat;
    guessLng = body.lng;
    distanceKm = haversineDistance(
      currentRound.actualLat,
      currentRound.actualLng,
      guessLat!,
      guessLng!
    );
    score = calculateScore(distanceKm);
  }

  // Update round
  await db
    .update(rounds)
    .set({
      guessLat,
      guessLng,
      distanceKm,
      score,
      guessedAt: new Date(),
    })
    .where(eq(rounds.id, currentRound.id));

  // Update game
  const newTotalScore = (game.totalScore || 0) + score;
  const isLastRound = game.currentRound! >= game.totalRounds!;

  await db
    .update(games)
    .set({
      totalScore: newTotalScore,
      currentRound: isLastRound ? game.currentRound : game.currentRound! + 1,
      completed: isLastRound,
    })
    .where(eq(games.id, id));

  return NextResponse.json({
    actualLat: currentRound.actualLat,
    actualLng: currentRound.actualLng,
    guessLat,
    guessLng,
    distanceKm,
    score,
    totalScore: newTotalScore,
    isLastRound,
    nextRound: isLastRound ? null : game.currentRound! + 1,
  });
}
