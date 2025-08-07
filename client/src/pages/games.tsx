import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import GameDetailModal from "@/components/GameDetailModal";
import GameRatingDialog from "@/components/game-rating-dialog";
import GameAddDialog from "@/components/game-add-dialog";
import StarRating from "@/components/ui/star-rating";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Search, Filter, SortAsc, SortDesc, Clock, Trophy, Star } from "lucide-react";
import { Game, GameRating, Platform } from "@shared/schema";

type GameWithExtras = Game & { 
  rating?: GameRating;
  platformName?: string;
  genre?: string;
};

export default function Games() {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<"title" | "playtime" | "rating" | "lastPlayed">("title");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [filterRating, setFilterRating] = useState<string>("all");
  const [filterGenre, setFilterGenre] = useState<string>("all");
  const [filterPlatform, setFilterPlatform] = useState<string>("all");
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);

  const { data: games, isLoading: gamesLoading } = useQuery<Game[]>({
    queryKey: ["/api/games"],
  });

  const { data: platforms } = useQuery<Platform[]>({
    queryKey: ["/api/platforms"],
  });

  const { data: topRatedGames } = useQuery<(Game & { rating?: GameRating })[]>({
    queryKey: ["/api/games/top-rated"],
  });

  const { data: ratings } = useQuery<GameRating[]>({
    queryKey: ["/api/ratings"],
  });

  // Helper function to get game rating
  const getGameRating = (gameId: string) => {
    return ratings?.find(r => r.gameId === gameId);
  };

  // Erweitere Spiele-Daten mit zusätzlichen Informationen
  const gamesWithExtras = useMemo((): GameWithExtras[] => {
    if (!games || !platforms) return [];

    return games.map(game => {
      const platform = platforms.find(p => p.id === game.platformId);
      const rating = getGameRating(game.id);
      
      // Bestimme Genre basierend auf Spielname und IGDB-Daten
      let genre = game.genres || "Action";
      if (typeof genre === 'string' && genre.includes(',')) {
        genre = genre.split(',')[0].trim(); // Nimm das erste Genre
      }
      
      // Fallback für Spiele ohne Genre-Daten
      if (!genre || genre === "Action") {
        if (game.title.toLowerCase().includes("zelda") || game.title.toLowerCase().includes("mario")) {
          genre = "Adventure";
        } else if (game.title.toLowerCase().includes("fifa") || game.title.toLowerCase().includes("sports")) {
          genre = "Sport";
        } else if (game.title.toLowerCase().includes("wow") || game.title.toLowerCase().includes("diablo")) {
          genre = "RPG";
        } else if (game.title.toLowerCase().includes("overwatch") || game.title.toLowerCase().includes("apex")) {
          genre = "Shooter";
        } else if (game.title.toLowerCase().includes("spider-man") || game.title.toLowerCase().includes("god of war")) {
          genre = "Action-Adventure";
        }
      }

      return {
        ...game,
        rating,
        platformName: platform?.name || "Unbekannt",
        genre,
      };
    });
  }, [games, platforms, ratings]);

  // Filter und Sortierung
  const filteredAndSortedGames = useMemo(() => {
    let filtered = gamesWithExtras.filter(game => {
      const matchesSearch = game.title.toLowerCase().includes(searchTerm.toLowerCase());
      
      let matchesRating = true;
      if (filterRating === "rated") {
        matchesRating = !!game.rating && !game.rating.excludeFromRatings;
      } else if (filterRating === "unrated") {
        matchesRating = !game.rating || (game.rating && game.rating.excludeFromRatings);
      } else if (filterRating !== "all") {
        const minRating = parseInt(filterRating);
        matchesRating = game.rating && !game.rating.excludeFromRatings && game.rating.rating >= minRating;
      }
      
      const matchesGenre = filterGenre === "all" || game.genre === filterGenre;
      const matchesPlatform = filterPlatform === "all" || game.platformName === filterPlatform;

      return matchesSearch && matchesRating && matchesGenre && matchesPlatform;
    });

    // Sortierung
    filtered.sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case "title":
          comparison = a.title.localeCompare(b.title);
          break;
        case "playtime":
          comparison = (a.totalPlaytime || 0) - (b.totalPlaytime || 0);
          break;
        case "rating":
          // Sort by rating, respecting sort order
          const aValue = a.rating && !a.rating.excludeFromRatings ? a.rating.rating : -1;
          const bValue = b.rating && !b.rating.excludeFromRatings ? b.rating.rating : -1;
          
          if (aValue >= 0 && bValue >= 0) {
            comparison = aValue - bValue; // Base comparison
          } else if (aValue >= 0) {
            comparison = -1; // a has rating, b doesn't
          } else if (bValue >= 0) {
            comparison = 1; // b has rating, a doesn't
          } else {
            comparison = a.title.localeCompare(b.title); // Both unrated, sort alphabetically
          }
          break;
        case "lastPlayed":
          const aDate = a.lastPlayed ? new Date(a.lastPlayed).getTime() : 0;
          const bDate = b.lastPlayed ? new Date(b.lastPlayed).getTime() : 0;
          comparison = aDate - bDate;
          break;
      }
      return sortOrder === "asc" ? comparison : -comparison;
    });

    return filtered;
  }, [gamesWithExtras, searchTerm, sortBy, sortOrder, filterRating, filterGenre, filterPlatform]);

  // Eindeutige Genres und Plattformen für Filter
  const availableGenres = useMemo(() => {
    const genres = [...new Set(gamesWithExtras.map(game => game.genre))];
    return genres.sort();
  }, [gamesWithExtras]);

  const availablePlatforms = useMemo(() => {
    const platformNames = [...new Set(gamesWithExtras.map(game => game.platformName))];
    return platformNames.sort();
  }, [gamesWithExtras]);

  const toggleSortOrder = () => {
    setSortOrder(prev => prev === "asc" ? "desc" : "asc");
  };

  const formatPlaytime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  // Genre-spezifische Farbpalette
  const getGenreColors = (genre: string) => {
    const colors = {
      'Action': { bg: 'from-red-900/20 to-orange-900/20', border: 'border-red-600/30', text: 'text-red-300' },
      'Adventure': { bg: 'from-green-900/20 to-emerald-900/20', border: 'border-green-600/30', text: 'text-green-300' },
      'RPG': { bg: 'from-purple-900/20 to-violet-900/20', border: 'border-purple-600/30', text: 'text-purple-300' },
      'Shooter': { bg: 'from-gray-900/20 to-slate-900/20', border: 'border-gray-600/30', text: 'text-gray-300' },
      'Sport': { bg: 'from-blue-900/20 to-cyan-900/20', border: 'border-blue-600/30', text: 'text-blue-300' },
      'Racing': { bg: 'from-yellow-900/20 to-amber-900/20', border: 'border-yellow-600/30', text: 'text-yellow-300' },
      'Strategy': { bg: 'from-indigo-900/20 to-blue-900/20', border: 'border-indigo-600/30', text: 'text-indigo-300' },
      'Simulation': { bg: 'from-teal-900/20 to-cyan-900/20', border: 'border-teal-600/30', text: 'text-teal-300' },
      'Puzzle': { bg: 'from-pink-900/20 to-rose-900/20', border: 'border-pink-600/30', text: 'text-pink-300' },
      'Horror': { bg: 'from-red-950/30 to-black/30', border: 'border-red-800/40', text: 'text-red-400' }
    };
    
    return colors[genre as keyof typeof colors] || colors['Action'];
  };

  return (
    <div className="min-h-screen bg-[var(--deep-dark)] flex">
      <Sidebar />
      <main className="flex-1 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8 flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2" data-testid="text-page-title">
                Meine Spiele
              </h1>
              <p className="text-[var(--steam-light)] opacity-75" data-testid="text-page-description">
                Verwalte und durchsuche deine komplette Spielebibliothek
              </p>
            </div>
            <GameAddDialog />
          </div>

          {/* Filter und Suche */}
          <div className="gaming-card p-6 mb-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6">
              {/* Suche */}
              <div className="lg:col-span-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[var(--steam-light)]" />
                  <Input
                    placeholder="Spiele durchsuchen..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 bg-[var(--deep-dark)] border-[var(--steam-medium)] text-white"
                    data-testid="input-search-games"
                  />
                </div>
              </div>

              {/* Sortierung */}
              <div className="flex space-x-2">
                <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
                  <SelectTrigger className="bg-[var(--deep-dark)] border-[var(--steam-medium)] text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[var(--card-bg)] border-[var(--steam-medium)]">
                    <SelectItem value="title" className="text-white">Titel</SelectItem>
                    <SelectItem value="playtime" className="text-white">Spielzeit</SelectItem>
                    <SelectItem value="rating" className="text-white">Bewertung</SelectItem>
                    <SelectItem value="lastPlayed" className="text-white">Zuletzt gespielt</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={toggleSortOrder}
                  className="bg-[var(--deep-dark)] border-[var(--steam-medium)] text-white"
                  data-testid="button-sort-order"
                >
                  {sortOrder === "asc" ? <SortAsc className="w-4 h-4" /> : <SortDesc className="w-4 h-4" />}
                </Button>
              </div>

              {/* Filter: Bewertung */}
              <Select value={filterRating} onValueChange={setFilterRating}>
                <SelectTrigger className="bg-[var(--deep-dark)] border-[var(--steam-medium)] text-white">
                  <SelectValue placeholder="Bewertung" />
                </SelectTrigger>
                <SelectContent className="bg-[var(--card-bg)] border-[var(--steam-medium)]">
                  <SelectItem value="all" className="text-white">Alle Bewertungen</SelectItem>
                  <SelectItem value="5" className="text-white">⭐⭐⭐⭐⭐</SelectItem>
                  <SelectItem value="4" className="text-white">⭐⭐⭐⭐</SelectItem>
                  <SelectItem value="3" className="text-white">⭐⭐⭐</SelectItem>
                  <SelectItem value="unrated" className="text-white">Unbewertet</SelectItem>
                </SelectContent>
              </Select>

              {/* Filter: Genre */}
              <Select value={filterGenre} onValueChange={setFilterGenre}>
                <SelectTrigger className="bg-[var(--deep-dark)] border-[var(--steam-medium)] text-white">
                  <SelectValue placeholder="Genre" />
                </SelectTrigger>
                <SelectContent className="bg-[var(--card-bg)] border-[var(--steam-medium)]">
                  <SelectItem value="all" className="text-white">Alle Genres</SelectItem>
                  {availableGenres.map(genre => (
                    <SelectItem key={genre} value={genre} className="text-white">
                      {genre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Filter: Plattform */}
              <Select value={filterPlatform} onValueChange={setFilterPlatform}>
                <SelectTrigger className="bg-[var(--deep-dark)] border-[var(--steam-medium)] text-white">
                  <SelectValue placeholder="Plattform" />
                </SelectTrigger>
                <SelectContent className="bg-[var(--card-bg)] border-[var(--steam-medium)]">
                  <SelectItem value="all" className="text-white">Alle Plattformen</SelectItem>
                  {availablePlatforms.map(platform => (
                    <SelectItem key={platform} value={platform} className="text-white">
                      {platform}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Aktive Filter anzeigen */}
            {(searchTerm || filterRating !== "all" || filterGenre !== "all" || filterPlatform !== "all") && (
              <div className="flex flex-wrap gap-2 mt-4">
                {searchTerm && (
                  <Badge variant="secondary" className="bg-[var(--steam-blue)] text-white">
                    Suche: {searchTerm}
                  </Badge>
                )}
                {filterRating !== "all" && (
                  <Badge variant="secondary" className="bg-[var(--steam-blue)] text-white">
                    Bewertung: {filterRating === "unrated" ? "Unbewertet" : `${filterRating} Sterne`}
                  </Badge>
                )}
                {filterGenre !== "all" && (
                  <Badge variant="secondary" className="bg-[var(--steam-blue)] text-white">
                    Genre: {filterGenre}
                  </Badge>
                )}
                {filterPlatform !== "all" && (
                  <Badge variant="secondary" className="bg-[var(--steam-blue)] text-white">
                    Plattform: {filterPlatform}
                  </Badge>
                )}
              </div>
            )}
          </div>

          {/* Spiele-Liste */}
          {gamesLoading ? (
            <div className="gaming-card p-8 text-center">
              <div className="animate-spin w-8 h-8 border-4 border-[var(--steam-blue)] border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-[var(--steam-light)]">Lade Spiele...</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-[var(--steam-light)] opacity-75">
                  {filteredAndSortedGames.length} von {gamesWithExtras.length} Spielen
                </p>
              </div>

              {filteredAndSortedGames.length > 0 ? (
                <div className="grid gap-4">
                  {filteredAndSortedGames.map((game) => (
                    <div 
                      key={game.id} 
                      className={`gaming-card p-6 cursor-pointer transition-all duration-300 hover:scale-[1.02] hover:shadow-xl hover:shadow-black/20 bg-gradient-to-r ${getGenreColors(game.genre).bg} hover:from-black/40 hover:to-gray-900/40 ${getGenreColors(game.genre).border} ${
                        game.rating?.excludeFromRatings ? 'opacity-50 saturate-50' : ''
                      }`} 
                      onClick={() => setSelectedGame(game)}
                    >
                      <div className="flex items-center space-x-6">
                        {/* Game Cover */}
                        <div className="w-20 h-20 bg-gray-600 rounded-lg flex items-center justify-center flex-shrink-0">
                          {game.coverImage ? (
                            <img 
                              src={game.coverImage} 
                              alt={game.title}
                              className="w-full h-full object-cover rounded-lg"
                            />
                          ) : (
                            <span className="text-3xl">🎮</span>
                          )}
                        </div>

                        {/* Game Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between">
                            <div className="flex-1 min-w-0">
                              <h3 className="text-white font-semibold text-lg mb-1 truncate">
                                {game.title}
                              </h3>
                              
                              <div className="flex items-center space-x-4 mb-2">
                                <Badge variant="outline" className="border-[var(--steam-medium)] text-[var(--steam-light)]">
                                  {game.platformName}
                                </Badge>
                                <Badge variant="outline" className={`${getGenreColors(game.genre).border} ${getGenreColors(game.genre).text}`}>
                                  {game.genre}
                                </Badge>
                              </div>

                              <div className="flex items-center space-x-6 text-sm text-[var(--steam-light)] opacity-75">
                                <div className="flex items-center space-x-1">
                                  <Clock className="w-4 h-4" />
                                  <span>{formatPlaytime(game.totalPlaytime || 0)}</span>
                                </div>
                                {game.achievements && game.achievements > 0 && (
                                  <div className="flex items-center space-x-1">
                                    <Trophy className="w-4 h-4" />
                                    <span>{game.achievements} Achievements</span>
                                  </div>
                                )}
                                {game.lastPlayed && (
                                  <span>
                                    Zuletzt: {new Date(game.lastPlayed).toLocaleDateString('de-DE')}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Rating and Actions */}
                            <div className="flex items-center space-x-4 flex-shrink-0">
                              {game.rating && !game.rating.excludeFromRatings ? (
                                <div className="flex items-center space-x-1">
                                  <Star className="w-4 h-4 text-yellow-400 fill-current" />
                                  <span className="text-white font-medium">{game.rating.rating}/10</span>
                                </div>
                              ) : game.rating && game.rating.excludeFromRatings ? (
                                <span className="text-gray-400 text-xs">Von Bewertung ausgeschlossen</span>
                              ) : (
                                <span className="text-[var(--steam-light)] text-sm">Noch nicht bewertet</span>
                              )}
                              
                              <GameRatingDialog
                                gameId={game.id}
                                gameTitle={game.title}
                                currentRating={game.rating?.rating || 0}
                                currentReview={game.rating?.review || ""}
                              >
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="bg-transparent border-[var(--steam-medium)] text-[var(--steam-light)] hover:bg-[var(--steam-blue)]"
                                  data-testid={`button-rate-${game.id}`}
                                >
                                  <Star className="w-4 h-4 mr-1" />
                                  {game.rating ? "Bearbeiten" : "Bewerten"}
                                </Button>
                              </GameRatingDialog>
                            </div>
                          </div>
                          
                          {game.rating?.review && (
                            <p className="text-[var(--steam-light)] text-sm mt-3 p-3 bg-[var(--deep-dark)] rounded-lg">
                              "{game.rating.review}"
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="gaming-card p-8 text-center">
                  <div className="text-4xl mb-4">🎮</div>
                  <h3 className="text-white font-semibold mb-2">
                    {searchTerm ? "Keine Spiele gefunden" : "Noch keine Spiele"}
                  </h3>
                  <p className="text-[var(--steam-light)] opacity-75 mb-4">
                    {searchTerm 
                      ? "Versuche andere Suchbegriffe oder Filter."
                      : "Verbinde deine Gaming-Plattformen und synchronisiere deine Spiele."}
                  </p>
                </div>
              )}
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