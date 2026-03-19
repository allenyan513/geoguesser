import {
  pgTable,
  text,
  timestamp,
  integer,
  real,
  primaryKey,
  uuid,
  boolean,
} from "drizzle-orm/pg-core";
import type { AdapterAccountType } from "next-auth/adapters";

// ─── Auth.js tables ───────────────────────────────────────

export const users = pgTable("user", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  image: text("image"),
});

export const accounts = pgTable(
  "account",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccountType>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => [
    primaryKey({ columns: [account.provider, account.providerAccountId] }),
  ]
);

export const sessions = pgTable("session", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable(
  "verificationToken",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (vt) => [primaryKey({ columns: [vt.identifier, vt.token] })]
);

// ─── Game tables ──────────────────────────────────────────

export const games = pgTable("game", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("userId").references(() => users.id, { onDelete: "cascade" }),
  guestId: text("guestId"),
  mode: text("mode").notNull().default("single"), // "single" | "multiplayer"
  roomId: uuid("roomId"),
  totalScore: integer("totalScore").default(0),
  totalRounds: integer("totalRounds").default(5),
  currentRound: integer("currentRound").default(0),
  completed: boolean("completed").default(false),
  createdAt: timestamp("createdAt", { mode: "date" }).defaultNow(),
});

export const rounds = pgTable("round", {
  id: uuid("id").primaryKey().defaultRandom(),
  gameId: uuid("gameId")
    .notNull()
    .references(() => games.id, { onDelete: "cascade" }),
  roundNumber: integer("roundNumber").notNull(),
  // Actual location
  actualLat: real("actualLat").notNull(),
  actualLng: real("actualLng").notNull(),
  panoId: text("panoId").notNull(),
  // Single-player guess (kept for backward compat)
  guessLat: real("guessLat"),
  guessLng: real("guessLng"),
  distanceKm: real("distanceKm"),
  score: integer("score"),
  guessedAt: timestamp("guessedAt", { mode: "date" }),
});

// ─── Multiplayer tables ──────────────────────────────────

export const rooms = pgTable("room", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").unique().notNull(),
  hostUserId: text("hostUserId"),
  hostGuestId: text("hostGuestId"),
  status: text("status").notNull().default("waiting"), // "waiting" | "playing" | "finished"
  gameId: uuid("gameId"),
  currentRound: integer("currentRound").default(0),
  roundStartedAt: timestamp("roundStartedAt", { mode: "date" }),
  createdAt: timestamp("createdAt", { mode: "date" }).defaultNow(),
});

export const roomPlayers = pgTable("room_player", {
  id: uuid("id").primaryKey().defaultRandom(),
  roomId: uuid("roomId")
    .notNull()
    .references(() => rooms.id, { onDelete: "cascade" }),
  seatIndex: integer("seatIndex").notNull(), // 0 = host, 1 = joiner
  userId: text("userId"),
  guestId: text("guestId"),
  joinedAt: timestamp("joinedAt", { mode: "date" }).defaultNow(),
});

export const roundGuesses = pgTable("round_guess", {
  id: uuid("id").primaryKey().defaultRandom(),
  roundId: uuid("roundId")
    .notNull()
    .references(() => rounds.id, { onDelete: "cascade" }),
  roomPlayerId: uuid("roomPlayerId")
    .notNull()
    .references(() => roomPlayers.id, { onDelete: "cascade" }),
  guessLat: real("guessLat"),
  guessLng: real("guessLng"),
  distanceKm: real("distanceKm"),
  score: integer("score"),
  timedOut: boolean("timedOut").default(false),
  guessedAt: timestamp("guessedAt", { mode: "date" }),
});
