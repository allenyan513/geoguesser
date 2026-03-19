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
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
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
  // Actual location (from Mapillary)
  actualLat: real("actualLat").notNull(),
  actualLng: real("actualLng").notNull(),
  mapillaryImageId: text("mapillaryImageId").notNull(),
  // Player guess
  guessLat: real("guessLat"),
  guessLng: real("guessLng"),
  // Scoring
  distanceKm: real("distanceKm"),
  score: integer("score"),
  guessedAt: timestamp("guessedAt", { mode: "date" }),
});
