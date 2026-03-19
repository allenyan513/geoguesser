import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { games, rounds } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { haversineDistance, calculateScore } from "@/lib/scoring";

/**
 * POST /api/game/[id]/guess — Submit a guess for the current round.
 * Body: { lat: number, lng: number }
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const { lat, lng } = await req.json();

  if (typeof lat !== "number" || typeof lng !== "number") {
    return NextResponse.json({ error: "Invalid coordinates" }, { status: 400 });
  }

  // Fetch game
  const game = await db.query.games.findFirst({
    where: and(eq(games.id, id), eq(games.userId, session.user.id)),
  });

  if (!game || game.completed) {
    return NextResponse.json({ error: "Game not found or already completed" }, { status: 404 });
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

  // Calculate distance and score
  const distanceKm = haversineDistance(
    currentRound.actualLat,
    currentRound.actualLng,
    lat,
    lng
  );
  const score = calculateScore(distanceKm);

  // Update round
  await db
    .update(rounds)
    .set({
      guessLat: lat,
      guessLng: lng,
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
    guessLat: lat,
    guessLng: lng,
    distanceKm,
    score,
    totalScore: newTotalScore,
    isLastRound,
    nextRound: isLastRound ? null : game.currentRound! + 1,
  });
}
