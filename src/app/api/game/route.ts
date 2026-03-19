import { NextResponse } from "next/server";
import { db } from "@/db";
import { games, rounds } from "@/db/schema";
import { getGameLocations } from "@/lib/streetview";
import { getPlayerIdentity } from "@/lib/player";

/**
 * POST /api/game — Create a new game with 5 rounds of random Street View locations.
 * Works for both authenticated users and guests.
 */
export async function POST() {
  const player = await getPlayerIdentity();

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Google Maps API key not configured" },
      { status: 500 }
    );
  }

  // Fetch 5 random Street View locations
  const locations = await getGameLocations(apiKey, 5);
  if (locations.length < 5) {
    return NextResponse.json(
      { error: "Could not fetch enough locations. Please try again." },
      { status: 500 }
    );
  }

  // Create game
  const [game] = await db
    .insert(games)
    .values({
      userId: player.userId,
      guestId: player.guestId,
      totalRounds: 5,
      currentRound: 1,
    })
    .returning();

  // Create rounds
  const roundValues = locations.map((loc, i) => ({
    gameId: game.id,
    roundNumber: i + 1,
    actualLat: loc.lat,
    actualLng: loc.lng,
    panoId: loc.panoId,
  }));

  await db.insert(rounds).values(roundValues);

  return NextResponse.json({ gameId: game.id });
}
