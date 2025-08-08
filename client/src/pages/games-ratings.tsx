import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  Search,
  Grid,
  List,
  Star,
  Clock,
  Calendar,
  Heart,
  EyeOff,
  Gamepad2,
  Edit3,
  Filter,
  SortAsc,
  SortDesc,
  ArrowLeft,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Sidebar from "@/components/sidebar";
import GameDetailModal from "@/components/GameDetailModal";
import GameRatingDialog from "@/components/game-rating-dialog";
import { apiRequest } from "@/lib/queryClient";
import type { Game, GameRating, Platform } from "@shared/schema";

// Types
type GameWithExtras = Game & {
  rating?: GameRating;
  platformName?: string;
};

// Mock mood and context options
const MOOD_OPTIONS = [
  { value: "excited", label: "😆 Aufgeregt" },
  { value: "happy", label: "😊 Glücklich" },
  { value: "relaxed", label: "😌 Entspannt" },
  { value: "focused", label: "🎯 Fokussiert" },
  { value: "nostalgic", label: "😌 Nostalgisch" },
  { value: "competitive", label: "🔥 Wettbewerbsorientiert" },
  { value: "frustrated", label: "😤 Frustriert" },
  { value: "bored", label: "😑 Gelangweilt" },
];

const CONTEXT_OPTIONS = [
  { value: "solo", label: "🎮 Solo" },
  { value: "coop", label: "👥 Coop" },
  { value: "multiplayer", label: "🌐 Multiplayer" },
  { value: "competitive", label: "🏆 Kompetitiv" },
  { value: "casual", label: "😎 Casual" },
  { value: "streaming", label: "📺 Streaming" },
];

// Genre color mapping
const getGenreColors = (genre: string) => {
  const colors = {
    "Action": {
      accent: "border-red-500",
      bg: "bg-red-500/20",
      text: "text-red-300",
      gradient: "from-red-500/20"
    },
    "Adventure": {
      accent: "border-green-500",
      bg: "bg-green-500/20", 
      text: "text-green-300",
      gradient: "from-green-500/20"
    },
    "RPG": {
      accent: "border-purple-500",
      bg: "bg-purple-500/20",
      text: "text-purple-300", 
      gradient: "from-purple-500/20"
    },
    "Strategy": {
      accent: "border-blue-500",
      bg: "bg-blue-500/20",
      text: "text-blue-300",
      gradient: "from-blue-500/20"
    },
    "Shooter": {
      accent: "border-orange-500",
      bg: "bg-orange-500/20",
      text: "text-orange-300",
      gradient: "from-orange-500/20"
    },
    "Sports": {
      accent: "border-yellow-500",
      bg: "bg-yellow-500/20",
      text: "text-yellow-300",
      gradient: "from-yellow-500/20"
    },
    "Racing": {
      accent: "border-cyan-500",
      bg: "bg-cyan-500/20",
      text: "text-cyan-300",
      gradient: "from-cyan-500/20"
    },
    "Puzzle": {
      accent: "border-indigo-500",
      bg: "bg-indigo-500/20",
      text: "text-indigo-300",
      gradient: "from-indigo-500/20"
    }
  };
  
  return colors[genre as keyof typeof colors] || colors["Action"];
};

