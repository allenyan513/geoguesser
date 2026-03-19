import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { games, rounds } from "@/db/schema";
import { eq, and, asc } from "drizzle-orm";

/**
 * GET /api/game/[id] — Get game state and current round info.
 * Only returns the image for the current round (no actual coordinates until guessed).
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const game = await db.query.games.findFirst({
    where: and(eq(games.id, id), eq(games.userId, session.user.id)),
  });

  if (!game) {
    return NextResponse.json({ error: "Game not found" }, { status: 404 });
  }

  const gameRounds = await db.query.rounds.findMany({
    where: eq(rounds.gameId, id),
    orderBy: [asc(rounds.roundNumber)],
  });

  // Build response — hide actual coordinates for unguessed rounds
  const roundsData = gameRounds.map((r) => {
    const guessed = r.guessLat !== null;
    return {
      id: r.id,
      roundNumber: r.roundNumber,
      mapillaryImageId: r.mapillaryImageId,
      guessed,
      // Only reveal actual location after guessing
      ...(guessed
        ? {
            actualLat: r.actualLat,
            actualLng: r.actualLng,
            guessLat: r.guessLat,
            guessLng: r.guessLng,
            distanceKm: r.distanceKm,
            score: r.score,
          }
        : {}),
    };
  });

  return NextResponse.json({
    id: game.id,
    currentRound: game.currentRound,
    totalRounds: game.totalRounds,
    totalScore: game.totalScore,
    completed: game.completed,
    rounds: roundsData,
  });
}
