import { NextResponse } from "next/server";
import { db } from "@/db";
import { rooms, roomPlayers } from "@/db/schema";
import { eq } from "drizzle-orm";

/**
 * GET /api/room/[code] — Get room state.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;

  const room = await db.query.rooms.findFirst({
    where: eq(rooms.code, code.toUpperCase()),
  });

  if (!room) {
    return NextResponse.json({ error: "Room not found" }, { status: 404 });
  }

  const players = await db.query.roomPlayers.findMany({
    where: eq(roomPlayers.roomId, room.id),
  });

  return NextResponse.json({
    id: room.id,
    code: room.code,
    status: room.status,
    gameId: room.gameId,
    currentRound: room.currentRound,
    roundStartedAt: room.roundStartedAt?.toISOString() ?? null,
    players: players.map((p) => ({
      id: p.id,
      seatIndex: p.seatIndex,
      isHost: p.seatIndex === 0,
    })),
  });
}
