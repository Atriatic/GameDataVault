import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertGameRatingSchema, insertPlatformSchema, insertGameSchema, insertGamingSessionSchema } from "@shared/schema";
import { z } from "zod";
import { platformSyncService } from "./platform-sync";

// Demo platform games data
const getPlatformDemoGames = (platform: string) => {
  const gameLibraries: Record<string, Array<{
    id: string;
    title: string;
    playtime: number;
    achievements: number;
    coverImage: string;
    lastPlayed: Date;
  }>> = {
    nintendo: [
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
    ],
    psn: [
      {
        id: "psn_god_of_war",
        title: "God of War (2018)",
        playtime: 8760, // 146 hours
        achievements: 57,
        coverImage: "https://image.api.playstation.com/vulcan/img/rnd/202010/2618/Y02ljdBodKFBiziorYgqftLE.jpg",
        lastPlayed: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
      },
      {
        id: "psn_spider_man",
        title: "Marvel's Spider-Man",
        playtime: 5940, // 99 hours
        achievements: 41,
        coverImage: "https://image.api.playstation.com/vulcan/ap/rnd/202208/0921/dR9KJAKDW2izPbptHQr6kQ3s.png",
        lastPlayed: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
      },
      {
        id: "psn_last_of_us_2",
        title: "The Last of Us Part II",
        playtime: 3720, // 62 hours
        achievements: 34,
        coverImage: "https://image.api.playstation.com/vulcan/img/rnd/202010/2618/jqbhXjUybwnSNe0YJQTdHOmn.jpg",
        lastPlayed: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), // 10 days ago
      },
      {
        id: "psn_horizon_zero_dawn",
        title: "Horizon Zero Dawn",
        playtime: 6600, // 110 hours
        achievements: 48,
        coverImage: "https://image.api.playstation.com/vulcan/img/rnd/202010/2618/GbCw2RFahxWqqwlwfLXnbktf.jpg",
        lastPlayed: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000), // 14 days ago
      }
    ],
    battlenet: [
      {
        id: "battlenet_overwatch_2",
        title: "Overwatch 2",
        playtime: 15600, // 260 hours
        achievements: 89,
        coverImage: "https://blz-contentstack-images.akamaized.net/v3/assets/blt9c12f249ac15c7ec/blt1a87211b2167a395/634f9db7ac15c7ec76f9b5b0/OW2_Logo_Lockup_Full-Color_Dark-Bkgd.png",
        lastPlayed: new Date(Date.now() - 12 * 60 * 60 * 1000), // 12 hours ago
      },
      {
        id: "battlenet_diablo_4",
        title: "Diablo IV",
        playtime: 7200, // 120 hours
        achievements: 52,
        coverImage: "https://blz-contentstack-images.akamaized.net/v3/assets/blt9c12f249ac15c7ec/blt4c8e353599b4cedc/637f42e9ac15c7ec76f9a9c8/D4_Logo_Final_Lockup_Red_RGB.png",
        lastPlayed: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
      },
      {
        id: "battlenet_wow",
        title: "World of Warcraft",
        playtime: 25200, // 420 hours
        achievements: 156,
        coverImage: "https://blz-contentstack-images.akamaized.net/v3/assets/blt9c12f249ac15c7ec/blt0e563917f6b52a4c/637f42e9ac15c7ec76f9a9ca/WoW_Logo_Final_Lockup_Blue_RGB.png",
        lastPlayed: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000), // 6 days ago
      }
    ],
    origin: [
      {
        id: "origin_apex_legends",
        title: "Apex Legends",
        playtime: 18900, // 315 hours
        achievements: 73,
        coverImage: "https://media.contentapi.ea.com/content/dam/apex-legends/images/2019/01/apex-logo-white.png",
        lastPlayed: new Date(Date.now() - 6 * 60 * 60 * 1000), // 6 hours ago
      },
      {
        id: "origin_battlefield_2042",
        title: "Battlefield 2042",
        playtime: 4320, // 72 hours
        achievements: 28,
        coverImage: "https://media.contentapi.ea.com/content/dam/battlefield/battlefield-2042/images/2021/06/bf-2042-logo-wide-white.png",
        lastPlayed: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000), // 4 days ago
      },
      {
        id: "origin_fifa_24",
        title: "EA SPORTS FC 24",
        playtime: 9600, // 160 hours
        achievements: 64,
        coverImage: "https://media.contentapi.ea.com/content/dam/ea-sports-fc/fc24/images/2023/05/fc24-logo-horiz-white.png",
        lastPlayed: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000), // 8 days ago
      },
      {
        id: "origin_mass_effect",
        title: "Mass Effect Legendary Edition",
        playtime: 12000, // 200 hours
        achievements: 91,
        coverImage: "https://media.contentapi.ea.com/content/dam/mass-effect/images/2021/01/me-legendary-edition-logo-white.png",
        lastPlayed: new Date(Date.now() - 21 * 24 * 60 * 60 * 1000), // 21 days ago
      }
    ]
  };
  
  return gameLibraries[platform.toLowerCase()] || [];
};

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
        const platformName = platform.name.toLowerCase();
        
        // Handle Steam platform with real API
        if (platformName === "steam") {
          // Use the new Steam API sync service
          const result = await platformSyncService.syncPlatform(id);
          syncCount = result.gamesAdded + result.gamesUpdated;
          
          if (!result.success) {
            return res.status(400).json({ 
              message: "Steam sync failed", 
              errors: result.errors 
            });
          }
        } else {
          // Get demo games for other platforms
          let platformGames: Array<{
            id: string;
            title: string;
            playtime: number;
            achievements: number;
            coverImage: string;
            lastPlayed: Date;
          }> = [];
          
          if (["nintendo", "psn", "playstation", "battlenet", "battle.net", "origin", "ea"].includes(platformName)) {
            const platformKey = platformName === "playstation" ? "psn" : 
                               platformName === "battle.net" ? "battlenet" :
                               platformName === "ea" ? "origin" : 
                               platformName;
            platformGames = getPlatformDemoGames(platformKey);
          }
          
          if (platformGames.length > 0) {
            // Sync platform demo data
            for (const gameData of platformGames) {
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
            
            syncCount = platformGames.length;
          } else {
            return res.status(400).json({ 
              message: `${platform.name} integration coming soon` 
            });
          }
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