export default function GamesRatingsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRating, setFilterRating] = useState("all");
  const [filterGenre, setFilterGenre] = useState("all");
  const [filterPlatform, setFilterPlatform] = useState("all");
  const [filterFavorites, setFilterFavorites] = useState(false);
  const [sortBy, setSortBy] = useState("title");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [isRatingDialogOpen, setIsRatingDialogOpen] = useState(false);
  const [ratingGameId, setRatingGameId] = useState("");
  const [editingRating, setEditingRating] = useState<GameRating | null>(null);

  const queryClient = useQueryClient();

  // Fetch data
  const { data: games = [], isLoading: gamesLoading } = useQuery<Game[]>({
    queryKey: ["/api/games"],
  });

  const { data: platforms = [] } = useQuery<Platform[]>({
    queryKey: ["/api/platforms"],
  });

  const { data: ratings = [] } = useQuery<GameRating[]>({
    queryKey: ["/api/ratings"],
  });

  // Create games with ratings and platform names
  const gamesWithExtras = useMemo(() => {
    return games.map(game => {
      const platform = platforms.find(p => p.id === game.platformId);
      const rating = ratings.find(r => r.gameId === game.id);
      
      return {
        ...game,
        rating,
        platformName: platform?.name || "Unknown Platform",
      };
    });
  }, [games, platforms, ratings]);

  // Filtering and sorting
  const filteredAndSortedGames = useMemo(() => {
    let filtered = gamesWithExtras.filter(game => {
      const matchesSearch = game.title.toLowerCase().includes(searchTerm.toLowerCase());
      
      let matchesRating = true;
      if (filterRating === "rated") {
        matchesRating = !!game.rating && !(game.rating.excludeFromRatings || false);
      } else if (filterRating === "unrated") {
        matchesRating = !game.rating || (game.rating && (game.rating.excludeFromRatings || false));
      } else if (filterRating !== "all") {
        const minRating = parseInt(filterRating);
        matchesRating = game.rating && !(game.rating.excludeFromRatings || false) && game.rating.rating >= minRating;
      }
      
      const matchesGenre = filterGenre === "all" || game.genre === filterGenre;
      const matchesPlatform = filterPlatform === "all" || game.platformName === filterPlatform;
      const matchesFavorites = !filterFavorites || (game.rating && game.rating.isFavorite);
      
      return matchesSearch && matchesRating && matchesGenre && matchesPlatform && matchesFavorites;
    });

    // Sort games
    filtered.sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case "title":
          comparison = a.title.localeCompare(b.title);
          break;
        case "playtime":
          comparison = (b.totalPlaytime || 0) - (a.totalPlaytime || 0);
          break;
        case "rating":
          const aRating = a.rating && !a.rating.excludeFromRatings ? a.rating.rating : -1;
          const bRating = b.rating && !b.rating.excludeFromRatings ? b.rating.rating : -1;
          comparison = bRating - aRating;
          break;
        case "lastPlayed":
          const aDate = a.lastPlayed ? new Date(a.lastPlayed).getTime() : 0;
          const bDate = b.lastPlayed ? new Date(b.lastPlayed).getTime() : 0;
          comparison = bDate - aDate;
          break;
      }
      
      return sortOrder === "asc" ? comparison : -comparison;
    });

    return filtered;
  }, [gamesWithExtras, searchTerm, filterRating, filterGenre, filterPlatform, filterFavorites, sortBy, sortOrder]);

  // Get unique values for filters
  const uniqueGenres = useMemo(() => {
    const genres = gamesWithExtras.map(g => g.genre).filter(Boolean);
    return Array.from(new Set(genres));
  }, [gamesWithExtras]);

  const uniquePlatforms = useMemo(() => {
    const platforms = gamesWithExtras.map(g => g.platformName).filter(Boolean);
    return Array.from(new Set(platforms));
  }, [gamesWithExtras]);

  // Rating mutations
  const createRatingMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("/api/ratings", "POST", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ratings"] });
      setIsRatingDialogOpen(false);
      setEditingRating(null);
    },
  });

  const updateRatingMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<GameRating> }) => {
      return apiRequest(`/api/ratings/${id}`, "PATCH", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ratings"] });
      setIsRatingDialogOpen(false);
      setEditingRating(null);
    },
  });

  const handleRate = (game: GameWithExtras) => {
    const existingRating = game.rating;
    setRatingGameId(game.id);
    setEditingRating(existingRating || null);
    setIsRatingDialogOpen(true);
  };

  const formatPlaytime = (minutes: number | null | undefined) => {
    if (!minutes) return "0h";
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const getMoodEmoji = (mood?: string) => {
    const moodOption = MOOD_OPTIONS.find(m => m.value === mood);
    return moodOption ? moodOption.label.split(' ')[0] : '😐';
  };

  const getContextEmoji = (context?: string) => {
    const contextOption = CONTEXT_OPTIONS.find(c => c.value === context);
    return contextOption ? contextOption.label.split(' ')[0] : '🎮';
  };

  const GameCard = ({ game }: { game: GameWithExtras }) => {
    const genreColors = getGenreColors(game.genre || "Action");
    
    return (
    <Card 
      className={`gaming-card transition-all duration-300 cursor-pointer group transform hover:-translate-y-1 hover:scale-[1.02] relative overflow-hidden hover:shadow-lg ${genreColors.accent}`}
      onClick={() => setSelectedGame(game)}
      data-testid={`game-card-${game.id}`}
    >
      <div className={`absolute inset-0 bg-gradient-to-r ${genreColors.gradient} to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none`} />
      
      <CardContent className="p-4 relative z-10">
        <div className="flex items-start space-x-4">
          <div className="w-16 h-16 rounded bg-[var(--steam-darker)] flex items-center justify-center flex-shrink-0">
            {game.coverImage ? (
              <img 
                src={game.coverImage} 
                alt={game.title}
                className="w-full h-full object-cover rounded transition-transform duration-300 group-hover:scale-110"
              />
            ) : (
              <Gamepad2 className="w-8 h-8 text-[var(--steam-light)] group-hover:text-white transition-colors duration-300" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <h3 className={`font-semibold truncate transition-colors duration-300 group-hover:text-white ${genreColors.text}`}>
                  {game.title}
                </h3>
                <p className="text-[var(--steam-light)] text-sm group-hover:text-white transition-colors duration-300">{game.platformName}</p>
                
                <div className="flex items-center space-x-4 mt-2 text-xs text-[var(--steam-light)] group-hover:text-gray-300 transition-colors duration-300">
                  <div className="flex items-center space-x-1">
                    <Clock className="w-3 h-3 group-hover:text-white transition-colors duration-300" />
                    <span>{formatPlaytime(game.totalPlaytime)}</span>
                  </div>
                  {game.lastPlayed && (
                    <div className="flex items-center space-x-1">
                      <Calendar className="w-3 h-3 group-hover:text-white transition-colors duration-300" />
                      <span>{new Date(game.lastPlayed).toLocaleDateString()}</span>
                    </div>
                  )}
                  <Badge variant="secondary" className={`text-xs transition-all duration-300 border-0 group-hover:scale-105 ${genreColors.bg} ${genreColors.text}`}>
                    {game.genre}
                  </Badge>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                {game.rating && !(game.rating.excludeFromRatings || false) && (
                  <div className={`flex items-center space-x-1 bg-black/50 rounded px-2 py-1 transition-all duration-300 group-hover:scale-105 ${genreColors.bg} group-hover:${genreColors.bg}`}>
                    <Star className="w-3 h-3 text-yellow-400 fill-current group-hover:text-white transition-colors duration-300" />
                    <span className="text-white text-xs font-medium">{game.rating.rating}</span>
                  </div>
                )}
                
                <div className="flex items-center space-x-2">
                  {game.rating?.isFavorite && (
                    <div className="bg-red-500/20 rounded-full p-1 transition-all duration-300 group-hover:bg-red-400/30 group-hover:scale-110">
                      <Heart className="w-4 h-4 text-red-400 fill-current transition-transform duration-300 group-hover:scale-110" />
                    </div>
                  )}
                  {game.rating?.mood && (
                    <span className="text-lg transition-transform duration-300 group-hover:scale-125">{getMoodEmoji(game.rating.mood)}</span>
                  )}
                  {game.rating?.playContext && (
                    <span className="text-lg transition-transform duration-300 group-hover:scale-125">{getContextEmoji(game.rating.playContext)}</span>
                  )}
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRate(game);
                  }}
                  className={`text-xs transition-all duration-300 hover:border-transparent group-hover:scale-105 hover:shadow-md hover:${genreColors.bg} hover:${genreColors.text}`}
                  data-testid={`rate-game-${game.id}`}
                >
                  <Edit3 className="w-3 h-3 mr-1 transition-transform duration-300 group-hover:rotate-12" />
                  {game.rating ? 'Bearbeiten' : 'Bewerten'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
    );
  };

  const GameTile = ({ game }: { game: GameWithExtras }) => {
    const genreColors = getGenreColors(game.genre || "Action");
    
    return (
    <Card 
      className={`gaming-card transition-all duration-300 cursor-pointer group aspect-[3/4] relative overflow-hidden transform hover:-translate-y-2 hover:scale-105 hover:shadow-xl ${genreColors.accent}`}
      onClick={() => setSelectedGame(game)}
      data-testid={`game-tile-${game.id}`}
    >
      <div className={`absolute inset-0 bg-gradient-to-br ${genreColors.gradient} to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10`} />
      
      <CardContent className="p-0 h-full relative">
        <div className="relative h-2/3 bg-[var(--steam-darker)] overflow-hidden">
          {game.coverImage ? (
            <img 
              src={game.coverImage} 
              alt={game.title}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
              <Gamepad2 className="w-12 h-12 text-[var(--steam-light)] group-hover:text-white transition-colors duration-300" />
            </div>
          )}
          
          {game.rating && !(game.rating.excludeFromRatings || false) && (
            <div className={`absolute top-2 right-2 bg-black/70 rounded px-2 py-1 flex items-center space-x-1 transition-all duration-300 group-hover:scale-110 ${genreColors.bg}`}>
              <Star className="w-3 h-3 text-yellow-400 fill-current group-hover:text-white transition-colors duration-300" />
              <span className="text-white text-xs font-medium">{game.rating.rating}</span>
            </div>
          )}

          <div className="absolute top-2 left-2 flex space-x-1">
            {game.rating?.isFavorite && (
              <div className="bg-red-500/90 rounded-full p-1 transition-all duration-300 group-hover:scale-110 group-hover:bg-red-400">
                <Heart className="w-3 h-3 text-white fill-current transition-transform duration-300 group-hover:scale-110" />
              </div>
            )}
            {(game.rating?.excludeFromRatings || false) && (
              <div className="bg-gray-500/90 rounded-full p-1 transition-all duration-300 group-hover:scale-110 group-hover:bg-gray-400">
                <EyeOff className="w-3 h-3 text-white transition-transform duration-300 group-hover:scale-110" />
              </div>
            )}
          </div>
        </div>

        <div className="p-3 h-1/3 flex flex-col justify-between relative z-20">
          <div>
            <h3 className={`font-semibold text-sm truncate transition-colors duration-300 group-hover:text-white ${genreColors.text}`}>
              {game.title}
            </h3>
            <p className="text-[var(--steam-light)] text-xs truncate group-hover:text-white transition-colors duration-300">{game.platformName}</p>
          </div>

          <div className="flex items-center justify-between mt-2">
            <div className="flex items-center space-x-1 text-xs text-[var(--steam-light)] group-hover:text-gray-300 transition-colors duration-300">
              <Clock className="w-3 h-3 group-hover:text-white transition-colors duration-300" />
              <span>{formatPlaytime(game.totalPlaytime)}</span>
            </div>
            
            <div className="flex items-center space-x-1">
              {game.rating?.mood && (
                <span className="text-sm transition-transform duration-300 group-hover:scale-125">{getMoodEmoji(game.rating.mood)}</span>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={(e) => {
                  e.stopPropagation();
                  handleRate(game);
                }}
                className={`text-xs h-6 px-2 transition-all duration-300 hover:border-transparent group-hover:scale-110 hover:shadow-md hover:${genreColors.bg} hover:${genreColors.text}`}
                data-testid={`rate-game-tile-${game.id}`}
              >
                <Edit3 className="w-3 h-3 transition-transform duration-300 hover:rotate-12" />
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
    );
  };

  if (gamesLoading) {
    return (
      <div className="min-h-screen bg-[var(--deep-dark)] flex">
        <Sidebar />
        <main className="flex-1 p-8">
          <div className="max-w-7xl mx-auto">
            <div className="gaming-card p-12 text-center">
              <div className="animate-spin w-12 h-12 border-4 border-[var(--steam-blue)] border-t-transparent rounded-full mx-auto mb-6"></div>
              <h3 className="text-xl font-semibold text-white mb-2">Lade Spiele...</h3>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--deep-dark)] flex">
      <Sidebar />
      <main className="flex-1 p-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2" data-testid="text-page-title">
                Meine Spiele & Bewertungen
              </h1>
              <p className="text-[var(--steam-light)] opacity-75" data-testid="text-page-description">
                Verwalte deine Spielebibliothek und füge Bewertungen hinzu
              </p>
            </div>
            
            {/* View Mode Toggle */}
            <div className="flex items-center space-x-2 bg-[var(--steam-darker)] rounded-lg p-1">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setViewMode("list")}
                className={viewMode === "list" ? "bg-[var(--steam-blue)] text-white" : "text-[var(--steam-light)]"}
                data-testid="button-list-view"
              >
                <List className="w-4 h-4" />
              </Button>
              <Button
                size="sm" 
                variant="ghost"
                onClick={() => setViewMode("grid")}
                className={viewMode === "grid" ? "bg-[var(--steam-blue)] text-white" : "text-[var(--steam-light)]"}
                data-testid="button-grid-view"
              >
                <Grid className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Filters */}
          <div className="gaming-card p-6 mb-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[var(--steam-light)] w-4 h-4" />
                <Input
                  placeholder="Spiele durchsuchen..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 gaming-input"
                  data-testid="input-search-games"
                />
              </div>

              <Select value={filterRating} onValueChange={setFilterRating}>
                <SelectTrigger className="gaming-select" data-testid="select-filter-rating">
                  <SelectValue placeholder="Bewertung filtern" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Alle Bewertungen</SelectItem>
                  <SelectItem value="rated">Bewertet</SelectItem>
                  <SelectItem value="unrated">Unbewertet</SelectItem>
                  <SelectItem value="8">8+ Sterne</SelectItem>
                  <SelectItem value="6">6+ Sterne</SelectItem>
                  <SelectItem value="4">4+ Sterne</SelectItem>
                </SelectContent>
              </Select>

              <Select value={filterGenre} onValueChange={setFilterGenre}>
                <SelectTrigger className="gaming-select" data-testid="select-filter-genre">
                  <SelectValue placeholder="Genre filtern" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Alle Genres</SelectItem>
                  {uniqueGenres.map(genre => (
                    <SelectItem key={genre} value={genre}>{genre}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={filterPlatform} onValueChange={setFilterPlatform}>
                <SelectTrigger className="gaming-select" data-testid="select-filter-platform">
                  <SelectValue placeholder="Plattform filtern" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Alle Plattformen</SelectItem>
                  {uniquePlatforms.map(platform => (
                    <SelectItem key={platform} value={platform}>{platform}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <Button
                  variant={filterFavorites ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFilterFavorites(!filterFavorites)}
                  className="gaming-button-sm"
                  data-testid="button-filter-favorites"
                >
                  <Heart className="w-4 h-4 mr-2" />
                  Nur Favoriten
                </Button>
              </div>

              <div className="flex items-center space-x-2">
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-40 gaming-select" data-testid="select-sort-by">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="title">Name</SelectItem>
                    <SelectItem value="playtime">Spielzeit</SelectItem>
                    <SelectItem value="rating">Bewertung</SelectItem>
                    <SelectItem value="lastPlayed">Zuletzt gespielt</SelectItem>
                  </SelectContent>
                </Select>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
                  className="gaming-button-sm"
                  data-testid="button-sort-order"
                >
                  {sortOrder === "asc" ? <SortAsc className="w-4 h-4" /> : <SortDesc className="w-4 h-4" />}
                </Button>
              </div>
            </div>
          </div>

          {/* Games Grid/List */}
          <div className="space-y-4">
            {viewMode === "list" ? (
              <div className="space-y-4">
                {filteredAndSortedGames.map(game => (
                  <GameCard key={game.id} game={game} />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {filteredAndSortedGames.map(game => (
                  <GameTile key={game.id} game={game} />
                ))}
              </div>
            )}

            {filteredAndSortedGames.length === 0 && (
              <div className="gaming-card p-12 text-center">
                <Gamepad2 className="w-16 h-16 text-[var(--steam-light)] opacity-50 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">Keine Spiele gefunden</h3>
                <p className="text-[var(--steam-light)]">
                  Versuche es mit anderen Suchbegriffen oder Filtern.
                </p>
              </div>
            )}
          </div>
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

      {/* Rating Dialog */}
      <GameRatingDialog
        gameId={ratingGameId}
        gameTitle={games.find(g => g.id === ratingGameId)?.title || ""}
        currentRating={editingRating ? {
          rating: editingRating.rating,
          review: editingRating.review || "",
          isFavorite: editingRating.isFavorite
        } : undefined}
      >
        <div />
      </GameRatingDialog>
    </div>
  );
}