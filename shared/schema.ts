import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, boolean, decimal, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  displayName: text("display_name").notNull(),
  level: integer("level").default(1),
  totalPlaytime: integer("total_playtime").default(0), // in minutes
  createdAt: timestamp("created_at").defaultNow(),
});

export const platforms = pgTable("platforms", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  apiKey: text("api_key"),
  isConnected: boolean("is_connected").default(false),
  lastSync: timestamp("last_sync"),
  userId: varchar("user_id").references(() => users.id).notNull(),
  username: text("username"),
  steamId: text("steam_id"), // Store Steam ID separately for better data structure
});

export const games = pgTable("games", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  platformId: varchar("platform_id").references(() => platforms.id).notNull(),
  externalId: text("external_id").notNull(), // ID from the platform API
  coverImage: text("cover_image"),
  description: text("description"), // Added for IGDB data
  genre: text("genre"), // Added for IGDB data
  releaseDate: timestamp("release_date"), // Added for IGDB data
  totalPlaytime: integer("total_playtime").default(0), // in minutes
  achievements: integer("achievements").default(0),
  userId: varchar("user_id").references(() => users.id).notNull(),
  firstPlayed: timestamp("first_played"),
  lastPlayed: timestamp("last_played"),
  igdbId: integer("igdb_id"), // IGDB database ID
  igdbRating: integer("igdb_rating"), // IGDB rating score (0-100)
  igdbEnriched: boolean("igdb_enriched").default(false), // Track if enriched
});

export const gameRatings = pgTable("game_ratings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  gameId: varchar("game_id").references(() => games.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  rating: integer("rating").notNull(), // 0-10 rating scale
  review: text("review"),
  isFavorite: boolean("is_favorite").default(false).notNull(),
  excludeFromRatings: boolean("exclude_from_ratings").default(false).notNull(),
  mood: text("mood"), // happy, relaxed, excited, focused, stressed, frustrated, nostalgic, adventurous
  playContext: text("play_context"), // solo, friends, family, competitive, casual, story_focused
  emotionalImpact: integer("emotional_impact"), // 1-5 scale how much the game affected mood
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const gamingSessions = pgTable("gaming_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  gameId: varchar("game_id").references(() => games.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time"),
  duration: integer("duration"), // in minutes
  achievementsEarned: integer("achievements_earned").default(0),
});

export const achievements = pgTable("achievements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  gameId: varchar("game_id").references(() => games.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  externalId: text("external_id").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  icon: text("icon"),
  unlockedAt: timestamp("unlocked_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  platforms: many(platforms),
  games: many(games),
  ratings: many(gameRatings),
  sessions: many(gamingSessions),
  achievements: many(achievements),
}));

export const platformsRelations = relations(platforms, ({ one, many }) => ({
  user: one(users, {
    fields: [platforms.userId],
    references: [users.id],
  }),
  games: many(games),
}));

export const gamesRelations = relations(games, ({ one, many }) => ({
  user: one(users, {
    fields: [games.userId],
    references: [users.id],
  }),
  platform: one(platforms, {
    fields: [games.platformId],
    references: [platforms.id],
  }),
  ratings: many(gameRatings),
  sessions: many(gamingSessions),
  achievements: many(achievements),
}));

export const gameRatingsRelations = relations(gameRatings, ({ one }) => ({
  game: one(games, {
    fields: [gameRatings.gameId],
    references: [games.id],
  }),
  user: one(users, {
    fields: [gameRatings.userId],
    references: [users.id],
  }),
}));

export const gamingSessionsRelations = relations(gamingSessions, ({ one }) => ({
  game: one(games, {
    fields: [gamingSessions.gameId],
    references: [games.id],
  }),
  user: one(users, {
    fields: [gamingSessions.userId],
    references: [users.id],
  }),
}));

export const achievementsRelations = relations(achievements, ({ one }) => ({
  game: one(games, {
    fields: [achievements.gameId],
    references: [games.id],
  }),
  user: one(users, {
    fields: [achievements.userId],
    references: [users.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertPlatformSchema = createInsertSchema(platforms).omit({
  id: true,
  lastSync: true,
});

export const insertGameSchema = createInsertSchema(games).omit({
  id: true,
});

export const insertGameRatingSchema = createInsertSchema(gameRatings).omit({
  id: true,
  createdAt: true,
});

export const insertGamingSessionSchema = createInsertSchema(gamingSessions).omit({
  id: true,
});

export const insertAchievementSchema = createInsertSchema(achievements).omit({
  id: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Platform = typeof platforms.$inferSelect;
export type InsertPlatform = z.infer<typeof insertPlatformSchema>;

export type Game = typeof games.$inferSelect;
export type InsertGame = z.infer<typeof insertGameSchema>;

export type GameRating = typeof gameRatings.$inferSelect;
export type InsertGameRating = z.infer<typeof insertGameRatingSchema>;

export type GamingSession = typeof gamingSessions.$inferSelect;
export type InsertGamingSession = z.infer<typeof insertGamingSessionSchema>;

export type Achievement = typeof achievements.$inferSelect;
export type InsertAchievement = z.infer<typeof insertAchievementSchema>;
