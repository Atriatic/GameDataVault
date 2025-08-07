import React from "react";
import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Clock, 
  TrendingUp, 
  Calendar, 
  Star, 
  Heart,
  Gamepad2,
  BarChart3,
  History,
  Trophy,
  Award
} from "lucide-react";
import { Game, GameRating, GamingSession } from "@shared/schema";

interface MemoryLaneData {
  yearlyStats: { year: string; totalHours: number; gamesPlayed: number; avgRating: number }[];
  genreEvolution: { genre: string; years: { year: string; hours: number }[] }[];
  topGamesPerYear: { year: string; games: { game: Game; hours: number; rating?: number }[] }[];
  playtimePatterns: { month: string; hours: number; sessions: number }[];
  ratingTrends: { year: string; avgRating: number; totalRatings: number }[];
  milestones: { date: string; description: string; type: string; value: number }[];
}

export default function MemoryLane() {
  const { data: games } = useQuery<Game[]>({
    queryKey: ["/api/games"],
  });

  const { data: ratings } = useQuery<GameRating[]>({
    queryKey: ["/api/ratings"],
  });

  const { data: sessions } = useQuery<GamingSession[]>({
    queryKey: ["/api/memories"],
  });

  // Calculate memory lane data
  const memoryData = React.useMemo(() => {
    if (!games || !ratings || !sessions) return null;

    // Yearly gaming statistics
    const yearlyStats = new Map<string, { totalHours: number; gamesPlayed: Set<string>; ratings: number[] }>();
    
    games.forEach(game => {
      const year = game.releaseDate ? new Date(game.releaseDate).getFullYear().toString() : '2023';
      const hours = Math.floor(game.playtime / 60);
      
      if (!yearlyStats.has(year)) {
        yearlyStats.set(year, { totalHours: 0, gamesPlayed: new Set(), ratings: [] });
      }
      
      const yearData = yearlyStats.get(year)!;
      yearData.totalHours += hours;
      yearData.gamesPlayed.add(game.id);
      
      const gameRating = ratings.find(r => r.gameId === game.id);
      if (gameRating && !gameRating.excludeFromRatings) {
        yearData.ratings.push(gameRating.rating);
      }
    });

    const yearlyStatsArray = Array.from(yearlyStats.entries())
      .map(([year, data]) => ({
        year,
        totalHours: data.totalHours,
        gamesPlayed: data.gamesPlayed.size,
        avgRating: data.ratings.length > 0 ? data.ratings.reduce((a, b) => a + b, 0) / data.ratings.length : 0
      }))
      .sort((a, b) => parseInt(a.year) - parseInt(b.year));

    // Genre evolution over time
    const genresByYear = new Map<string, Map<string, number>>();
    
    games.forEach(game => {
      if (!game.genre) return;
      const year = game.releaseDate ? new Date(game.releaseDate).getFullYear().toString() : '2023';
      const hours = Math.floor(game.playtime / 60);
      
      if (!genresByYear.has(game.genre)) {
        genresByYear.set(game.genre, new Map());
      }
      
      const genreData = genresByYear.get(game.genre)!;
      genreData.set(year, (genreData.get(year) || 0) + hours);
    });

    const genreEvolution = Array.from(genresByYear.entries())
      .map(([genre, yearData]) => ({
        genre,
        years: Array.from(yearData.entries())
          .map(([year, hours]) => ({ year, hours }))
          .sort((a, b) => parseInt(a.year) - parseInt(b.year))
      }))
      .filter(g => g.years.reduce((sum, y) => sum + y.hours, 0) > 10);

    // Top games per year
    const gamesByYear = new Map<string, { game: Game; hours: number; rating?: number }[]>();
    
    games.forEach(game => {
      const year = game.releaseDate ? new Date(game.releaseDate).getFullYear().toString() : '2023';
      const hours = Math.floor(game.playtime / 60);
      const rating = ratings.find(r => r.gameId === game.id && !r.excludeFromRatings)?.rating;
      
      if (!gamesByYear.has(year)) {
        gamesByYear.set(year, []);
      }
      
      gamesByYear.get(year)!.push({ game, hours, rating });
    });

    const topGamesPerYear = Array.from(gamesByYear.entries())
      .map(([year, games]) => ({
        year,
        games: games
          .sort((a, b) => b.hours - a.hours)
          .slice(0, 5)
      }))
      .sort((a, b) => parseInt(a.year) - parseInt(b.year));

    // Monthly playtime patterns (last 12 months)
    const monthlyData = new Map<string, { hours: number; sessions: number }>();
    const now = new Date();
    
    for (let i = 11; i >= 0; i--) {
      const month = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthKey = month.toLocaleDateString('de-DE', { year: 'numeric', month: 'short' });
      monthlyData.set(monthKey, { hours: 0, sessions: 0 });
    }

    // Add session data if available
    sessions.forEach(session => {
      const sessionDate = new Date(session.startTime);
      const monthKey = sessionDate.toLocaleDateString('de-DE', { year: 'numeric', month: 'short' });
      
      if (monthlyData.has(monthKey)) {
        const data = monthlyData.get(monthKey)!;
        data.hours += Math.floor(session.duration / 60);
        data.sessions += 1;
      }
    });

    const playtimePatterns = Array.from(monthlyData.entries())
      .map(([month, data]) => ({ month, hours: data.hours, sessions: data.sessions }));

    // Rating trends over time
    const ratingsByYear = new Map<string, number[]>();
    
    ratings.filter(r => !r.excludeFromRatings).forEach(rating => {
      const game = games.find(g => g.id === rating.gameId);
      if (!game) return;
      
      const year = game.releaseDate ? new Date(game.releaseDate).getFullYear().toString() : '2023';
      
      if (!ratingsByYear.has(year)) {
        ratingsByYear.set(year, []);
      }
      
      ratingsByYear.get(year)!.push(rating.rating);
    });

    const ratingTrends = Array.from(ratingsByYear.entries())
      .map(([year, ratings]) => ({
        year,
        avgRating: ratings.reduce((a, b) => a + b, 0) / ratings.length,
        totalRatings: ratings.length
      }))
      .sort((a, b) => parseInt(a.year) - parseInt(b.year));

    // Gaming milestones
    const milestones = [];
    const totalHours = games.reduce((sum, game) => sum + Math.floor(game.playtime / 60), 0);
    const totalGames = games.length;
    const avgRating = ratings.filter(r => !r.excludeFromRatings).reduce((sum, r) => sum + r.rating, 0) / ratings.filter(r => !r.excludeFromRatings).length;

    if (totalHours >= 1000) milestones.push({ date: '2024', description: '1000+ Stunden gespielt', type: 'hours', value: totalHours });
    if (totalGames >= 100) milestones.push({ date: '2024', description: '100+ Spiele in der Bibliothek', type: 'games', value: totalGames });
    if (avgRating >= 8) milestones.push({ date: '2024', description: 'Hohe Bewertungsstandards (Ø 8+)', type: 'rating', value: avgRating });

    return {
      yearlyStats: yearlyStatsArray,
      genreEvolution,
      topGamesPerYear,
      playtimePatterns,
      ratingTrends,
      milestones
    };
  }, [games, ratings, sessions]);

  return (
    <div className="min-h-screen bg-[var(--deep-dark)] flex">
      <Sidebar />
      <main className="flex-1 p-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center space-x-3 mb-8">
            <History className="w-8 h-8 text-[var(--steam-blue)]" />
            <div>
              <h1 className="text-3xl font-bold text-white">Game Memory Lane</h1>
              <p className="text-[var(--steam-light)] opacity-75">
                Entdecke die Evolution deiner Gaming-Gewohnheiten über die Zeit
              </p>
            </div>
          </div>

          {!memoryData ? (
            <div className="gaming-card p-12 text-center">
              <div className="animate-spin w-12 h-12 border-4 border-[var(--steam-blue)] border-t-transparent rounded-full mx-auto mb-6"></div>
              <h3 className="text-xl font-semibold text-white mb-2">Lade Gaming-Geschichte...</h3>
            </div>
          ) : (
            <div className="grid gap-8">
              {/* Gaming Milestones */}
              {memoryData.milestones.length > 0 && (
                <Card className="bg-gradient-to-br from-yellow-900/40 to-orange-900/30 border-yellow-500/30 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center space-x-2">
                      <Trophy className="w-5 h-5 text-yellow-400" />
                      <span>Gaming-Meilensteine</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {memoryData.milestones.map((milestone, index) => (
                        <div key={index} className="p-4 bg-yellow-500/10 rounded-lg border border-yellow-500/20">
                          <div className="flex items-center space-x-3">
                            <div className="w-12 h-12 bg-yellow-500 rounded-full flex items-center justify-center">
                              {milestone.type === 'hours' && <Clock className="w-6 h-6 text-white" />}
                              {milestone.type === 'games' && <Gamepad2 className="w-6 h-6 text-white" />}
                              {milestone.type === 'rating' && <Star className="w-6 h-6 text-white" />}
                            </div>
                            <div>
                              <p className="text-white font-semibold">{milestone.description}</p>
                              <p className="text-yellow-300 text-sm">{milestone.date}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Yearly Gaming Evolution */}
              <Card className="bg-gradient-to-br from-gray-900/80 to-gray-800/60 border-gray-600/40 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-white flex items-center space-x-2">
                    <TrendingUp className="w-5 h-5 text-green-400" />
                    <span>Jährliche Gaming-Evolution</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {memoryData.yearlyStats.map((year) => (
                      <div key={year.year} className="p-4 bg-gray-800/40 rounded-lg border border-gray-600/30">
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="text-xl font-bold text-white">{year.year}</h3>
                          <div className="flex items-center space-x-4">
                            <Badge variant="outline" className="bg-gray-700/50 text-gray-300 border-gray-500/50">
                              {year.gamesPlayed} Spiele
                            </Badge>
                            <Badge variant="outline" className="bg-blue-600/20 text-blue-300 border-blue-500/50">
                              {year.totalHours}h gespielt
                            </Badge>
                            {year.avgRating > 0 && (
                              <Badge variant="outline" className="bg-yellow-600/20 text-yellow-300 border-yellow-500/50">
                                Ø {year.avgRating.toFixed(1)}/10
                              </Badge>
                            )}
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="text-center p-3 bg-blue-600/10 rounded-lg">
                            <p className="text-2xl font-bold text-blue-400">{year.totalHours}</p>
                            <p className="text-sm text-gray-400">Stunden gespielt</p>
                          </div>
                          <div className="text-center p-3 bg-green-600/10 rounded-lg">
                            <p className="text-2xl font-bold text-green-400">{year.gamesPlayed}</p>
                            <p className="text-sm text-gray-400">Verschiedene Spiele</p>
                          </div>
                          <div className="text-center p-3 bg-yellow-600/10 rounded-lg">
                            <p className="text-2xl font-bold text-yellow-400">
                              {year.avgRating > 0 ? year.avgRating.toFixed(1) : 'N/A'}
                            </p>
                            <p className="text-sm text-gray-400">Durchschnittsbewertung</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Genre Evolution & Top Games */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Genre Evolution */}
                <Card className="bg-gradient-to-br from-gray-900/80 to-gray-800/60 border-gray-600/40 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center space-x-2">
                      <BarChart3 className="w-5 h-5 text-purple-400" />
                      <span>Genre-Entwicklung</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {memoryData.genreEvolution.slice(0, 5).map((genre) => {
                      const totalHours = genre.years.reduce((sum, y) => sum + y.hours, 0);
                      
                      return (
                        <div key={genre.genre} className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-white font-medium">{genre.genre}</span>
                            <span className="text-purple-400 font-semibold">{totalHours}h</span>
                          </div>
                          
                          <div className="space-y-1">
                            {genre.years.map((yearData) => (
                              <div key={yearData.year} className="flex items-center space-x-2">
                                <span className="text-xs text-gray-400 w-12">{yearData.year}</span>
                                <div className="flex-1 bg-gray-700/50 rounded-full h-2">
                                  <div 
                                    className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full"
                                    style={{ width: `${(yearData.hours / totalHours) * 100}%` }}
                                  />
                                </div>
                                <span className="text-xs text-gray-400 w-8">{yearData.hours}h</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>

                {/* Top Games Timeline */}
                <Card className="bg-gradient-to-br from-gray-900/80 to-gray-800/60 border-gray-600/40 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center space-x-2">
                      <Award className="w-5 h-5 text-gold-400" />
                      <span>Top-Spiele Timeline</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {memoryData.topGamesPerYear.slice(0, 3).map((yearData) => (
                      <div key={yearData.year} className="space-y-3">
                        <h4 className="text-white font-semibold border-b border-gray-600/50 pb-2">
                          {yearData.year}
                        </h4>
                        <div className="space-y-2">
                          {yearData.games.slice(0, 3).map((gameData, index) => (
                            <div key={gameData.game.id} className="flex items-center space-x-3 p-2 bg-gray-800/30 rounded-lg">
                              <div className="w-6 h-6 bg-yellow-500 rounded-full flex items-center justify-center text-xs font-bold text-black">
                                {index + 1}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-white text-sm font-medium truncate">
                                  {gameData.game.title}
                                </p>
                                <div className="flex items-center space-x-2">
                                  <span className="text-xs text-gray-400">{gameData.hours}h</span>
                                  {gameData.rating && (
                                    <div className="flex items-center space-x-1">
                                      <Star className="w-3 h-3 text-yellow-400" />
                                      <span className="text-xs text-yellow-400">{gameData.rating}/10</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>

              {/* Monthly Patterns */}
              <Card className="bg-gradient-to-br from-gray-900/80 to-gray-800/60 border-gray-600/40 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-white flex items-center space-x-2">
                    <Calendar className="w-5 h-5 text-cyan-400" />
                    <span>Monatliche Spielmuster (Letzte 12 Monate)</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    {memoryData.playtimePatterns.map((month) => (
                      <div key={month.month} className="text-center p-3 bg-gray-800/40 rounded-lg border border-gray-600/30">
                        <p className="text-xs text-gray-400 mb-1">{month.month}</p>
                        <p className="text-lg font-bold text-cyan-400">{month.hours}</p>
                        <p className="text-xs text-gray-400">Stunden</p>
                        {month.sessions > 0 && (
                          <p className="text-xs text-gray-500 mt-1">{month.sessions} Sessions</p>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}