import { NextResponse } from "next/server";
import { db } from "@/db";
import { rooms, roomPlayers } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getPlayerIdentity } from "@/lib/player";
import { generateRoomCode } from "@/lib/room";

/**
 * POST /api/room — Create a new room. Returns room code.
 */
export async function POST() {
  const player = await getPlayerIdentity();

  // Generate unique room code (retry on collision)
  let code = "";
  for (let i = 0; i < 10; i++) {
    code = generateRoomCode();
    const existing = await db.query.rooms.findFirst({
      where: eq(rooms.code, code),
    });
    if (!existing) break;
  }

  const [room] = await db
    .insert(rooms)
    .values({
      code,
      hostUserId: player.userId,
      hostGuestId: player.guestId,
    })
    .returning();

  // Add host as first player
  await db.insert(roomPlayers).values({
    roomId: room.id,
    seatIndex: 0,
    userId: player.userId,
    guestId: player.guestId,
  });

  return NextResponse.json({ roomId: room.id, code: room.code });
}
