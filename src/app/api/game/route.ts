import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { games, rounds } from "@/db/schema";
import { getGameImages } from "@/lib/mapillary";

/**
 * POST /api/game — Create a new game with 5 rounds of random Mapillary images.
 */
export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const clientToken = process.env.NEXT_PUBLIC_MAPILLARY_CLIENT_ID;
  if (!clientToken) {
    return NextResponse.json(
      { error: "Mapillary token not configured" },
      { status: 500 }
    );
  }

  // Fetch 5 random street view images
  const images = await getGameImages(clientToken, 5);
  if (images.length < 5) {
    return NextResponse.json(
      { error: "Could not fetch enough images. Please try again." },
      { status: 500 }
    );
  }

  // Create game
  const [game] = await db
    .insert(games)
    .values({
      userId: session.user.id,
      totalRounds: 5,
      currentRound: 1,
    })
    .returning();

  // Create rounds
  const roundValues = images.map((img, i) => ({
    gameId: game.id,
    roundNumber: i + 1,
    actualLat: img.lat,
    actualLng: img.lng,
    mapillaryImageId: img.id,
  }));

  await db.insert(rounds).values(roundValues);

  return NextResponse.json({ gameId: game.id });
}
