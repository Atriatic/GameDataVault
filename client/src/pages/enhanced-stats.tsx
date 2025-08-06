import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Gamepad2, Trophy, Star, Clock, TrendingUp, Calendar, Users } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import Sidebar from "@/components/sidebar";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search } from "lucide-react";
import { Game, GameRating } from "@shared/schema";
import GameDetailModal from "@/components/GameDetailModal";

const COLORS = ['#0EA5E9', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#F97316'];

export default function EnhancedStats() {
  const [searchTerm, setSearchTerm] = useState("");
  const [platformFilter, setPlatformFilter] = useState("all");
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);

  const { data: stats, isLoading: statsLoading } = useQuery<{
    totalGames: number;
    totalPlaytime: number;
    totalAchievements: number;
  }>({
    queryKey: ["/api/stats"],
  });

  const { data: chartData, isLoading: chartsLoading } = useQuery<{
    playtimeTimeline: { month: string; hours: number }[];
    platformDistribution: { name: string; value: number; games: number }[];
    achievementsByYear: { year: number; achievements: number }[];
  }>({
    queryKey: ["/api/stats/charts"],
  });

  const { data: games, isLoading: gamesLoading } = useQuery<Game[]>({
    queryKey: ["/api/games"],
  });

  const { data: platforms, isLoading: platformsLoading } = useQuery<{ id: string; name: string }[]>({
    queryKey: ["/api/platforms"],
  });

  const { data: topRatedGames, isLoading: ratingsLoading } = useQuery<(Game & { rating?: GameRating })[]>({
    queryKey: ["/api/games/top-rated"],
  });

  const isLoading = statsLoading || gamesLoading || platformsLoading || ratingsLoading || chartsLoading;

  // Filter games
  const filteredGames = games?.filter(game => {
    const matchesSearch = searchTerm === "" || game.title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesPlatform = platformFilter === "all" || game.platformId === platformFilter;
    return matchesSearch && matchesPlatform;
  }) || [];

  // Top 10 bestbewertete Spiele
  const topRatedGamesList = topRatedGames?.filter(g => g.rating).slice(0, 10) || [];

  // Top 10 Spiele mit meister Spielzeit
  const topPlaytimeGames = [...filteredGames]
    .filter(game => (game.totalPlaytime || 0) > 0)
    .sort((a, b) => (b.totalPlaytime || 0) - (a.totalPlaytime || 0))
    .slice(0, 10);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[var(--steam-dark)] text-white flex">
        <Sidebar />
        <main className="flex-1 p-6">
          <div className="animate-pulse space-y-8">
            <div className="h-8 bg-gray-700 rounded w-1/4"></div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="gaming-card p-6">
                  <div className="h-6 bg-gray-700 rounded mb-2"></div>
                  <div className="h-8 bg-gray-700 rounded"></div>
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--steam-dark)] text-white flex">
      <Sidebar />
      <main className="flex-1 p-6">
        <div className="max-w-7xl mx-auto space-y-8">
          <h1 className="text-3xl font-bold">📊 Statistiken</h1>

          {/* Overview Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="gaming-card p-6">
              <div className="flex items-center space-x-3">
                <Gamepad2 className="w-8 h-8 text-[var(--steam-blue)]" />
                <div>
                  <p className="text-2xl font-bold">{stats?.totalGames || 0}</p>
                  <p className="text-[var(--steam-light)]">Spiele</p>
                </div>
              </div>
            </div>

            <div className="gaming-card p-6">
              <div className="flex items-center space-x-3">
                <Clock className="w-8 h-8 text-green-400" />
                <div>
                  <p className="text-2xl font-bold">
                    {stats?.totalPlaytime ? Math.round(stats.totalPlaytime / 60) : 0}h
                  </p>
                  <p className="text-[var(--steam-light)]">Spielzeit</p>
                </div>
              </div>
            </div>

            <div className="gaming-card p-6">
              <div className="flex items-center space-x-3">
                <Trophy className="w-8 h-8 text-yellow-400" />
                <div>
                  <p className="text-2xl font-bold">{stats?.totalAchievements || 0}</p>
                  <p className="text-[var(--steam-light)]">Achievements</p>
                </div>
              </div>
            </div>

            <div className="gaming-card p-6">
              <div className="flex items-center space-x-3">
                <Users className="w-8 h-8 text-purple-400" />
                <div>
                  <p className="text-2xl font-bold">{platforms?.length || 0}</p>
                  <p className="text-[var(--steam-light)]">Plattformen</p>
                </div>
              </div>
            </div>
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Spielzeit-Verlauf */}
            <div className="gaming-card p-6">
              <h2 className="text-xl font-semibold mb-4 flex items-center space-x-2">
                <TrendingUp className="w-5 h-5 text-[var(--steam-blue)]" />
                <span>Spielzeit-Verlauf (Letzte 12 Monate)</span>
              </h2>
              
              {chartData?.playtimeTimeline && chartData.playtimeTimeline.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={chartData.playtimeTimeline}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="month" stroke="#9CA3AF" />
                    <YAxis stroke="#9CA3AF" />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151', borderRadius: '8px' }}
                      labelStyle={{ color: '#E5E7EB' }}
                    />
                    <Line type="monotone" dataKey="hours" stroke="#0EA5E9" strokeWidth={3} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-64 flex items-center justify-center text-[var(--steam-light)]">
                  Keine Spielzeit-Daten verfügbar
                </div>
              )}
            </div>

            {/* Plattform-Verteilung */}
            <div className="gaming-card p-6">
              <h2 className="text-xl font-semibold mb-4">Plattform-Verteilung</h2>
              
              {chartData?.platformDistribution && chartData.platformDistribution.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={chartData.platformDistribution}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, value }) => `${name}: ${value}h`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {chartData.platformDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-64 flex items-center justify-center text-[var(--steam-light)]">
                  Keine Plattform-Daten verfügbar
                </div>
              )}
            </div>

            {/* Achievements pro Jahr */}
            <div className="gaming-card p-6 lg:col-span-2">
              <h2 className="text-xl font-semibold mb-4 flex items-center space-x-2">
                <Trophy className="w-5 h-5 text-yellow-400" />
                <span>Achievements pro Jahr</span>
              </h2>
              
              {chartData?.achievementsByYear && chartData.achievementsByYear.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={chartData.achievementsByYear}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="year" stroke="#9CA3AF" />
                    <YAxis stroke="#9CA3AF" />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151', borderRadius: '8px' }}
                      labelStyle={{ color: '#E5E7EB' }}
                    />
                    <Bar dataKey="achievements" fill="#F59E0B" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-64 flex items-center justify-center text-[var(--steam-light)]">
                  Keine Achievement-Daten verfügbar
                </div>
              )}
            </div>
          </div>

          {/* Game Lists */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Top bewertete Spiele */}
            <div className="gaming-card p-6">
              <h2 className="text-xl font-semibold mb-4 flex items-center space-x-2">
                <Star className="w-5 h-5 text-yellow-400" />
                <span>Top 10 bestbewertete Spiele</span>
              </h2>
              
              <div className="space-y-3">
                {topRatedGamesList.length > 0 ? (
                  topRatedGamesList.map((game, index) => (
                    <div
                      key={game.id}
                      className="flex items-center justify-between p-3 bg-black/20 rounded-lg hover:bg-black/30 cursor-pointer transition-colors"
                      onClick={() => setSelectedGame(game)}
                      data-testid={`game-card-rated-${index}`}
                    >
                      <div className="flex items-center space-x-3">
                        <span className="text-[var(--steam-blue)] font-bold">#{index + 1}</span>
                        <div>
                          <p className="font-medium text-white truncate">{game.title}</p>
                          <p className="text-sm text-[var(--steam-light)]">
                            {game.rating?.rating}/10
                            {game.rating?.isFavorite && " ❤️"}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-[var(--steam-light)] text-center py-8">
                    Noch keine bewerteten Spiele vorhanden
                  </p>
                )}
              </div>
            </div>

            {/* Top Spielzeit */}
            <div className="gaming-card p-6">
              <h2 className="text-xl font-semibold mb-4 flex items-center space-x-2">
                <Clock className="w-5 h-5 text-green-400" />
                <span>Top 10 meiste Spielzeit</span>
              </h2>
              
              <div className="space-y-3">
                {topPlaytimeGames.length > 0 ? (
                  topPlaytimeGames.map((game, index) => (
                    <div
                      key={game.id}
                      className="flex items-center justify-between p-3 bg-black/20 rounded-lg hover:bg-black/30 cursor-pointer transition-colors"
                      onClick={() => setSelectedGame(game)}
                      data-testid={`game-card-playtime-${index}`}
                    >
                      <div className="flex items-center space-x-3">
                        <span className="text-[var(--steam-blue)] font-bold">#{index + 1}</span>
                        <div>
                          <p className="font-medium text-white truncate">{game.title}</p>
                          <p className="text-sm text-[var(--steam-light)]">
                            {Math.round((game.totalPlaytime || 0) / 60)}h {(game.totalPlaytime || 0) % 60}m
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-[var(--steam-light)] text-center py-8">
                    Keine Spielzeit-Daten verfügbar
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Platform Statistics */}
          {chartData?.platformDistribution && chartData.platformDistribution.length > 0 && (
            <div className="gaming-card p-6">
              <h2 className="text-xl font-semibold mb-4">Plattform-Statistiken</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {chartData.platformDistribution.map((platform, index) => (
                  <div key={index} className="p-4 bg-black/20 rounded-lg">
                    <h3 className="font-semibold text-white mb-2">{platform.name}</h3>
                    <div className="space-y-1">
                      <p className="text-sm text-[var(--steam-light)]">
                        Spiele: {platform.games}
                      </p>
                      <p className="text-sm text-[var(--steam-light)]">
                        Spielzeit: {platform.value}h
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Game Detail Modal */}
      {selectedGame && (
        <GameDetailModal
          game={selectedGame}
          isOpen={!!selectedGame}
          onClose={() => setSelectedGame(null)}
        />
      )}
    </div>
  );
}