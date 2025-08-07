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
  createOrUpdateGameRating(rating: InsertGameRating): Promise<GameRating>;
  getTopRatedGames(userId: string, limit?: number): Promise<(GameRating & { game: Game })[]>;

  // Session methods
  getGamingSessions(userId: string, limit?: number): Promise<GamingSession[]>;
  createGamingSession(session: InsertGamingSession): Promise<GamingSession>;
  getSessionsFromDate(userId: string, date: Date): Promise<(GamingSession & { game: Game })[]>;

  // Achievement methods
  getUserAchievements(userId: string): Promise<Achievement[]>;
  getGameAchievements(gameId: string): Promise<Achievement[]>;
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

  async getGameAchievements(gameId: string): Promise<Achievement[]> {
    return await db
      .select()
      .from(achievements)
      .where(eq(achievements.gameId, gameId));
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

  async createOrUpdateGameRating(insertRating: InsertGameRating): Promise<GameRating> {
    // First try to find existing rating
    const [existingRating] = await db
      .select()
      .from(gameRatings)
      .where(and(
        eq(gameRatings.gameId, insertRating.gameId),
        eq(gameRatings.userId, insertRating.userId)
      ));

    if (existingRating) {
      // Update existing rating
      const [updatedRating] = await db
        .update(gameRatings)
        .set({
          rating: insertRating.rating,
          review: insertRating.review,
          isFavorite: insertRating.isFavorite
        })
        .where(and(
          eq(gameRatings.gameId, insertRating.gameId),
          eq(gameRatings.userId, insertRating.userId)
        ))
        .returning();
      return updatedRating;
    } else {
      // Create new rating
      const [newRating] = await db
        .insert(gameRatings)
        .values(insertRating)
        .returning();
      return newRating;
    }
  }

  async getTopRatedGames(userId: string, limit = 10): Promise<(GameRating & { game: Game })[]> {
    const results = await db
      .select({
        id: gameRatings.id,
        createdAt: gameRatings.createdAt,
        userId: gameRatings.userId,
        gameId: gameRatings.gameId,
        rating: gameRatings.rating,
        review: gameRatings.review,
        isFavorite: gameRatings.isFavorite,
        updatedAt: gameRatings.updatedAt,
        game: {
          id: games.id,
          title: games.title,
          platformId: games.platformId,
          externalId: games.externalId,
          coverImage: games.coverImage,
          totalPlaytime: games.totalPlaytime,
          achievements: games.achievements,
          userId: games.userId,
          firstPlayed: games.firstPlayed,
          lastPlayed: games.lastPlayed
        }
      })
      .from(gameRatings)
      .innerJoin(games, eq(gameRatings.gameId, games.id))
      .where(eq(gameRatings.userId, userId))
      .orderBy(desc(gameRatings.rating))
      .limit(limit);

    return results as (GameRating & { game: Game })[];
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

    const results = await db
      .select({
        id: gamingSessions.id,
        userId: gamingSessions.userId,
        gameId: gamingSessions.gameId,
        startTime: gamingSessions.startTime,
        endTime: gamingSessions.endTime,
        duration: gamingSessions.duration,
        achievementsEarned: gamingSessions.achievementsEarned,
        game: {
          id: games.id,
          title: games.title,
          platformId: games.platformId,
          externalId: games.externalId,
          coverImage: games.coverImage,
          totalPlaytime: games.totalPlaytime,
          achievements: games.achievements,
          userId: games.userId,
          firstPlayed: games.firstPlayed,
          lastPlayed: games.lastPlayed
        }
      })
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

    return results as (GamingSession & { game: Game })[];
  }

  async getUserAchievements(userId: string): Promise<Achievement[]> {
    return await db
      .select()
      .from(achievements)
      .where(eq(achievements.userId, userId))
      .orderBy(desc(achievements.unlockedAt));
  }

  async createAchievement(achievement: InsertAchievement): Promise<Achievement> {
    try {
      const [newAchievement] = await db
        .insert(achievements)
        .values(achievement)
        .returning();
      return newAchievement;
    } catch (error) {
      // Handle duplicate achievements
      console.log('Achievement already exists, skipping...');
      throw error;
    }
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

  async getAllGames(): Promise<Game[]> {
    return await db.select().from(games);
  }

  async getUserRatings(userId: string): Promise<GameRating[]> {
    return await db
      .select()
      .from(gameRatings)
      .where(eq(gameRatings.userId, userId));
  }
}

export const storage = new DatabaseStorage();
