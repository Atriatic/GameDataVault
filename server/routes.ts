import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertGameRatingSchema, insertPlatformSchema, insertGameSchema, insertGamingSessionSchema } from "@shared/schema";
import { z } from "zod";
// Import platform sync service - will be dynamically imported
// import { platformSyncService } from "./platform-sync";

// Demo Nintendo games data
const getNintendoDemoGames = () => [
  {
    id: "nintendo_zelda_botw",
    title: "The Legend of Zelda: Breath of the Wild",
    playtime: 12480, // 208 hours
    achievements: 76,
    coverImage: "https://assets.nintendo.com/image/upload/c_fill,w_1200/q_75/f_auto/fl_lossy/v1/ncom/software/switch/70010000000025/7137262b5a64d921e193653f8aa0b722925abc5680380ca0e18a5cfd91697f58",
    lastPlayed: new Date(Date.now() - 24 * 60 * 60 * 1000), // yesterday
  },
  {
    id: "nintendo_mario_odyssey", 
    title: "Super Mario Odyssey",
    playtime: 4560, // 76 hours
    achievements: 42,
    coverImage: "https://assets.nintendo.com/image/upload/c_fill,w_1200/q_75/f_auto/fl_lossy/v1/ncom/software/switch/70010000000054/a28ac5c5e75c5074c1ed04f83d5b6b789d64dc5ee23eb7a1e46f9f78ce8f61e1",
    lastPlayed: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
  },
  {
    id: "nintendo_splatoon3",
    title: "Splatoon 3", 
    playtime: 1680, // 28 hours
    achievements: 23,
    coverImage: "https://assets.nintendo.com/image/upload/c_fill,w_1200/q_75/f_auto/fl_lossy/v1/ncom/software/switch/70010000000449/776b85bb5a8e50b368c83fd5e54b2ab3e88d46c34ec4f26346e9b8cc39e8b5d5",
    lastPlayed: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 1 week ago
  }
];

