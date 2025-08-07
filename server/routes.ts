import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertGameRatingSchema, insertPlatformSchema, insertGameSchema, insertGamingSessionSchema } from "@shared/schema";
import { z } from "zod";
import { platformSyncService } from "./platform-sync";
import { generateGameRecommendations } from "./recommendation-engine";

export async function registerRoutes(app: Express): Promise<Server> {
  // Create a demo user for development
  let demoUser: any;
  try {
    demoUser = await storage.getUserByUsername("demo");
    if (!demoUser) {
      demoUser = await storage.createUser({
        username: "demo",
        email: "demo@gamestats.com",
        displayName: "Demo User",
        level: 1,
        totalPlaytime: 0,
      });
    }
  } catch (error) {
    console.error("Error creating demo user:", error);
  }

  // Get user stats
  app.get("/api/stats", async (req, res) => {
    try {
      if (!demoUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const stats = await storage.getUserStats(demoUser.id);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  // Get user platforms
  app.get("/api/platforms", async (req, res) => {
    try {
      if (!demoUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const platforms = await storage.getUserPlatforms(demoUser.id);
      res.json(platforms);
    } catch (error) {
      console.error("Error fetching platforms:", error);
      res.status(500).json({ message: "Failed to fetch platforms" });
    }
  });

  // Connect platform
  app.post("/api/platforms", async (req, res) => {
    try {
      if (!demoUser) {
        return res.status(404).json({ message: "User not found" });
      }

      // Extract Steam ID from apiKey if provided in combined format
      let apiKey = req.body.apiKey;
      let steamId = req.body.steamId;
      
      if (req.body.name === "Steam" && apiKey && apiKey.includes(":")) {
        const [extractedApiKey, extractedSteamId] = apiKey.split(":");
        apiKey = extractedApiKey;
        steamId = extractedSteamId;
      }

      const validatedData = insertPlatformSchema.parse({
        ...req.body,
        apiKey,
        steamId,
        userId: demoUser.id,
      });
      
      const platform = await storage.createPlatform(validatedData);
      res.json(platform);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error creating platform:", error);
      res.status(500).json({ message: "Failed to create platform" });
    }
  });

  // Platform sync endpoint
  app.post("/api/platforms/:platformId/sync", async (req, res) => {
    try {
      const { platformId } = req.params;
      
      if (!demoUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const platform = await storage.getPlatform(platformId);
      if (!platform) {
        return res.status(404).json({ message: "Platform not found" });
      }

      // Use platform sync service for actual API integration
      const result = await platformSyncService.syncPlatform(platform.id, demoUser.id);
      
      if (result.success) {
        res.json({ 
          message: "Platform sync successful", 
          gamesAdded: result.gamesAdded,
          updatedAt: new Date().toISOString()
        });
      } else {
        res.status(400).json({ 
          message: "Steam sync failed", 
          errors: result.errors 
        });
      }
    } catch (error) {
      console.error("Error syncing platform:", error);
      res.status(500).json({ message: "Failed to sync platform" });
    }
  });

  // Update platform connection status
  app.patch("/api/platforms/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const platform = await storage.updatePlatform(id, req.body);
      
      if (!platform) {
        return res.status(404).json({ message: "Platform not found" });
      }
      
      res.json(platform);
    } catch (error) {
      console.error("Error updating platform:", error);
      res.status(500).json({ message: "Failed to update platform" });
    }
  });

  // Get user games
  app.get("/api/games", async (req, res) => {
    try {
      if (!demoUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const games = await storage.getUserGames(demoUser.id);
      res.json(games);
    } catch (error) {
      console.error("Error fetching games:", error);
      res.status(500).json({ message: "Failed to fetch games" });
    }
  });

  // Get top rated games
  app.get("/api/games/top-rated", async (req, res) => {
    try {
      if (!demoUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const ratings = await storage.getTopRatedGames(demoUser.id);
      res.json(ratings);
    } catch (error) {
      console.error("Error fetching top rated games:", error);
      res.status(500).json({ message: "Failed to fetch top rated games" });
    }
  });

  // Rate a game
  app.post("/api/games/:gameId/rating", async (req, res) => {
    try {
      if (!demoUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const { gameId } = req.params;
      const validatedData = insertGameRatingSchema.parse({
        ...req.body,
        gameId,
        userId: demoUser.id,
      });

      const rating = await storage.createOrUpdateGameRating(validatedData);
      res.json(rating);
    } catch (error) {
      console.error("Error creating/updating game rating:", error);
      res.status(500).json({ message: "Failed to save game rating" });
    }
  });

  // Update a game rating
  app.put("/api/games/:gameId/rating", async (req, res) => {
    try {
      if (!demoUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const { gameId } = req.params;
      const validatedData = insertGameRatingSchema.parse({
        ...req.body,
        gameId,
        userId: demoUser.id,
      });

      const rating = await storage.createOrUpdateGameRating(validatedData);
      res.json(rating);
    } catch (error) {
      console.error("Error updating game rating:", error);
      res.status(500).json({ message: "Failed to update game rating" });
    }
  });

  // Create game rating
  app.post("/api/ratings", async (req, res) => {
    try {
      if (!demoUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const validatedData = insertGameRatingSchema.parse({
        ...req.body,
        userId: demoUser.id,
      });
      
      const rating = await storage.createOrUpdateGameRating(validatedData);
      res.json(rating);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error creating game rating:", error);
      res.status(500).json({ message: "Failed to create rating" });
    }
  });

  // Get personalized game recommendations
  app.get("/api/recommendations", async (req, res) => {
    try {
      if (!demoUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const recommendations = await generateGameRecommendations(demoUser.id, storage);
      res.json(recommendations);
    } catch (error) {
      console.error("Error generating recommendations:", error);
      res.status(500).json({ error: "Failed to generate recommendations" });
    }
  });

  // Get gaming memories (Heute vor X Jahren)
  app.get("/api/memories", async (req, res) => {
    try {
      if (!demoUser) {
        return res.status(404).json({ message: "User not found" });
      }

      // Gaming memories are currently empty - will be populated after platform sync
      const memories: any[] = [];
      res.json(memories);
    } catch (error) {
      console.error("Error fetching memories:", error);
      res.status(500).json({ message: "Failed to fetch memories" });
    }
  });

  // Sync achievement timestamps
  app.post("/api/achievements/sync", async (req, res) => {
    try {
      if (!demoUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const { achievementSync } = await import('./achievement-sync');
      const results = await achievementSync.syncAllAchievements(demoUser.id);
      
      res.json(results);
    } catch (error) {
      console.error("Error syncing achievement timestamps:", error);
      res.status(500).json({ message: "Failed to sync achievement timestamps" });
    }
  });

  // Enrich games with IGDB data
  app.post("/api/games/enrich", async (req, res) => {
    try {
      if (!demoUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const { igdbApi } = await import('./igdb-api');
      const games = await storage.getUserGames(demoUser.id);
      
      // Filter games that haven't been enriched yet
      const unenrichedGames = games.filter(game => !game.igdbEnriched);
      
      if (unenrichedGames.length === 0) {
        return res.json({ 
          message: "All games are already enriched with IGDB data",
          enriched: 0,
          total: games.length
        });
      }
      
      console.log(`Starting IGDB enrichment for ${unenrichedGames.length} games...`);
      const enrichmentData = await igdbApi.batchEnrichGames(unenrichedGames);
      
      // Update games with enriched data
      let updatedCount = 0;
      for (const [gameId, enrichment] of enrichmentData.entries()) {
        try {
          await storage.updateGame(gameId, { 
            ...enrichment, 
            igdbEnriched: true 
          });
          updatedCount++;
        } catch (error) {
          console.error(`Failed to update game ${gameId}:`, error);
        }
      }
      
      res.json({ 
        message: `IGDB enrichment completed: ${updatedCount} games updated`,
        enriched: updatedCount,
        total: games.length
      });
    } catch (error) {
      console.error("Error enriching games with IGDB data:", error);
      res.status(500).json({ message: "Failed to enrich games with IGDB data" });
    }
  });

  // Get detailed stats for charts
  app.get("/api/stats/charts", async (req, res) => {
    try {
      if (!demoUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const [games, achievements, platforms] = await Promise.all([
        storage.getUserGames(demoUser.id),
        storage.getUserAchievements(demoUser.id),
        storage.getUserPlatforms(demoUser.id)
      ]);

      // Spielzeit-Verlauf basierend auf firstPlayed Daten
      const playtimeTimeline = games
        .filter(game => game.firstPlayed && game.totalPlaytime)
        .reduce((acc, game) => {
          const year = game.firstPlayed!.getFullYear();
          const month = `${year}-${String(game.firstPlayed!.getMonth() + 1).padStart(2, '0')}`;
          
          if (!acc[month]) {
            acc[month] = { month, hours: 0 };
          }
          acc[month].hours += Math.round((game.totalPlaytime || 0) / 60);
          return acc;
        }, {} as Record<string, { month: string, hours: number }>);

      const playtimeData = Object.values(playtimeTimeline)
        .sort((a, b) => a.month.localeCompare(b.month))
        .slice(-12); // Letzte 12 Monate

      // Plattform-Verteilung basierend auf echten Daten
      const platformStats = platforms.map(platform => {
        const platformGames = games.filter(game => game.platformId === platform.id);
        const totalPlaytime = platformGames.reduce((sum, game) => sum + (game.totalPlaytime || 0), 0);
        
        return {
          name: platform.name,
          value: Math.round(totalPlaytime / 60), // Stunden
          games: platformGames.length
        };
      }).filter(stat => stat.value > 0);

      // Achievement-Jahr-Statistik
      const achievementsByYear = achievements
        .filter(achievement => achievement.unlockedAt)
        .reduce((acc, achievement) => {
          const year = achievement.unlockedAt!.getFullYear();
          acc[year] = (acc[year] || 0) + 1;
          return acc;
        }, {} as Record<number, number>);

      const achievementYearData = Object.entries(achievementsByYear)
        .map(([year, count]) => ({ year: parseInt(year), achievements: count }))
        .sort((a, b) => a.year - b.year);

      res.json({
        playtimeTimeline: playtimeData,
        platformDistribution: platformStats,
        achievementsByYear: achievementYearData
      });
    } catch (error) {
      console.error("Error fetching chart stats:", error);
      res.status(500).json({ message: "Failed to fetch chart stats" });
    }
  });

  // Get user ratings
  app.get("/api/ratings", async (req, res) => {
    try {
      if (!demoUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const ratings = await storage.getGameRatings(demoUser.id);
      res.json(ratings);
    } catch (error) {
      console.error("Error fetching ratings:", error);
      res.status(500).json({ message: "Failed to fetch ratings" });
    }
  });

  // Get achievements for a specific game
  app.get("/api/achievements", async (req, res) => {
    try {
      if (!demoUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const { gameId } = req.query;
      
      if (gameId && typeof gameId === 'string') {
        // Get achievements for specific game
        const achievements = await storage.getGameAchievements(gameId);
        res.json(achievements);
      } else {
        // Get all user achievements if no gameId specified
        const achievements = await storage.getUserAchievements(demoUser.id);
        res.json(achievements);
      }
    } catch (error) {
      console.error("Error fetching achievements:", error);
      res.status(500).json({ message: "Failed to fetch achievements" });
    }
  });

  // Get achievements grouped by date
  app.get("/api/achievements/timeline", async (req, res) => {
    try {
      if (!demoUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const achievements = await storage.getUserAchievements(demoUser.id);
      
      // Group achievements by unlock date
      const timelineData = achievements.reduce((acc: any, achievement) => {
        if (!achievement.unlockedAt) return acc;
        
        const dateKey = achievement.unlockedAt.toISOString().split('T')[0];
        if (!acc[dateKey]) {
          acc[dateKey] = [];
        }
        acc[dateKey].push(achievement);
        return acc;
      }, {});

      // Sort by date, newest first
      const sortedTimeline = Object.entries(timelineData)
        .sort(([a], [b]) => new Date(b).getTime() - new Date(a).getTime())
        .map(([date, achievements]) => ({
          date,
          count: (achievements as any[]).length,
          achievements
        }));

      res.json(sortedTimeline);
    } catch (error) {
      console.error("Error fetching achievement timeline:", error);
      res.status(500).json({ message: "Failed to fetch achievement timeline" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}