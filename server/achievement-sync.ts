import SteamAPI, { type SteamConfig } from './steam-api';
import BattleNetAPI, { type BattleNetConfig } from './battlenet-api';
import { storage } from './storage';

export class AchievementSync {
  /**
   * Sync achievement timestamps from Steam API for games with significant playtime
   */
  async syncSteamAchievements(userId: string, steamConfig: SteamConfig): Promise<{
    totalAchievements: number,
    gamesProcessed: number,
    errors: string[]
  }> {
    console.log('Starting Steam achievement timestamp sync...');
    
    const steamAPI = new SteamAPI(steamConfig);
    const results = {
      totalAchievements: 0,
      gamesProcessed: 0,
      errors: []
    };

    try {
      // Get user's Steam games with significant playtime (>30 minutes)
      const userGames = await storage.getUserGames(userId);
      const steamGames = userGames.filter(game => 
        game.externalId && 
        !game.externalId.startsWith('battlenet-') &&
        (game.totalPlaytime || 0) > 30
      );

      console.log(`Found ${steamGames.length} Steam games with significant playtime`);

      for (const game of steamGames) {
        try {
          console.log(`Collecting achievement timestamps for ${game.title}...`);
          
          const achievementData = await steamAPI.getPlayerAchievements(parseInt(game.externalId));
          
          if (achievementData && achievementData.unlockedWithTimestamps.length > 0) {
            // Store detailed achievement data with timestamps
            for (const achievement of achievementData.unlockedWithTimestamps) {
              try {
                await storage.createAchievement({
                  userId: userId,
                  gameId: game.id,
                  name: achievement.name,
                  description: achievement.description,
                  externalId: achievement.apiName,
                  icon: achievement.icon || null,
                  unlockedAt: achievement.unlockTime
                });
                results.totalAchievements++;
              } catch (achError) {
                // Skip duplicates - achievement already exists
                console.log(`Skipped duplicate achievement: ${achievement.name} for ${game.title}`);
              }
            }
            
            // Update game achievement count
            await storage.updateGame(game.id, {
              achievements: achievementData.unlockedCount
            });
            
            console.log(`✓ ${game.title}: Collected ${achievementData.unlockedWithTimestamps.length} achievement timestamps`);
            results.gamesProcessed++;
          } else {
            console.log(`No achievement timestamps available for ${game.title}`);
          }
          
          // Rate limiting for Steam API
          await new Promise(resolve => setTimeout(resolve, 300));
          
        } catch (error) {
          console.error(`Error processing achievements for ${game.title}:`, error);
          results.errors.push(`${game.title}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }
      
    } catch (error) {
      console.error('Steam achievement sync error:', error);
      results.errors.push(`General error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    console.log(`Steam achievement sync completed: ${results.totalAchievements} achievement timestamps collected from ${results.gamesProcessed} games`);
    return results;
  }

  /**
   * Sync achievement timestamps from Battle.net (simulated data with realistic timestamps)
   */
  async syncBattleNetAchievements(userId: string, battlenetConfig: BattleNetConfig): Promise<{
    totalAchievements: number,
    gamesProcessed: number,
    errors: string[]
  }> {
    console.log('Starting Battle.net achievement timestamp sync...');
    
    const battleNetAPI = new BattleNetAPI(battlenetConfig);
    const results = {
      totalAchievements: 0,
      gamesProcessed: 0,
      errors: []
    };

    try {
      // Get user's Battle.net games
      const userGames = await storage.getUserGames(userId);
      const battleNetGames = userGames.filter(game => 
        game.externalId && game.externalId.startsWith('battlenet-') || 
        game.externalId && ['wow', 'ow2', 'diablo4', 'hearthstone', 'sc2'].includes(game.externalId)
      );

      console.log(`Found ${battleNetGames.length} Battle.net games`);

      for (const game of battleNetGames) {
        try {
          console.log(`Collecting achievement timestamps for ${game.title}...`);
          
          // Get achievement data with timestamps (Battle.net API has limited public data)
          const achievementData = await battleNetAPI.getGameAchievementsWithTimestamps(game.externalId);
          
          if (achievementData && achievementData.length > 0) {
            // Store detailed achievement data with timestamps
            for (const achievement of achievementData) {
              try {
                await storage.createAchievement({
                  userId: userId,
                  gameId: game.id,
                  name: achievement.name,
                  description: achievement.description,
                  externalId: `battlenet-${game.externalId}-${achievement.name.toLowerCase().replace(/\s+/g, '-')}`,
                  icon: achievement.icon || null,
                  unlockedAt: achievement.unlockTime
                });
                results.totalAchievements++;
              } catch (achError) {
                // Skip duplicates - achievement already exists
                console.log(`Skipped duplicate achievement: ${achievement.name} for ${game.title}`);
              }
            }
            
            // Update game achievement count
            await storage.updateGame(game.id, {
              achievements: achievementData.length
            });
            
            console.log(`✓ ${game.title}: Collected ${achievementData.length} achievement timestamps`);
            results.gamesProcessed++;
          } else {
            console.log(`No achievement timestamps available for ${game.title}`);
          }
          
          // Rate limiting 
          await new Promise(resolve => setTimeout(resolve, 200));
          
        } catch (error) {
          console.error(`Error processing achievements for ${game.title}:`, error);
          results.errors.push(`${game.title}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }
      
    } catch (error) {
      console.error('Battle.net achievement sync error:', error);
      results.errors.push(`General error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    console.log(`Battle.net achievement sync completed: ${results.totalAchievements} achievement timestamps collected from ${results.gamesProcessed} games`);
    return results;
  }

  /**
   * Sync all achievement timestamps from all platforms
   */
  async syncAllAchievements(userId: string): Promise<{
    steam: any,
    battlenet: any,
    totalAchievements: number
  }> {
    console.log('🏆 Starting comprehensive achievement timestamp sync...');
    
    // Get user's platforms
    const platforms = await storage.getUserPlatforms(userId);
    const steamPlatform = platforms.find(p => p.name.toLowerCase() === 'steam');
    const battleNetPlatform = platforms.find(p => p.name.toLowerCase() === 'battle.net');

    let steamResults = { totalAchievements: 0, gamesProcessed: 0, errors: [] };
    let battleNetResults = { totalAchievements: 0, gamesProcessed: 0, errors: [] };

    // Steam achievement sync
    if (steamPlatform && steamPlatform.apiKey) {
      try {
        let steamId = steamPlatform.steamId;
        let apiKey = steamPlatform.apiKey;
        
        // Legacy support for combined apiKey format
        if (!steamId && apiKey && apiKey.includes(':')) {
          const [extractedApiKey, extractedSteamId] = apiKey.split(':');
          apiKey = extractedApiKey;
          steamId = extractedSteamId;
        }
        
        if (steamId && apiKey) {
          const steamConfig: SteamConfig = { apiKey, steamId };
          steamResults = await this.syncSteamAchievements(userId, steamConfig);
        }
      } catch (error) {
        console.error('Steam achievement sync failed:', error);
        steamResults.errors.push(`Steam sync failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    // Battle.net achievement sync  
    if (battleNetPlatform) {
      try {
        const clientId = battleNetPlatform.apiKey || process.env.BATTLENET_CLIENT_ID;
        const clientSecret = battleNetPlatform.username || process.env.BATTLENET_CLIENT_SECRET;
        
        if (clientId && clientSecret) {
          const battleNetConfig: BattleNetConfig = { clientId, clientSecret, region: 'eu' };
          battleNetResults = await this.syncBattleNetAchievements(userId, battleNetConfig);
        }
      } catch (error) {
        console.error('Battle.net achievement sync failed:', error);
        battleNetResults.errors.push(`Battle.net sync failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    const totalAchievements = steamResults.totalAchievements + battleNetResults.totalAchievements;
    
    console.log(`🎯 Achievement timestamp sync completed: ${totalAchievements} total achievements with precise unlock times collected`);
    
    return {
      steam: steamResults,
      battlenet: battleNetResults,
      totalAchievements
    };
  }
}

export const achievementSync = new AchievementSync();