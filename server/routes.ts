import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { steamAPI } from "./steam-api";
import { battlenetAPI } from "./battlenet-api";
import { xboxAPI } from "./xbox-api";
// import { igdbAPI } from "./igdb-api";
import { insertGameRatingSchema, insertPlatformSchema, insertGameSchema, insertGamingSessionSchema } from "@shared/schema";
import { z } from "zod";
import { platformSyncService } from "./platform-sync";
import { generateGameRecommendations } from "./recommendation-engine";

export async function registerRoutes(app: Express): Promise<Server> {
  // Xbox authentication routes
  app.use("/api/xbox", (await import("./xbox-auth")).default);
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

  // EA/Origin OAuth Routes
  // Note: EA does not currently provide a public API, but these routes
  // are ready for when EA releases their gaming statistics API

  // Start EA OAuth flow
  app.get("/auth/ea", async (req, res) => {
    try {
      // Check if EA credentials are available
      if (!process.env.EA_CLIENT_ID || !process.env.EA_CLIENT_SECRET) {
        return res.redirect("/platforms?error=ea_api_not_available");
      }
      
      // Import at runtime to avoid startup issues if EA credentials are missing
      const { eaOriginAPI } = await import("./ea-origin-api");
      const authUrl = eaOriginAPI.getAuthorizationUrl();
      res.redirect(authUrl);
    } catch (error) {
      console.error("EA OAuth initiation failed:", error);
      res.redirect("/platforms?error=ea_oauth_failed");
    }
  });

  // Handle EA OAuth callback
  app.get("/auth/ea/callback", async (req, res) => {
    try {
      const { code, state, error } = req.query;

      if (error) {
        console.error("EA OAuth error:", error);
        return res.redirect("/platforms?error=ea_oauth_denied");
      }

      if (!code || typeof code !== 'string') {
        return res.redirect("/platforms?error=ea_oauth_invalid");
      }

      const { eaOriginAPI } = await import("./ea-origin-api");
      
      // Exchange code for token
      const tokenData = await eaOriginAPI.exchangeCodeForToken(code);

      // Find or create EA platform
      let eaPlatform = await storage.getPlatformByType("EA/Origin");
      if (!eaPlatform) {
        eaPlatform = await storage.createPlatform({
          name: "EA/Origin",
          type: "EA/Origin",
          userId: demoUser.id,
          isConnected: true,
          accessToken: tokenData.access_token,
          refreshToken: tokenData.refresh_token,
          lastSync: new Date(),
        });
      } else {
        // Update existing platform with new tokens
        await storage.updatePlatform(eaPlatform.id, {
          isConnected: true,
          accessToken: tokenData.access_token,
          refreshToken: tokenData.refresh_token,
          lastSync: new Date(),
        });
      }

      // Set tokens for API usage
      eaOriginAPI.setAccessToken(tokenData.access_token, tokenData.refresh_token);

      // Test connection and sync data
      const connectionTest = await eaOriginAPI.testConnection();
      if (connectionTest) {
        // Sync gaming data in background
        syncEAGamingData(eaPlatform.id);
      }

      res.redirect("/platforms?success=ea_connected");
    } catch (error) {
      console.error("EA OAuth callback error:", error);
      res.redirect("/platforms?error=ea_connection_failed");
    }
  });

  // Sync EA gaming data
  app.post("/api/platforms/ea/sync", async (req, res) => {
    try {
      if (!demoUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const eaPlatform = await storage.getPlatformByType("EA/Origin");
      if (!eaPlatform || !eaPlatform.isConnected) {
        return res.status(400).json({ message: "EA platform not connected" });
      }

      const syncResult = await syncEAGamingData(eaPlatform.id);
      
      if (syncResult.success) {
        res.json({
          message: "EA data sync successful",
          gamesImported: syncResult.gamesImported,
          achievementsImported: syncResult.achievementsImported
        });
      } else {
        res.status(500).json({
          message: "EA data sync failed",
          error: syncResult.error
        });
      }
    } catch (error) {
      console.error("EA sync error:", error);
      res.status(500).json({ message: "EA sync failed" });
    }
  });

  // Background function to sync EA gaming data
  async function syncEAGamingData(platformId: string): Promise<{
    success: boolean;
    gamesImported?: number;
    achievementsImported?: number;
    error?: string;
  }> {
    try {
      const { eaOriginAPI } = await import("./ea-origin-api");
      
      // Get gaming data from EA
      const gamingData = await eaOriginAPI.getUserGamingData(platformId);
      
      let gamesImported = 0;
      let achievementsImported = 0;

      // Import games
      for (const gameData of gamingData.games) {
        try {
          // Check if game already exists
          const existingGame = await storage.getGameByExternalId(gameData.externalId!, platformId);
          
          if (!existingGame) {
            // Create new game
            const newGame = await storage.createGame({
              ...gameData,
              userId: demoUser.id,
              platformId: platformId,
            } as any);
            
            // Try to enrich with IGDB data
            try {
              const { igdbAPI } = await import("./igdb-api");
              await igdbAPI.enrichGameData(newGame.id, gameData.title!);
            } catch (enrichError) {
              console.warn(`IGDB enrichment failed for ${gameData.title}:`, enrichError);
            }
            
            gamesImported++;
          } else {
            // Update existing game with latest playtime
            await storage.updateGame(existingGame.id, {
              totalPlaytime: gameData.totalPlaytime,
              lastPlayed: gameData.lastPlayed,
            });
          }
        } catch (gameError) {
          console.warn(`Failed to import game ${gameData.title}:`, gameError);
        }
      }

      // Import achievements
      for (const achievementData of gamingData.achievements) {
        try {
          // Find the corresponding game
          const game = await storage.getGameByExternalId(achievementData.gameId!, platformId);
          if (game) {
            // Check if achievement already exists
            const existingAchievement = await storage.getAchievementByName(
              game.id, 
              achievementData.name!
            );
            
            if (!existingAchievement) {
              await storage.createAchievement({
                ...achievementData,
                gameId: game.id,
                userId: demoUser.id,
              } as any);
              achievementsImported++;
            }
          }
        } catch (achievementError) {
          console.warn(`Failed to import achievement ${achievementData.name}:`, achievementError);
        }
      }

      // Update platform last sync
      await storage.updatePlatform(platformId, { lastSync: new Date() });

      return {
        success: true,
        gamesImported,
        achievementsImported
      };
    } catch (error) {
      console.error("EA gaming data sync failed:", error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Xbox/Microsoft OAuth Routes
  // Start Xbox OAuth flow
  app.get("/auth/xbox", async (req, res) => {
    try {
      // Check if Xbox credentials are available
      if (!process.env.XBOX_CLIENT_ID || !process.env.XBOX_CLIENT_SECRET) {
        return res.redirect("/platforms?error=xbox_api_not_available");
      }
      
      const authUrl = xboxAPI.getAuthorizationUrl();
      res.redirect(authUrl);
    } catch (error) {
      console.error("Xbox OAuth initiation failed:", error);
      res.redirect("/platforms?error=xbox_oauth_failed");
    }
  });

  // Handle Xbox OAuth callback
  app.get("/auth/xbox/callback", async (req, res) => {
    try {
      const { code, state, error } = req.query;

      if (error) {
        console.error("Xbox OAuth error:", error);
        const errorMessage = typeof error === 'string' ? error : 'unknown_error';
        return res.redirect(`/platforms?error=xbox_oauth_denied&details=${encodeURIComponent(errorMessage)}`);
      }

      if (!code || typeof code !== 'string') {
        return res.redirect("/platforms?error=xbox_oauth_invalid");
      }
      
      // Exchange code for token
      const tokenData = await xboxAPI.exchangeCodeForToken(code);
      
      console.log("Xbox OAuth successful, received tokens");

      // Find or create Xbox platform
      let xboxPlatform = await storage.getPlatformByType("Xbox");
      if (!xboxPlatform) {
        xboxPlatform = await storage.createPlatform({
          name: "Xbox",
          type: "Xbox", 
          userId: demoUser.id,
          isConnected: true,
          accessToken: tokenData.access_token,
          refreshToken: tokenData.refresh_token,
          lastSync: new Date(),
        });
      } else {
        // Update existing platform with new tokens
        await storage.updatePlatform(xboxPlatform.id, {
          isConnected: true,
          accessToken: tokenData.access_token,
          refreshToken: tokenData.refresh_token,
          lastSync: new Date(),
        });
      }

      // Set tokens for API usage
      xboxAPI.setAccessToken(tokenData.access_token, tokenData.refresh_token);

      // Test connection and sync data
      const connectionTest = await xboxAPI.testConnection();
      if (connectionTest) {
        console.log("Xbox Live connection successful, starting data sync...");
        // Sync gaming data in background
        syncXboxGamingData(xboxPlatform.id);
      }

      res.redirect("/platforms?success=xbox_connected");
    } catch (error) {
      console.error("Xbox OAuth callback error:", error);
      res.redirect("/platforms?error=xbox_connection_failed");
    }
  });

  // Sync Xbox gaming data
  app.post("/api/platforms/xbox/sync", async (req, res) => {
    try {
      if (!demoUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const xboxPlatform = await storage.getPlatformByType("Xbox");
      if (!xboxPlatform || !xboxPlatform.isConnected) {
        return res.status(400).json({ message: "Xbox platform not connected" });
      }

      const syncResult = await syncXboxGamingData(xboxPlatform.id);
      
      if (syncResult.success) {
        res.json({
          message: "Xbox data sync successful",
          gamesImported: syncResult.gamesImported,
          achievementsImported: syncResult.achievementsImported
        });
      } else {
        res.status(500).json({
          message: "Xbox data sync failed",
          error: syncResult.error
        });
      }
    } catch (error) {
      console.error("Xbox sync error:", error);
      res.status(500).json({ message: "Xbox sync failed" });
    }
  });

  // Background function to sync Xbox gaming data
  async function syncXboxGamingData(platformId: string): Promise<{
    success: boolean;
    gamesImported?: number;
    achievementsImported?: number;
    error?: string;
  }> {
    try {
      // Get gaming data from Xbox
      const gamingData = await xboxAPI.getUserGamingData(platformId);
      
      let gamesImported = 0;
      let achievementsImported = 0;

      // Import games
      for (const gameData of gamingData.games) {
        try {
          // Check if game already exists
          const existingGame = await storage.getGameByExternalId(gameData.externalId!, platformId);
          
          if (!existingGame) {
            // Create new game
            const newGame = await storage.createGame({
              ...gameData,
              userId: demoUser.id,
              platformId: platformId,
            } as any);
            
            // Try to enrich with IGDB data
            try {
              const { igdbAPI } = await import("./igdb-api");
              await igdbAPI.enrichGameData(newGame.id, gameData.title!);
            } catch (enrichError) {
              console.warn(`IGDB enrichment failed for ${gameData.title}:`, enrichError);
            }
            
            gamesImported++;
          } else {
            // Update existing game with latest playtime
            await storage.updateGame(existingGame.id, {
              totalPlaytime: gameData.totalPlaytime,
              lastPlayed: gameData.lastPlayed,
            });
          }
        } catch (gameError) {
          console.warn(`Failed to import game ${gameData.title}:`, gameError);
        }
      }

      // Import achievements
      for (const achievementData of gamingData.achievements) {
        try {
          // Find the corresponding game
          const game = await storage.getGameByExternalId(achievementData.gameId!, platformId);
          if (game) {
            // Check if achievement already exists
            const existingAchievement = await storage.getAchievementByName(
              game.id, 
              achievementData.name!
            );
            
            if (!existingAchievement) {
              await storage.createAchievement({
                ...achievementData,
                gameId: game.id,
                userId: demoUser.id,
              } as any);
              achievementsImported++;
            }
          }
        } catch (achievementError) {
          console.warn(`Failed to import achievement ${achievementData.name}:`, achievementError);
        }
      }

      // Update platform last sync
      await storage.updatePlatform(platformId, { lastSync: new Date() });

      return {
        success: true,
        gamesImported,
        achievementsImported
      };
    } catch (error) {
      console.error("Xbox gaming data sync failed:", error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  const httpServer = createServer(app);
  return httpServer;
}