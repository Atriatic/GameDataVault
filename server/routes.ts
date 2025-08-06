import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertGameRatingSchema, insertPlatformSchema, insertGameSchema, insertGamingSessionSchema } from "@shared/schema";
import { z } from "zod";
import { platformSyncService } from "./platform-sync";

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
      
      const rating = await storage.createGameRating(validatedData);
      res.json(rating);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error creating game rating:", error);
      res.status(500).json({ message: "Failed to create rating" });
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

  // Get achievements with timestamps
  app.get("/api/achievements", async (req, res) => {
    try {
      if (!demoUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const achievements = await storage.getUserAchievements(demoUser.id);
      res.json(achievements);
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