// Function to generate gaming sessions for demo
const generateGamingSessions = (gameId: string, gameTitle: string) => {
  const sessions = [];
  const now = new Date();
  
  for (let i = 0; i < 5; i++) {
    const daysAgo = Math.floor(Math.random() * 30) + 1;
    const yearsAgoOptions = [1, 2, 3, 4, 5];
    const yearsAgo = yearsAgoOptions[Math.floor(Math.random() * yearsAgoOptions.length)];
    
    const sessionDate = new Date(now.getTime() - (daysAgo * 24 * 60 * 60 * 1000) - (yearsAgo * 365 * 24 * 60 * 60 * 1000));
    const duration = Math.floor(Math.random() * 180) + 30; // 30-210 minutes
    
    sessions.push({
      gameId,
      gameTitle,
      startTime: sessionDate,
      endTime: new Date(sessionDate.getTime() + duration * 60 * 1000),
      duration,
      achievementsEarned: Math.floor(Math.random() * 3),
    });
  }
  
  return sessions;
};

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
      const memories: any[] = [];
      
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

  // Sync platform data with real platform APIs
  app.post("/api/platforms/:id/sync", async (req, res) => {
    try {
      const { id } = req.params;
      const { steamId, apiKey } = req.body;
      
      if (!demoUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Get platform details
      const platforms = await storage.getUserPlatforms(demoUser.id);
      const platform = platforms.find(p => p.id === id);
      
      if (!platform) {
        return res.status(404).json({ message: "Platform not found" });
      }
      
      let syncCount = 0;
      
      try {
        if (platform.name.toLowerCase() === "nintendo") {
          // Sync Nintendo demo data
          const nintendoGames = getNintendoDemoGames();
          
          for (const gameData of nintendoGames) {
            // Check if game already exists
            const existingGames = await storage.getUserGames(demoUser.id);
            const existingGame = existingGames.find(g => g.externalId === gameData.id);
            
            if (existingGame) {
              // Update existing game
              await storage.updateGame(existingGame.id, {
                totalPlaytime: gameData.playtime,
                achievements: gameData.achievements,
                lastPlayed: gameData.lastPlayed,
                coverImage: gameData.coverImage,
              });
            } else {
              // Create new game
              const newGame = await storage.createGame({
                title: gameData.title,
                platformId: id,
                externalId: gameData.id,
                coverImage: gameData.coverImage,
                totalPlaytime: gameData.playtime,
                achievements: gameData.achievements,
                userId: demoUser.id,
                firstPlayed: gameData.lastPlayed || new Date(),
                lastPlayed: gameData.lastPlayed,
              });
              
              // Create gaming sessions for this game
              const sessions = generateGamingSessions(newGame.id, gameData.title);
              for (const sessionData of sessions) {
                await storage.createGamingSession({
                  gameId: newGame.id,
                  userId: demoUser.id,
                  startTime: sessionData.startTime,
                  endTime: sessionData.endTime,
                  duration: sessionData.duration,
                  achievementsEarned: sessionData.achievementsEarned,
                });
              }
            }
          }
          
          syncCount = nintendoGames.length;
        } else if (platform.name.toLowerCase() === "steam") {
          return res.status(400).json({ 
            message: "Steam sync requires API integration - feature coming soon" 
          });
        }
        
        // Update platform sync status
        const updatedPlatform = await storage.updatePlatform(id, {
          lastSync: new Date(),
          isConnected: true,
        });
        
        res.json({ 
          message: `Sync completed - ${syncCount} games updated`, 
          platform: updatedPlatform,
          gamesUpdated: syncCount
        });
      } catch (syncError) {
        console.error("Sync error:", syncError);
        
        await storage.updatePlatform(id, {
          isConnected: false,
        });
        
        res.status(500).json({ 
          message: "Sync failed: " + (syncError as Error).message,
          error: true
        });
      }
    } catch (error) {
      console.error("Error syncing platform:", error);
      res.status(500).json({ message: "Failed to sync platform" });
    }
  });

  // Create Nintendo platform connection
  app.post("/api/platforms/nintendo/connect", async (req, res) => {
    try {
      if (!demoUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Check if Nintendo platform already exists
      const platforms = await storage.getUserPlatforms(demoUser.id);
      let nintendoPlatform = platforms.find(p => p.name.toLowerCase() === "nintendo");
      
      if (!nintendoPlatform) {
        nintendoPlatform = await storage.createPlatform({
          name: "Nintendo",
          apiKey: "nintendo_demo_token", 
          isConnected: false,
          userId: demoUser.id,
        });
      }
      
      res.json({ 
        message: "Nintendo platform connected", 
        platform: nintendoPlatform 
      });
    } catch (error) {
      console.error("Error connecting Nintendo platform:", error);
      res.status(500).json({ message: "Failed to connect Nintendo platform" });
    }
  });

  // Create Steam platform connection
  app.post("/api/platforms/steam/connect", async (req, res) => {
    try {
      const { apiKey, steamId } = req.body;
      
      if (!demoUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      if (!apiKey || !steamId) {
        return res.status(400).json({ 
          message: "Steam API key and Steam ID are required" 
        });
      }
      
      // Check if Steam platform already exists
      const platforms = await storage.getUserPlatforms(demoUser.id);
      let steamPlatform = platforms.find(p => p.name.toLowerCase() === "steam");
      
      if (!steamPlatform) {
        steamPlatform = await storage.createPlatform({
          name: "Steam",
          apiKey: apiKey,
          isConnected: false,
          userId: demoUser.id,
        });
      } else {
        // Update existing platform with new API key
        steamPlatform = await storage.updatePlatform(steamPlatform.id, {
          apiKey: apiKey,
          isConnected: false,
        });
      }
      
      res.json({ 
        message: "Steam platform connected", 
        platform: steamPlatform 
      });
    } catch (error) {
      console.error("Error connecting Steam platform:", error);
      res.status(500).json({ message: "Failed to connect Steam platform" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
