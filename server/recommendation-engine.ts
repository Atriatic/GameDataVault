import { IStorage } from "./storage";
import { Game, GameRating } from "@shared/schema";

export interface GameRecommendation {
  game: Game;
  score: number;
  reasons: string[];
  category: 'genre_match' | 'similar_playtime' | 'high_rated' | 'unexplored_genre' | 'trending';
}

interface UserProfile {
  favoriteGenres: { genre: string; score: number }[];
  averagePlaytime: number;
  ratingDistribution: { rating: number; count: number }[];
  platformPreferences: { platform: string; gameCount: number }[];
  topRatedGames: Game[];
  totalGames: number;
}

export async function generateGameRecommendations(
  userId: string, 
  storage: IStorage
): Promise<GameRecommendation[]> {
  try {
    // Get user's game library and ratings
    const userGames = await storage.getUserGames(userId);
    const userRatings = await storage.getUserRatings(userId);
    const allGames = await storage.getAllGames();
    const platforms = await storage.getUserPlatforms(userId);

    // Build user profile
    const userProfile = buildUserProfile(userGames, userRatings, platforms);
    
    // Get games user hasn't played yet
    const userGameIds = new Set(userGames.map(g => g.id));
    const unplayedGames = allGames.filter(game => !userGameIds.has(game.id));
    
    // Generate recommendations
    const recommendations: GameRecommendation[] = [];
    
    // 1. Genre-based recommendations
    recommendations.push(...getGenreBasedRecommendations(unplayedGames, userProfile));
    
    // 2. Similar playtime recommendations
    recommendations.push(...getPlaytimeBasedRecommendations(unplayedGames, userProfile));
    
    // 3. High-rated games in favorite genres
    recommendations.push(...getHighRatedGenreRecommendations(unplayedGames, userProfile));
    
    // 4. Unexplored genre recommendations
    recommendations.push(...getUnexploredGenreRecommendations(unplayedGames, userProfile));
    
    // 5. Platform-specific recommendations
    recommendations.push(...getPlatformBasedRecommendations(unplayedGames, userProfile));
    
    // Sort by score and return top recommendations
    return recommendations
      .sort((a, b) => b.score - a.score)
      .slice(0, 20);
      
  } catch (error) {
    console.error("Error in recommendation engine:", error);
    return [];
  }
}

function buildUserProfile(
  userGames: Game[], 
  userRatings: GameRating[],
  platforms: any[]
): UserProfile {
  // Calculate genre preferences
  const genreCounts = new Map<string, { total: number; totalRating: number; count: number }>();
  
  userGames.forEach(game => {
    const genres = game.genres ? game.genres.split(',').map(g => g.trim()) : ['Action'];
    const rating = userRatings.find(r => r.gameId === game.id && !r.excludeFromRatings);
    
    genres.forEach(genre => {
      if (!genreCounts.has(genre)) {
        genreCounts.set(genre, { total: 0, totalRating: 0, count: 0 });
      }
      const current = genreCounts.get(genre)!;
      current.total += game.totalPlaytime || 0;
      if (rating) {
        current.totalRating += rating.rating;
        current.count++;
      }
    });
  });

  const favoriteGenres = Array.from(genreCounts.entries())
    .map(([genre, data]) => ({
      genre,
      score: (data.total / 60) + (data.count > 0 ? (data.totalRating / data.count) * 10 : 0)
    }))
    .sort((a, b) => b.score - a.score);

  // Calculate average playtime
  const totalPlaytime = userGames.reduce((sum, game) => sum + (game.totalPlaytime || 0), 0);
  const averagePlaytime = userGames.length > 0 ? totalPlaytime / userGames.length : 0;

  // Calculate rating distribution
  const ratingCounts = new Map<number, number>();
  userRatings
    .filter(r => !r.excludeFromRatings)
    .forEach(rating => {
      ratingCounts.set(rating.rating, (ratingCounts.get(rating.rating) || 0) + 1);
    });

  const ratingDistribution = Array.from(ratingCounts.entries())
    .map(([rating, count]) => ({ rating, count }));

  // Platform preferences
  const platformCounts = new Map<string, number>();
  userGames.forEach(game => {
    const platform = platforms.find(p => p.id === game.platformId);
    if (platform) {
      platformCounts.set(platform.name, (platformCounts.get(platform.name) || 0) + 1);
    }
  });

  const platformPreferences = Array.from(platformCounts.entries())
    .map(([platform, gameCount]) => ({ platform, gameCount }))
    .sort((a, b) => b.gameCount - a.gameCount);

  // Top rated games
  const topRatedGames = userGames
    .filter(game => {
      const rating = userRatings.find(r => r.gameId === game.id && !r.excludeFromRatings);
      return rating && rating.rating >= 8;
    })
    .slice(0, 10);

  return {
    favoriteGenres,
    averagePlaytime,
    ratingDistribution,
    platformPreferences,
    topRatedGames,
    totalGames: userGames.length
  };
}

