import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertGameRatingSchema, insertPlatformSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Create a demo user for development
  let demoUser;
  try {
    demoUser = await storage.getUserByUsername("demo");
    if (!demoUser) {
      demoUser = await storage.createUser({
        username: "demo",
        email: "demo@gamestats.com",
        displayName: "Demo User",
        level: 42,
        totalPlaytime: 170820, // in minutes (2847 hours)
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

      const validatedData = insertPlatformSchema.parse({
        ...req.body,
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

      const topRated = await storage.getTopRatedGames(demoUser.id, 5);
      res.json(topRated);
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
      
      const rating = await storage.createGameRating(validatedData);
      res.json(rating);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error creating rating:", error);
      res.status(500).json({ message: "Failed to create rating" });
    }
  });

  // Get gaming memories (sessions from this date in previous years)
  app.get("/api/memories", async (req, res) => {
    try {
      if (!demoUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const today = new Date();
      const memories = [];
      
      // Check for memories from 1-5 years ago
      for (let yearsAgo = 1; yearsAgo <= 5; yearsAgo++) {
        const memoryDate = new Date(today);
        memoryDate.setFullYear(today.getFullYear() - yearsAgo);
        
        const sessions = await storage.getSessionsFromDate(demoUser.id, memoryDate);
        
        sessions.forEach(session => {
          memories.push({
            ...session,
            yearsAgo,
            date: memoryDate,
          });
        });
      }

      res.json(memories);
    } catch (error) {
      console.error("Error fetching memories:", error);
      res.status(500).json({ message: "Failed to fetch memories" });
    }
  });

  // Get recent gaming sessions
  app.get("/api/sessions/recent", async (req, res) => {
    try {
      if (!demoUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const sessions = await storage.getGamingSessions(demoUser.id, 10);
      res.json(sessions);
    } catch (error) {
      console.error("Error fetching recent sessions:", error);
      res.status(500).json({ message: "Failed to fetch recent sessions" });
    }
  });

  // Sync platform data (placeholder for real platform integrations)
  app.post("/api/platforms/:id/sync", async (req, res) => {
    try {
      const { id } = req.params;
      
      // This would integrate with actual platform APIs
      // For now, just update the last sync time
      const platform = await storage.updatePlatform(id, {
        lastSync: new Date(),
        isConnected: true,
      });
      
      if (!platform) {
        return res.status(404).json({ message: "Platform not found" });
      }
      
      res.json({ message: "Sync completed", platform });
    } catch (error) {
      console.error("Error syncing platform:", error);
      res.status(500).json({ message: "Failed to sync platform" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
