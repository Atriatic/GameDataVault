import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import InteractiveMemoryLaneHeatmap from "@/components/interactive-memory-lane-heatmap";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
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
  Award,
  Target,
  Zap,
  Crown,
  Medal,
  Flame,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { Game, GameRating, GamingSession } from "@shared/schema";

interface MemoryLaneData {
  yearlyStats: { year: string; totalHours: number; gamesPlayed: number; avgRating: number }[];
  genreEvolution: { genre: string; years: { year: string; hours: number }[] }[];
  topGamesPerYear: { year: string; games: { game: Game; hours: number; rating?: number }[] }[];
  playtimePatterns: { month: string; hours: number; sessions: number }[];
  ratingTrends: { year: string; avgRating: number; totalRatings: number }[];
  milestones: { date: string; description: string; type: string; value: number }[];
  achievements: { id: string; title: string; description: string; icon: any; unlocked: boolean; progress: number; target: number }[];
}

export default function MemoryLane() {
  const [selectedYear, setSelectedYear] = useState<string | null>(null);
  const [timelineView, setTimelineView] = useState<'years' | 'genres' | 'achievements'>('years');

  const { data: games } = useQuery<Game[]>({
    queryKey: ["/api/games"],
  });

  const { data: ratings } = useQuery<GameRating[]>({
    queryKey: ["/api/ratings"],
  });

  const { data: sessions } = useQuery<GamingSession[]>({
    queryKey: ["/api/memories"],
  });

  // Calculate memory lane data with gamification
  const memoryData = React.useMemo(() => {
    if (!games || !ratings || !sessions) return null;

    // Yearly gaming statistics
    const yearlyStats = new Map<string, { totalHours: number; gamesPlayed: Set<string>; ratings: number[] }>();
    
    games.forEach(game => {
      const year = game.releaseDate ? new Date(game.releaseDate).getFullYear().toString() : '2023';
      const hours = Math.floor((game.totalPlaytime || 0) / 60);
      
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
      .sort((a, b) => b.gamesPlayed - a.gamesPlayed); // Sort by number of games (most games first)

    // Genre evolution over time
    const genresByYear = new Map<string, Map<string, number>>();
    
    games.forEach(game => {
      if (!game.genre) return;
      const year = game.releaseDate ? new Date(game.releaseDate).getFullYear().toString() : '2023';
      const hours = Math.floor((game.totalPlaytime || 0) / 60);
      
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
      const hours = Math.floor((game.totalPlaytime || 0) / 60);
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
        data.hours += Math.floor((session.duration || 0) / 60);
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
    const totalHours = games.reduce((sum, game) => sum + Math.floor((game.totalPlaytime || 0) / 60), 0);
    const totalGames = games.length;
    const avgRating = ratings.filter(r => !r.excludeFromRatings).reduce((sum, r) => sum + r.rating, 0) / ratings.filter(r => !r.excludeFromRatings).length || 0;

    if (totalHours >= 1000) milestones.push({ date: '2024', description: '1000+ Stunden gespielt', type: 'hours', value: totalHours });
    if (totalGames >= 100) milestones.push({ date: '2024', description: '100+ Spiele in der Bibliothek', type: 'games', value: totalGames });
    if (avgRating >= 8) milestones.push({ date: '2024', description: 'Hohe Bewertungsstandards (Ø 8+)', type: 'rating', value: avgRating });

    // Achievement system
    const achievements = [
      {
        id: 'game-collector',
        title: 'Game Collector',
        description: 'Sammle 100+ Spiele',
        icon: Gamepad2,
        unlocked: totalGames >= 100,
        progress: totalGames,
        target: 100
      },
      {
        id: 'time-master',
        title: 'Time Master',
        description: 'Spiele 1000+ Stunden',
        icon: Clock,
        unlocked: totalHours >= 1000,
        progress: totalHours,
        target: 1000
      },
      {
        id: 'critic',
        title: 'Anspruchsvoller Kritiker',
        description: 'Halte eine Durchschnittsbewertung von 8+',
        icon: Star,
        unlocked: avgRating >= 8,
        progress: Math.round(avgRating * 10) / 10,
        target: 8
      },
      {
        id: 'genre-explorer',
        title: 'Genre Explorer',
        description: 'Spiele 5+ verschiedene Genres',
        icon: Target,
        unlocked: genreEvolution.length >= 5,
        progress: genreEvolution.length,
        target: 5
      },
      {
        id: 'marathon-gamer',
        title: 'Marathon Gamer',
        description: 'Spiele ein Spiel für 100+ Stunden',
        icon: Flame,
        unlocked: games.some(g => Math.floor((g.totalPlaytime || 0) / 60) >= 100),
        progress: Math.max(...games.map(g => Math.floor((g.totalPlaytime || 0) / 60))),
        target: 100
      },
      {
        id: 'perfectionist',
        title: 'Perfectionist',
        description: 'Bewerte 50+ Spiele',
        icon: Medal,
        unlocked: ratings.filter(r => !r.excludeFromRatings).length >= 50,
        progress: ratings.filter(r => !r.excludeFromRatings).length,
        target: 50
      }
    ];

    return {
      yearlyStats: yearlyStatsArray,
      genreEvolution,
      topGamesPerYear,
      playtimePatterns,
      ratingTrends,
      milestones,
      achievements
    };
  }, [games, ratings, sessions]);

  const getAchievementColor = (achievement: any) => {
    if (achievement.unlocked) return 'from-yellow-500 to-orange-500';
    if (achievement.progress / achievement.target >= 0.8) return 'from-blue-500 to-purple-500';
    if (achievement.progress / achievement.target >= 0.5) return 'from-green-500 to-blue-500';
    return 'from-gray-600 to-gray-500';
  };

  return (
    <div className="min-h-screen bg-[var(--deep-dark)] flex">
      <Sidebar />
      <main className="flex-1 p-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center space-x-3">
              <History className="w-8 h-8 text-[var(--steam-blue)]" />
              <div>
                <h1 className="text-3xl font-bold text-white">Game Memory Lane</h1>
                <p className="text-[var(--steam-light)] opacity-75">
                  Entdecke die Evolution deiner Gaming-Gewohnheiten über die Zeit
                </p>
              </div>
            </div>
            
            {/* Timeline View Toggle */}
            <div className="flex space-x-2">
              <Button
                variant={timelineView === 'years' ? 'default' : 'outline'}
                onClick={() => setTimelineView('years')}
                className="bg-[var(--steam-blue)] hover:bg-[var(--steam-blue)]/80"
              >
                <Calendar className="w-4 h-4 mr-2" />
                Jahre
              </Button>
              <Button
                variant={timelineView === 'genres' ? 'default' : 'outline'}
                onClick={() => setTimelineView('genres')}
                className="bg-purple-600 hover:bg-purple-600/80"
              >
                <BarChart3 className="w-4 h-4 mr-2" />
                Genres
              </Button>
              <Button
                variant={timelineView === 'achievements' ? 'default' : 'outline'}
                onClick={() => setTimelineView('achievements')}
                className="bg-yellow-600 hover:bg-yellow-600/80"
              >
                <Trophy className="w-4 h-4 mr-2" />
                Erfolge
              </Button>
            </div>
          </div>

          {!memoryData ? (
            <div className="gaming-card p-12 text-center">
              <div className="animate-spin w-12 h-12 border-4 border-[var(--steam-blue)] border-t-transparent rounded-full mx-auto mb-6"></div>
              <h3 className="text-xl font-semibold text-white mb-2">Lade Gaming-Geschichte...</h3>
            </div>
          ) : (
            <div className="grid gap-8">
              {/* Achievement Showcase */}
              <Card className="bg-gradient-to-br from-yellow-900/40 to-orange-900/30 border-yellow-500/30 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-white flex items-center space-x-2">
                    <Crown className="w-6 h-6 text-yellow-400" />
                    <span>Gaming Erfolge</span>
                    <Badge variant="outline" className="bg-yellow-500/20 text-yellow-300 border-yellow-500/50">
                      {memoryData.achievements.filter(a => a.unlocked).length} / {memoryData.achievements.length}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {memoryData.achievements.map((achievement) => (
                      <div 
                        key={achievement.id} 
                        className={`p-4 rounded-xl border transition-all duration-300 hover:scale-105 ${
                          achievement.unlocked 
                            ? 'bg-gradient-to-br from-yellow-500/20 to-orange-500/20 border-yellow-500/50 shadow-lg shadow-yellow-500/20' 
                            : 'bg-gray-800/40 border-gray-600/30'
                        }`}
                      >
                        <div className="flex items-center space-x-3 mb-3">
                          <div className={`w-12 h-12 rounded-full flex items-center justify-center bg-gradient-to-br ${getAchievementColor(achievement)}`}>
                            <achievement.icon className="w-6 h-6 text-white" />
                          </div>
                          <div className="flex-1">
                            <h4 className="text-white font-semibold">{achievement.title}</h4>
                            <p className="text-sm text-gray-400">{achievement.description}</p>
                          </div>
                          {achievement.unlocked && (
                            <div className="text-yellow-400">
                              <Trophy className="w-5 h-5" />
                            </div>
                          )}
                        </div>
                        
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-400">Fortschritt</span>
                            <span className="text-white">
                              {achievement.progress} / {achievement.target}
                            </span>
                          </div>
                          <Progress 
                            value={(achievement.progress / achievement.target) * 100} 
                            className="h-2"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Interactive Timeline */}
              {timelineView === 'years' && (
                <Card className="bg-gradient-to-br from-gray-900/80 to-gray-800/60 border-gray-600/40 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center space-x-2">
                      <TrendingUp className="w-5 h-5 text-green-400" />
                      <span>Jährliche Gaming-Evolution</span>
                      <Badge variant="outline" className="bg-gray-700/50 text-gray-300 border-gray-500/50">
                        Nach Spielanzahl sortiert
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-6">
                      {memoryData.yearlyStats.map((year, index) => (
                        <div 
                          key={year.year} 
                          className={`p-6 rounded-xl border transition-all duration-300 cursor-pointer ${
                            selectedYear === year.year 
                              ? 'bg-blue-600/20 border-blue-500/50 scale-105' 
                              : 'bg-gray-800/40 border-gray-600/30 hover:bg-gray-800/60'
                          }`}
                          onClick={() => setSelectedYear(selectedYear === year.year ? null : year.year)}
                        >
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center space-x-4">
                              <div className="flex items-center space-x-2">
                                <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-sm font-bold text-white">
                                  #{index + 1}
                                </div>
                                <h3 className="text-2xl font-bold text-white">{year.year}</h3>
                              </div>
                              <div className="flex space-x-3">
                                <Badge variant="outline" className="bg-blue-600/20 text-blue-300 border-blue-500/50">
                                  👑 {year.gamesPlayed} Spiele
                                </Badge>
                                <Badge variant="outline" className="bg-green-600/20 text-green-300 border-green-500/50">
                                  {year.totalHours}h gespielt
                                </Badge>
                                {year.avgRating > 0 && (
                                  <Badge variant="outline" className="bg-yellow-600/20 text-yellow-300 border-yellow-500/50">
                                    Ø {year.avgRating.toFixed(1)}/10
                                  </Badge>
                                )}
                              </div>
                            </div>
                            <div className="text-gray-400">
                              {selectedYear === year.year ? <ChevronLeft /> : <ChevronRight />}
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                            <div className="text-center p-4 bg-blue-600/10 rounded-lg">
                              <p className="text-3xl font-bold text-blue-400">{year.totalHours}</p>
                              <p className="text-sm text-gray-400">Stunden gespielt</p>
                            </div>
                            <div className="text-center p-4 bg-green-600/10 rounded-lg">
                              <p className="text-3xl font-bold text-green-400">{year.gamesPlayed}</p>
                              <p className="text-sm text-gray-400">Verschiedene Spiele</p>
                            </div>
                            <div className="text-center p-4 bg-yellow-600/10 rounded-lg">
                              <p className="text-3xl font-bold text-yellow-400">
                                {year.avgRating > 0 ? year.avgRating.toFixed(1) : 'N/A'}
                              </p>
                              <p className="text-sm text-gray-400">Durchschnittsbewertung</p>
                            </div>
                          </div>

                          {/* Expanded details for selected year */}
                          {selectedYear === year.year && (
                            <div className="mt-6 p-4 bg-gray-900/60 rounded-lg border-t border-gray-600/30">
                              <h4 className="text-white font-semibold mb-3">Top Spiele {year.year}</h4>
                              <div className="space-y-2">
                                {memoryData.topGamesPerYear
                                  .find(y => y.year === year.year)
                                  ?.games.slice(0, 5)
                                  .map((gameData, gameIndex) => (
                                    <div key={gameData.game.id} className="flex items-center space-x-3 p-2 bg-gray-800/40 rounded-lg">
                                      <div className="w-6 h-6 bg-yellow-500 rounded-full flex items-center justify-center text-xs font-bold text-black">
                                        {gameIndex + 1}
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
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Genre Timeline View */}
              {timelineView === 'genres' && (
                <Card className="bg-gradient-to-br from-gray-900/80 to-gray-800/60 border-gray-600/40 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center space-x-2">
                      <BarChart3 className="w-5 h-5 text-purple-400" />
                      <span>Genre-Entwicklung Timeline</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {memoryData.genreEvolution.slice(0, 5).map((genre) => {
                      const totalHours = genre.years.reduce((sum, y) => sum + y.hours, 0);
                      
                      return (
                        <div key={genre.genre} className="p-4 bg-gray-800/40 rounded-xl border border-gray-600/30">
                          <div className="flex items-center justify-between mb-4">
                            <h3 className="text-xl font-bold text-white">{genre.genre}</h3>
                            <Badge variant="outline" className="bg-purple-600/20 text-purple-300 border-purple-500/50">
                              {totalHours}h Total
                            </Badge>
                          </div>
                          
                          <div className="space-y-3">
                            {genre.years.map((yearData) => (
                              <div key={yearData.year} className="flex items-center space-x-4">
                                <span className="text-sm text-gray-400 w-16">{yearData.year}</span>
                                <div className="flex-1 bg-gray-700/50 rounded-full h-4 relative overflow-hidden">
                                  <div 
                                    className="bg-gradient-to-r from-purple-500 to-pink-500 h-4 rounded-full transition-all duration-1000"
                                    style={{ width: `${(yearData.hours / totalHours) * 100}%` }}
                                  />
                                  <span className="absolute inset-0 flex items-center justify-center text-xs text-white font-semibold">
                                    {yearData.hours}h
                                  </span>
                                </div>
                                <div className="w-16 text-right">
                                  <span className="text-xs text-purple-300">{Math.round((yearData.hours / totalHours) * 100)}%</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              )}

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
                      <div key={month.month} className="group">
                        <div className="text-center p-4 bg-gray-800/40 rounded-xl border border-gray-600/30 hover:bg-gray-800/60 transition-all duration-300 hover:scale-105">
                          <p className="text-xs text-gray-400 mb-2">{month.month}</p>
                          <div className="relative">
                            <div className="w-16 h-16 mx-auto bg-gradient-to-br from-cyan-500 to-blue-500 rounded-full flex items-center justify-center mb-2">
                              <span className="text-lg font-bold text-white">{month.hours}</span>
                            </div>
                            <div className="absolute -top-1 -right-1 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                              <span className="text-xs font-bold text-white">{month.sessions}</span>
                            </div>
                          </div>
                          <p className="text-xs text-gray-400">Stunden</p>
                          {month.sessions > 0 && (
                            <p className="text-xs text-green-400 mt-1">{month.sessions} Sessions</p>
                          )}
                        </div>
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