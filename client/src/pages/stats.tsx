import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import StatsOverview from "@/components/stats-overview";
import ChartsSection from "@/components/charts-section";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Star, Clock, Trophy } from "lucide-react";
import { Game, GameRating } from "@shared/schema";

export default function Stats() {
  const [searchTerm, setSearchTerm] = useState("");
  const [platformFilter, setPlatformFilter] = useState("all");

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/stats"],
  });

  const { data: games, isLoading: gamesLoading } = useQuery<Game[]>({
    queryKey: ["/api/games"],
  });

  const { data: platforms, isLoading: platformsLoading } = useQuery({
    queryKey: ["/api/platforms"],
  });

  const { data: topRatedGames, isLoading: ratingsLoading } = useQuery<(Game & { rating?: GameRating })[]>({
    queryKey: ["/api/games/top-rated"],
  });

  const isLoading = statsLoading || gamesLoading || platformsLoading || ratingsLoading;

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

  return (
    <div className="min-h-screen bg-[var(--deep-dark)] flex">
      <Sidebar />
      <main className="flex-1 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2" data-testid="text-page-title">
              Gaming-Statistiken
            </h1>
            <p className="text-[var(--steam-light)] opacity-75" data-testid="text-page-description">
              Detaillierte Einblicke in deine Gaming-Aktivitäten
            </p>
          </div>

          {isLoading ? (
            <div className="gaming-card p-8 text-center">
              <div className="animate-spin w-8 h-8 border-4 border-[var(--steam-blue)] border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-[var(--steam-light)]">Lade Statistiken...</p>
            </div>
          ) : (
            <div className="space-y-8">
              <StatsOverview stats={stats} />

              {filteredGames && filteredGames.length > 0 && (
                <ChartsSection games={filteredGames} />
              )}

              {/* Filter Controls */}
              <section className="gaming-card p-6">
                <h2 className="text-xl font-semibold text-white mb-4">Filter</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[var(--steam-light)] w-4 h-4" />
                    <Input
                      placeholder="Spiele suchen..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 bg-[var(--deep-dark)] border-[var(--steam-medium)] text-white"
                      data-testid="input-search-games"
                    />
                  </div>
                  
                  <Select value={platformFilter} onValueChange={setPlatformFilter}>
                    <SelectTrigger className="bg-[var(--deep-dark)] border-[var(--steam-medium)] text-white" data-testid="select-platform-filter">
                      <SelectValue placeholder="Plattform filtern" />
                    </SelectTrigger>
                    <SelectContent className="bg-[var(--deep-dark)] border-[var(--steam-medium)]">
                      <SelectItem value="all" className="text-white hover:bg-[var(--steam-medium)] focus:bg-[var(--steam-medium)]">Alle Plattformen</SelectItem>
                      {(platforms as any)?.map?.((platform: any) => (
                        <SelectItem key={platform.id} value={platform.id} className="text-white hover:bg-[var(--steam-medium)] focus:bg-[var(--steam-medium)]">{platform.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </section>
              
              {/* Top 10 Listen */}
              <div className="grid lg:grid-cols-2 gap-8">
                {/* Top 10 bestbewertete Spiele */}
                <section>
                  <h2 className="text-xl font-semibold text-white mb-4 flex items-center">
                    <Trophy className="w-5 h-5 mr-2 text-yellow-400" />
                    Top 10 bestbewertete Spiele
                  </h2>
                  <div className="gaming-card p-6">
                    {topRatedGamesList.length > 0 ? (
                      <div className="space-y-4">
                        {topRatedGamesList.map((game, index) => (
                          <div key={game.id} className="flex items-center justify-between p-3 bg-[var(--deep-dark)] rounded-lg">
                            <div className="flex items-center space-x-3">
                              <div className="w-8 h-8 bg-[var(--steam-blue)] rounded-full flex items-center justify-center text-white font-bold">
                                {index + 1}
                              </div>
                              <div>
                                <h4 className="text-white font-medium">{game.title}</h4>
                                <div className="flex items-center space-x-2 mt-1">
                                  <Star className="w-4 h-4 text-yellow-400 fill-current" />
                                  <span className="text-yellow-400 font-medium">{game.rating?.rating}/10</span>
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-[var(--steam-light)] text-sm">
                                {Math.floor((game.totalPlaytime || 0) / 60)}h gespielt
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[var(--steam-light)] text-center py-8">
                        Noch keine bewerteten Spiele vorhanden
                      </p>
                    )}
                  </div>
                </section>

                {/* Top 10 Spiele mit meister Spielzeit */}
                <section>
                  <h2 className="text-xl font-semibold text-white mb-4 flex items-center">
                    <Clock className="w-5 h-5 mr-2 text-blue-400" />
                    Top 10 Spiele mit meister Spielzeit
                  </h2>
                  <div className="gaming-card p-6">
                    {topPlaytimeGames.length > 0 ? (
                      <div className="space-y-4">
                        {topPlaytimeGames.map((game, index) => (
                          <div key={game.id} className="flex items-center justify-between p-3 bg-[var(--deep-dark)] rounded-lg">
                            <div className="flex items-center space-x-3">
                              <div className="w-8 h-8 bg-[var(--steam-blue)] rounded-full flex items-center justify-center text-white font-bold">
                                {index + 1}
                              </div>
                              <div>
                                <h4 className="text-white font-medium">{game.title}</h4>
                                <div className="text-[var(--steam-light)] text-sm">
                                  {(platforms as any)?.find?.((p: any) => p.id === game.platformId)?.name || 'Unbekannt'}
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-blue-400 font-bold">
                                {Math.floor((game.totalPlaytime || 0) / 60)}h
                              </div>
                              <div className="text-[var(--steam-light)] text-sm">
                                {game.totalPlaytime} Min
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[var(--steam-light)] text-center py-8">
                        Keine Spiele mit Spielzeit gefunden
                      </p>
                    )}
                  </div>
                </section>
              </div>

              {/* Plattform-spezifische Statistiken */}
              {(platforms as any)?.length > 0 && (
                <section>
                  <h2 className="text-xl font-semibold text-white mb-4">
                    Plattform-Statistiken
                  </h2>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {(platforms as any).map((platform: any) => {
                      const platformGames = games?.filter(g => g.platformId === platform.id) || [];
                      const totalPlaytime = platformGames.reduce((sum, game) => sum + (game.totalPlaytime || 0), 0);
                      
                      return (
                        <div key={platform.id} className="gaming-card p-6">
                          <h3 className="text-white font-semibold mb-4">{platform.name}</h3>
                          <div className="space-y-3">
                            <div className="flex justify-between">
                              <span className="text-[var(--steam-light)]">Status:</span>
                              <span className={`font-medium ${
                                platform.isConnected ? "text-green-400" : "text-red-400"
                              }`}>
                                {platform.isConnected ? "Verbunden" : "Getrennt"}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-[var(--steam-light)]">Spiele:</span>
                              <span className="text-white font-medium">{platformGames.length}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-[var(--steam-light)]">Gesamtspielzeit:</span>
                              <span className="text-white font-medium">{Math.floor(totalPlaytime / 60)}h</span>
                            </div>
                            {platform.lastSync && (
                              <div className="flex justify-between">
                                <span className="text-[var(--steam-light)]">Letzte Sync:</span>
                                <span className="text-white">
                                  {new Date(platform.lastSync).toLocaleDateString('de-DE')}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}