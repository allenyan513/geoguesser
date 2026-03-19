import { NextResponse } from "next/server";
import { db } from "@/db";
import { rooms, roomPlayers, games, rounds } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getPlayerIdentity } from "@/lib/player";
import { getGameLocations } from "@/lib/streetview";
import { TOTAL_ROUNDS } from "@/lib/constants";

/**
 * POST /api/room/[code]/start — Host starts the game.
 */
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;
  const player = await getPlayerIdentity();

  const room = await db.query.rooms.findFirst({
    where: eq(rooms.code, code.toUpperCase()),
  });

  if (!room) {
    return NextResponse.json({ error: "Room not found" }, { status: 404 });
  }

  // Only host can start
  const isHost =
    (player.userId && room.hostUserId === player.userId) ||
    (player.guestId && room.hostGuestId === player.guestId);
  if (!isHost) {
    return NextResponse.json({ error: "Only the host can start" }, { status: 403 });
  }

  if (room.status !== "waiting") {
    return NextResponse.json({ error: "Game already started" }, { status: 400 });
  }

  const players = await db.query.roomPlayers.findMany({
    where: eq(roomPlayers.roomId, room.id),
  });

  if (players.length < 2) {
    return NextResponse.json({ error: "Need 2 players to start" }, { status: 400 });
  }

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "API key not configured" }, { status: 500 });
  }

  const locations = await getGameLocations(apiKey, TOTAL_ROUNDS);
  if (locations.length < TOTAL_ROUNDS) {
    return NextResponse.json({ error: "Could not fetch locations. Try again." }, { status: 500 });
  }

  // Create game
  const [game] = await db
    .insert(games)
    .values({
      mode: "multiplayer",
      roomId: room.id,
      totalRounds: TOTAL_ROUNDS,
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

  // Update room
  await db
    .update(rooms)
    .set({
      status: "playing",
      gameId: game.id,
      currentRound: 1,
      roundStartedAt: new Date(),
    })
    .where(eq(rooms.id, room.id));

  return NextResponse.json({ gameId: game.id });
}
