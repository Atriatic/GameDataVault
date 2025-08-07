import React from "react";
import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import QuickMoodCheckin from "@/components/quick-mood-checkin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Brain, 
  TrendingUp, 
  Clock, 
  Star, 
  Heart,
  Users,
  Target,
  Gamepad2,
  BarChart3
} from "lucide-react";
import { GameRating, Game } from "@shared/schema";

interface MoodAnalytics {
  moodDistribution: { mood: string; count: number; avgRating: number }[];
  contextDistribution: { context: string; count: number; avgRating: number }[];
  emotionalImpactTrends: { impact: number; count: number; avgRating: number }[];
  topMoodGames: { game: Game; rating: GameRating }[];
  moodRatingCorrelation: { mood: string; avgRating: number; gameCount: number }[];
}

export default function MoodAnalytics() {
  const { data: ratings, isLoading: ratingsLoading } = useQuery<GameRating[]>({
    queryKey: ["/api/ratings"],
  });

  const { data: games } = useQuery<Game[]>({
    queryKey: ["/api/games"],
  });

  const moodOptions = [
    { value: "happy", label: "😊 Fröhlich", color: "bg-yellow-400" },
    { value: "relaxed", label: "😌 Entspannt", color: "bg-blue-400" },
    { value: "excited", label: "🤩 Aufgeregt", color: "bg-orange-400" },
    { value: "focused", label: "🎯 Fokussiert", color: "bg-purple-400" },
    { value: "stressed", label: "😤 Gestresst", color: "bg-red-400" },
    { value: "frustrated", label: "😠 Frustriert", color: "bg-red-600" },
    { value: "nostalgic", label: "🥺 Nostalgisch", color: "bg-pink-400" },
    { value: "adventurous", label: "🗺️ Abenteuerlustig", color: "bg-green-400" }
  ];

  const contextOptions = [
    { value: "solo", label: "🧍 Solo", color: "bg-blue-500" },
    { value: "friends", label: "👥 Mit Freunden", color: "bg-green-500" },
    { value: "family", label: "👨‍👩‍👧‍👦 Familie", color: "bg-pink-500" },
    { value: "competitive", label: "🏆 Wettkampf", color: "bg-red-500" },
    { value: "casual", label: "😎 Entspannt", color: "bg-cyan-500" },
    { value: "story_focused", label: "📚 Story-fokussiert", color: "bg-purple-500" }
  ];

  // Calculate analytics from ratings data
  const analytics = React.useMemo(() => {
    if (!ratings || !games) return null;

    const ratingsWithMood = ratings.filter(r => r.mood && !r.excludeFromRatings);
    
    // Mood Distribution
    const moodCounts = new Map<string, { count: number; totalRating: number }>();
    ratingsWithMood.forEach(rating => {
      if (rating.mood) {
        const current = moodCounts.get(rating.mood) || { count: 0, totalRating: 0 };
        moodCounts.set(rating.mood, {
          count: current.count + 1,
          totalRating: current.totalRating + rating.rating
        });
      }
    });

    const moodDistribution = Array.from(moodCounts.entries()).map(([mood, data]) => ({
      mood,
      count: data.count,
      avgRating: Math.round((data.totalRating / data.count) * 10) / 10
    }));

    // Context Distribution
    const contextCounts = new Map<string, { count: number; totalRating: number }>();
    ratings.filter(r => r.playContext && !r.excludeFromRatings).forEach(rating => {
      if (rating.playContext) {
        const current = contextCounts.get(rating.playContext) || { count: 0, totalRating: 0 };
        contextCounts.set(rating.playContext, {
          count: current.count + 1,
          totalRating: current.totalRating + rating.rating
        });
      }
    });

    const contextDistribution = Array.from(contextCounts.entries()).map(([context, data]) => ({
      context,
      count: data.count,
      avgRating: Math.round((data.totalRating / data.count) * 10) / 10
    }));

    // Emotional Impact Trends
    const impactCounts = new Map<number, { count: number; totalRating: number }>();
    ratings.filter(r => r.emotionalImpact && !r.excludeFromRatings).forEach(rating => {
      if (rating.emotionalImpact) {
        const current = impactCounts.get(rating.emotionalImpact) || { count: 0, totalRating: 0 };
        impactCounts.set(rating.emotionalImpact, {
          count: current.count + 1,
          totalRating: current.totalRating + rating.rating
        });
      }
    });

    const emotionalImpactTrends = Array.from(impactCounts.entries()).map(([impact, data]) => ({
      impact,
      count: data.count,
      avgRating: Math.round((data.totalRating / data.count) * 10) / 10
    }));

    // Top Mood Games (games with highest mood impact)
    const topMoodGames = ratingsWithMood
      .filter(r => r.emotionalImpact && r.emotionalImpact >= 4)
      .map(rating => {
        const game = games.find(g => g.id === rating.gameId);
        return game ? { game, rating } : null;
      })
      .filter(Boolean)
      .slice(0, 6);

    return {
      moodDistribution: moodDistribution.sort((a, b) => b.count - a.count),
      contextDistribution: contextDistribution.sort((a, b) => b.count - a.count),
      emotionalImpactTrends: emotionalImpactTrends.sort((a, b) => a.impact - b.impact),
      topMoodGames,
      moodRatingCorrelation: moodDistribution.sort((a, b) => b.avgRating - a.avgRating)
    };
  }, [ratings, games]);

  const getMoodOption = (mood: string) => moodOptions.find(m => m.value === mood);
  const getContextOption = (context: string) => contextOptions.find(c => c.value === context);

  return (
    <div className="min-h-screen bg-[var(--deep-dark)] flex">
      <Sidebar />
      <main className="flex-1 p-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center space-x-3 mb-8">
            <Brain className="w-8 h-8 text-[var(--steam-blue)]" />
            <div>
              <h1 className="text-3xl font-bold text-white">Mood Analytics</h1>
              <p className="text-[var(--steam-light)] opacity-75">
                Analysiere den Zusammenhang zwischen Spielen und deiner Stimmung
              </p>
            </div>
          </div>

          {ratingsLoading ? (
            <div className="gaming-card p-12 text-center">
              <div className="animate-spin w-12 h-12 border-4 border-[var(--steam-blue)] border-t-transparent rounded-full mx-auto mb-6"></div>
              <h3 className="text-xl font-semibold text-white mb-2">Lade Mood-Daten...</h3>
            </div>
          ) : !analytics ? (
            <div className="gaming-card p-12 text-center">
              <Brain className="w-16 h-16 text-[var(--steam-light)] opacity-50 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">Keine Mood-Daten verfügbar</h3>
              <p className="text-[var(--steam-light)]">
                Bewerte Spiele mit Mood-Tracking, um deine emotionalen Gaming-Muster zu analysieren.
              </p>
            </div>
          ) : (
            <div className="grid gap-8">
              {/* Overview Stats */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <Card className="gaming-card">
                  <CardContent className="p-6">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-[var(--steam-blue)] rounded-lg flex items-center justify-center">
                        <Brain className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <p className="text-sm text-[var(--steam-light)]">Mood-Bewertungen</p>
                        <p className="text-2xl font-bold text-white">
                          {analytics.moodDistribution.reduce((sum, m) => sum + m.count, 0)}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="gaming-card">
                  <CardContent className="p-6">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-yellow-500 rounded-lg flex items-center justify-center">
                        <Star className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <p className="text-sm text-[var(--steam-light)]">Beste Stimmung</p>
                        <p className="text-2xl font-bold text-white">
                          {analytics.moodRatingCorrelation[0]?.mood 
                            ? getMoodOption(analytics.moodRatingCorrelation[0].mood)?.label.split(' ')[0] || '😊'
                            : '😊'
                          }
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="gaming-card">
                  <CardContent className="p-6">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
                        <Users className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <p className="text-sm text-[var(--steam-light)]">Häufigster Kontext</p>
                        <p className="text-2xl font-bold text-white">
                          {analytics.contextDistribution[0]?.context 
                            ? getContextOption(analytics.contextDistribution[0].context)?.label.split(' ')[0] || '🧍'
                            : '🧍'
                          }
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="gaming-card">
                  <CardContent className="p-6">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center">
                        <TrendingUp className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <p className="text-sm text-[var(--steam-light)]">Ø Emotional Impact</p>
                        <p className="text-2xl font-bold text-white">
                          {analytics.emotionalImpactTrends.length > 0
                            ? Math.round(analytics.emotionalImpactTrends.reduce((sum, e) => sum + (e.impact * e.count), 0) / 
                                       analytics.emotionalImpactTrends.reduce((sum, e) => sum + e.count, 0) * 10) / 10
                            : 3
                          }/5
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Mood Distribution */}
              <Card className="bg-gradient-to-br from-gray-900/80 to-gray-800/60 border-gray-600/40 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-white flex items-center space-x-2">
                    <Brain className="w-5 h-5 text-blue-400" />
                    <span>Stimmungsverteilung</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  {analytics.moodDistribution.map((mood) => {
                    const moodOption = getMoodOption(mood.mood);
                    const percentage = (mood.count / analytics.moodDistribution.reduce((sum, m) => sum + m.count, 0)) * 100;
                    
                    return (
                      <div key={mood.mood} className="space-y-3 p-4 bg-gray-800/40 rounded-xl border border-gray-600/30">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <span className="text-lg font-medium text-white">{moodOption?.label || mood.mood}</span>
                            <Badge variant="outline" className="bg-gray-700/50 text-gray-300 border-gray-500/50">
                              {mood.count} Spiele
                            </Badge>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Star className="w-4 h-4 text-yellow-400" />
                            <span className="text-white font-semibold">{mood.avgRating}/10</span>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <div className="w-full bg-gray-700/50 rounded-full h-3">
                            <div 
                              className="bg-gradient-to-r from-blue-500 to-purple-500 h-3 rounded-full transition-all duration-500"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                          <p className="text-sm text-gray-400">{Math.round(percentage)}% deiner Mood-Bewertungen</p>
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>

              {/* Context Distribution & Emotional Impact */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <Card className="bg-gradient-to-br from-gray-900/80 to-gray-800/60 border-gray-600/40 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center space-x-2">
                      <Users className="w-5 h-5 text-purple-400" />
                      <span>Spiel-Kontext</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {analytics.contextDistribution.map((context) => {
                      const contextOption = getContextOption(context.context);
                      const percentage = (context.count / analytics.contextDistribution.reduce((sum, c) => sum + c.count, 0)) * 100;
                      
                      return (
                        <div key={context.context} className="space-y-3 p-3 bg-gray-800/40 rounded-lg border border-gray-600/30">
                          <div className="flex items-center justify-between">
                            <span className="text-white font-medium">{contextOption?.label || context.context}</span>
                            <div className="flex items-center space-x-2">
                              <Badge variant="outline" className="bg-gray-700/50 text-gray-300 border-gray-500/50">{context.count}</Badge>
                              <span className="text-yellow-400 font-semibold">{context.avgRating}/10</span>
                            </div>
                          </div>
                          <div className="w-full bg-gray-700/50 rounded-full h-2">
                            <div 
                              className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full transition-all duration-500"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-gray-900/80 to-gray-800/60 border-gray-600/40 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center space-x-2">
                      <Target className="w-5 h-5 text-orange-400" />
                      <span>Emotionaler Einfluss</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {analytics.emotionalImpactTrends.map((impact) => {
                      const percentage = (impact.count / analytics.emotionalImpactTrends.reduce((sum, e) => sum + e.count, 0)) * 100;
                      
                      return (
                        <div key={impact.impact} className="space-y-3 p-3 bg-gray-800/40 rounded-lg border border-gray-600/30">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                              <span className="text-white font-medium">Level {impact.impact}</span>
                              <div className="flex space-x-1">
                                {[1, 2, 3, 4, 5].map((level) => (
                                  <div
                                    key={level}
                                    className={`w-4 h-4 rounded-full ${
                                      impact.impact >= level 
                                        ? 'bg-gradient-to-br from-orange-400 to-red-500' 
                                        : 'bg-gray-600'
                                    }`}
                                  />
                                ))}
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Badge variant="outline" className="bg-gray-700/50 text-gray-300 border-gray-500/50">{impact.count}</Badge>
                              <span className="text-yellow-400 font-semibold">{impact.avgRating}/10</span>
                            </div>
                          </div>
                          <div className="w-full bg-gray-700/50 rounded-full h-2">
                            <div 
                              className="bg-gradient-to-r from-orange-500 to-red-500 h-2 rounded-full transition-all duration-500"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              </div>

              {/* Top Emotional Impact Games */}
              {analytics.topMoodGames.length > 0 && (
                <Card className="gaming-card">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center space-x-2">
                      <Heart className="w-5 h-5" />
                      <span>Emotional starke Spiele</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {analytics.topMoodGames.map(({ game, rating }) => {
                        const moodOption = getMoodOption(rating.mood || '');
                        
                        return (
                          <div key={game.id} className="p-4 bg-[var(--steam-darker)] rounded-lg border border-[var(--steam-blue)]/30">
                            <h4 className="text-white font-semibold mb-2 truncate">{game.title}</h4>
                            <div className="space-y-2 text-sm">
                              <div className="flex items-center justify-between">
                                <span className="text-[var(--steam-light)]">Bewertung:</span>
                                <span className="text-yellow-400">{rating.rating}/10</span>
                              </div>
                              {rating.mood && (
                                <div className="flex items-center justify-between">
                                  <span className="text-[var(--steam-light)]">Mood:</span>
                                  <span className="text-white">{moodOption?.label.split(' ')[0] || rating.mood}</span>
                                </div>
                              )}
                              <div className="flex items-center justify-between">
                                <span className="text-[var(--steam-light)]">Impact:</span>
                                <div className="flex space-x-1">
                                  {[1, 2, 3, 4, 5].map((level) => (
                                    <div
                                      key={level}
                                      className={`w-2 h-2 rounded-full ${
                                        (rating.emotionalImpact || 0) >= level ? 'bg-[var(--steam-blue)]' : 'bg-gray-600'
                                      }`}
                                    />
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}