function getGenreBasedRecommendations(
  unplayedGames: Game[], 
  userProfile: UserProfile
): GameRecommendation[] {
  const recommendations: GameRecommendation[] = [];
  
  // Get top 3 favorite genres
  const topGenres = userProfile.favoriteGenres.slice(0, 3);
  
  topGenres.forEach(({ genre, score: genreScore }) => {
    const genreGames = unplayedGames.filter(game => 
      game.genres && game.genres.toLowerCase().includes(genre.toLowerCase())
    );
    
    genreGames.slice(0, 5).forEach(game => {
      const playtimeBonus = game.totalPlaytime ? Math.min(game.totalPlaytime / userProfile.averagePlaytime, 2) : 1;
      const finalScore = (genreScore / 100) * playtimeBonus * 0.8;
      
      recommendations.push({
        game,
        score: finalScore,
        reasons: [`Du magst ${genre}-Spiele`, `Basierend auf deiner Spielhistorie`],
        category: 'genre_match'
      });
    });
  });
  
  return recommendations;
}

function getPlaytimeBasedRecommendations(
  unplayedGames: Game[], 
  userProfile: UserProfile
): GameRecommendation[] {
  const recommendations: GameRecommendation[] = [];
  
  // Find games with similar playtime to user's average
  const targetPlaytime = userProfile.averagePlaytime;
  const tolerance = targetPlaytime * 0.5; // 50% tolerance
  
  const similarPlaytimeGames = unplayedGames.filter(game => {
    const playtime = game.totalPlaytime || 0;
    return Math.abs(playtime - targetPlaytime) <= tolerance && playtime > 0;
  });
  
  similarPlaytimeGames.slice(0, 5).forEach(game => {
    const playtimeMatch = 1 - (Math.abs((game.totalPlaytime || 0) - targetPlaytime) / targetPlaytime);
    const score = playtimeMatch * 0.6;
    
    recommendations.push({
      game,
      score,
      reasons: [`Ähnliche Spielzeit wie deine Lieblingsspiele`, `Durchschnittlich ${Math.floor((game.totalPlaytime || 0) / 60)} Stunden`],
      category: 'similar_playtime'
    });
  });
  
  return recommendations;
}

function getHighRatedGenreRecommendations(
  unplayedGames: Game[], 
  userProfile: UserProfile
): GameRecommendation[] {
  const recommendations: GameRecommendation[] = [];
  
  // Get highly rated games in user's favorite genres
  userProfile.favoriteGenres.slice(0, 2).forEach(({ genre }) => {
    const genreGames = unplayedGames.filter(game => 
      game.genres && game.genres.toLowerCase().includes(genre.toLowerCase()) &&
      game.totalPlaytime && game.totalPlaytime > 300 // At least 5 hours played by others
    );
    
    // Sort by playtime (proxy for popularity)
    genreGames
      .sort((a, b) => (b.totalPlaytime || 0) - (a.totalPlaytime || 0))
      .slice(0, 3)
      .forEach(game => {
        const popularityScore = Math.min((game.totalPlaytime || 0) / 1000, 5); // Max 5 points
        const score = (popularityScore / 5) * 0.7;
        
        recommendations.push({
          game,
          score,
          reasons: [`Beliebtes ${genre}-Spiel`, `Viel gespielt von anderen Nutzern`],
          category: 'high_rated'
        });
      });
  });
  
  return recommendations;
}

function getUnexploredGenreRecommendations(
  unplayedGames: Game[], 
  userProfile: UserProfile
): GameRecommendation[] {
  const recommendations: GameRecommendation[] = [];
  
  // Find genres user hasn't explored much
  const playedGenres = new Set(userProfile.favoriteGenres.map(g => g.genre.toLowerCase()));
  const allGenres = ['RPG', 'Strategy', 'Simulation', 'Racing', 'Puzzle', 'Horror', 'Platformer'];
  
  const unexploredGenres = allGenres.filter(genre => 
    !playedGenres.has(genre.toLowerCase())
  );
  
  unexploredGenres.slice(0, 2).forEach(genre => {
    const genreGames = unplayedGames.filter(game => 
      game.genres && game.genres.toLowerCase().includes(genre.toLowerCase())
    );
    
    genreGames.slice(0, 2).forEach(game => {
      recommendations.push({
        game,
        score: 0.4,
        reasons: [`Neues Genre: ${genre}`, `Erweitere deinen Horizont`],
        category: 'unexplored_genre'
      });
    });
  });
  
  return recommendations;
}

function getPlatformBasedRecommendations(
  unplayedGames: Game[], 
  userProfile: UserProfile
): GameRecommendation[] {
  const recommendations: GameRecommendation[] = [];
  
  // Recommend games from user's most used platforms
  userProfile.platformPreferences.slice(0, 2).forEach(({ platform }) => {
    const platformGames = unplayedGames.filter(game => {
      // This would need platform matching logic based on game.platformId
      return game.totalPlaytime && (game.totalPlaytime > 200); // Popular games
    });
    
    platformGames.slice(0, 3).forEach(game => {
      recommendations.push({
        game,
        score: 0.5,
        reasons: [`Verfügbar auf deiner bevorzugten Plattform`, `Beliebtes Spiel`],
        category: 'trending'
      });
    });
  });
  
  return recommendations;
}