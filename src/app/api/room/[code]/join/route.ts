import { NextResponse } from "next/server";
import { db } from "@/db";
import { rooms, roomPlayers } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getPlayerIdentity } from "@/lib/player";

/**
 * POST /api/room/[code]/join — Join an existing room.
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

  if (room.status !== "waiting") {
    return NextResponse.json({ error: "Game already started" }, { status: 400 });
  }

  const players = await db.query.roomPlayers.findMany({
    where: eq(roomPlayers.roomId, room.id),
  });

  if (players.length >= 2) {
    return NextResponse.json({ error: "Room is full" }, { status: 400 });
  }

  // Prevent joining your own room
  const isHost = players.some(
    (p) =>
      (player.userId && p.userId === player.userId) ||
      (player.guestId && p.guestId === player.guestId)
  );
  if (isHost) {
    return NextResponse.json({ error: "You are already in this room" }, { status: 400 });
  }

  await db.insert(roomPlayers).values({
    roomId: room.id,
    seatIndex: 1,
    userId: player.userId,
    guestId: player.guestId,
  });

  return NextResponse.json({ roomId: room.id, code: room.code });
}
