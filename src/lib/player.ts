import { cookies } from "next/headers";
import { auth } from "@/lib/auth";

const GUEST_COOKIE = "guest_id";
const GUEST_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export interface PlayerIdentity {
  userId: string | null;
  guestId: string | null;
}

/**
 * Get the current player's identity.
 * Returns userId for authenticated users, or a persistent guestId from cookies.
 */
export async function getPlayerIdentity(): Promise<PlayerIdentity> {
  const session = await auth();

  if (session?.user?.id) {
    return { userId: session.user.id, guestId: null };
  }

  // Guest: get or create a persistent guest ID
  const cookieStore = await cookies();
  let guestId = cookieStore.get(GUEST_COOKIE)?.value;

  if (!guestId) {
    guestId = crypto.randomUUID();
    cookieStore.set(GUEST_COOKIE, guestId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: GUEST_MAX_AGE,
      path: "/",
    });
  }

  return { userId: null, guestId };
}

/**
 * Check if a player identity matches a game's owner.
 */
export function isGameOwner(
  game: { userId: string | null; guestId: string | null },
  player: PlayerIdentity
): boolean {
  if (player.userId && game.userId === player.userId) return true;
  if (player.guestId && game.guestId === player.guestId) return true;
  return false;
}
