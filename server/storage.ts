import { 
  users, platforms, games, gameRatings, gamingSessions, achievements,
  type User, type InsertUser, type Platform, type InsertPlatform,
  type Game, type InsertGame, type GameRating, type InsertGameRating,
  type GamingSession, type InsertGamingSession, type Achievement, type InsertAchievement
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql } from "drizzle-orm";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Platform methods
  getPlatform(id: string): Promise<Platform | undefined>;
  getUserPlatforms(userId: string): Promise<Platform[]>;
  getAllPlatforms(): Promise<Platform[]>;
  createPlatform(platform: InsertPlatform): Promise<Platform>;
  updatePlatform(id: string, platform: Partial<Platform>): Promise<Platform | undefined>;

  // Game methods
  getUserGames(userId: string): Promise<Game[]>;
  createGame(game: InsertGame): Promise<Game>;
  updateGame(id: string, game: Partial<Game>): Promise<Game | undefined>;
  getGameById(id: string): Promise<Game | undefined>;

  // Rating methods
  getGameRatings(userId: string): Promise<GameRating[]>;
  createGameRating(rating: InsertGameRating): Promise<GameRating>;
  getTopRatedGames(userId: string, limit?: number): Promise<(GameRating & { game: Game })[]>;

  // Session methods
  getGamingSessions(userId: string, limit?: number): Promise<GamingSession[]>;
  createGamingSession(session: InsertGamingSession): Promise<GamingSession>;
  getSessionsFromDate(userId: string, date: Date): Promise<(GamingSession & { game: Game })[]>;

  // Achievement methods
  getUserAchievements(userId: string): Promise<Achievement[]>;
  createAchievement(achievement: InsertAchievement): Promise<Achievement>;

  // Statistics methods
  getUserStats(userId: string): Promise<{
    totalGames: number;
    totalPlaytime: number;
    totalAchievements: number;
    averageRating: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async getPlatform(id: string): Promise<Platform | undefined> {
    const [platform] = await db.select().from(platforms).where(eq(platforms.id, id));
    return platform || undefined;
  }

  async getUserPlatforms(userId: string): Promise<Platform[]> {
    return await db
      .select()
      .from(platforms)
      .where(eq(platforms.userId, userId));
  }

  async getAllPlatforms(): Promise<Platform[]> {
    return await db.select().from(platforms);
  }

  async createPlatform(platform: InsertPlatform): Promise<Platform> {
    const [newPlatform] = await db
      .insert(platforms)
      .values(platform)
      .returning();
    return newPlatform;
  }

  async updatePlatform(id: string, platform: Partial<Platform>): Promise<Platform | undefined> {
    const [updated] = await db
      .update(platforms)
      .set(platform)
      .where(eq(platforms.id, id))
      .returning();
    return updated || undefined;
  }

  async getUserGames(userId: string): Promise<Game[]> {
    return await db
      .select()
      .from(games)
      .where(eq(games.userId, userId))
      .orderBy(desc(games.lastPlayed));
  }

  async createGame(game: InsertGame): Promise<Game> {
    const [newGame] = await db
      .insert(games)
      .values(game)
      .returning();
    return newGame;
  }

  async updateGame(id: string, game: Partial<Game>): Promise<Game | undefined> {
    const [updated] = await db
      .update(games)
      .set(game)
      .where(eq(games.id, id))
      .returning();
    return updated || undefined;
  }

  async getGameById(id: string): Promise<Game | undefined> {
    const [game] = await db.select().from(games).where(eq(games.id, id));
    return game || undefined;
  }

  async getGameRatings(userId: string): Promise<GameRating[]> {
    return await db
      .select()
      .from(gameRatings)
      .where(eq(gameRatings.userId, userId))
      .orderBy(desc(gameRatings.createdAt));
  }

  async createGameRating(rating: InsertGameRating): Promise<GameRating> {
    const [newRating] = await db
      .insert(gameRatings)
      .values(rating)
      .returning();
    return newRating;
  }

  async getTopRatedGames(userId: string, limit = 10): Promise<(GameRating & { game: Game })[]> {
    return await db
      .select()
      .from(gameRatings)
      .innerJoin(games, eq(gameRatings.gameId, games.id))
      .where(eq(gameRatings.userId, userId))
      .orderBy(desc(gameRatings.rating))
      .limit(limit);
  }

  async getGamingSessions(userId: string, limit = 50): Promise<GamingSession[]> {
    return await db
      .select()
      .from(gamingSessions)
      .where(eq(gamingSessions.userId, userId))
      .orderBy(desc(gamingSessions.startTime))
      .limit(limit);
  }

  async createGamingSession(session: InsertGamingSession): Promise<GamingSession> {
    const [newSession] = await db
      .insert(gamingSessions)
      .values(session)
      .returning();
    return newSession;
  }

  async getSessionsFromDate(userId: string, date: Date): Promise<(GamingSession & { game: Game })[]> {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    return await db
      .select()
      .from(gamingSessions)
      .innerJoin(games, eq(gamingSessions.gameId, games.id))
      .where(
        and(
          eq(gamingSessions.userId, userId),
          sql`${gamingSessions.startTime} >= ${startOfDay}`,
          sql`${gamingSessions.startTime} <= ${endOfDay}`
        )
      )
      .orderBy(desc(gamingSessions.startTime));
  }

  async getUserAchievements(userId: string): Promise<Achievement[]> {
    return await db
      .select()
      .from(achievements)
      .where(eq(achievements.userId, userId))
      .orderBy(desc(achievements.unlockedAt));
  }

  async createAchievement(achievement: InsertAchievement): Promise<Achievement> {
    const [newAchievement] = await db
      .insert(achievements)
      .values(achievement)
      .returning();
    return newAchievement;
  }

  async getUserStats(userId: string): Promise<{
    totalGames: number;
    totalPlaytime: number;
    totalAchievements: number;
    averageRating: number;
  }> {
    const [gamesCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(games)
      .where(eq(games.userId, userId));

    const [playtimeSum] = await db
      .select({ sum: sql<number>`coalesce(sum(${games.totalPlaytime}), 0)` })
      .from(games)
      .where(eq(games.userId, userId));

    const [achievementsCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(achievements)
      .where(eq(achievements.userId, userId));

    const [ratingAvg] = await db
      .select({ avg: sql<number>`coalesce(avg(${gameRatings.rating}), 0)` })
      .from(gameRatings)
      .where(eq(gameRatings.userId, userId));

    return {
      totalGames: gamesCount.count,
      totalPlaytime: playtimeSum.sum,
      totalAchievements: achievementsCount.count,
      averageRating: Math.round(ratingAvg.avg * 10) / 10,
    };
  }
}

export const storage = new DatabaseStorage();
