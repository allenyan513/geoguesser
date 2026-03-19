import { NextResponse } from "next/server";
import { db } from "@/db";
import { games, rounds } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { getPlayerIdentity, isGameOwner } from "@/lib/player";

/**
 * GET /api/game/[id] — Get game state and current round info.
 * Only returns the image for the current round (no actual coordinates until guessed).
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const player = await getPlayerIdentity();

  const game = await db.query.games.findFirst({
    where: eq(games.id, id),
  });

  if (!game || !isGameOwner(game, player)) {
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
      panoId: r.panoId,
      guessed,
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
