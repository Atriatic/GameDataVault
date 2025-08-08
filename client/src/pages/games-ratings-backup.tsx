import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import GameDetailModal from "@/components/GameDetailModal";
import GameRatingDialog from "@/components/game-rating-dialog";
import GameAddDialog from "@/components/game-add-dialog";
import StarRating from "@/components/ui/star-rating";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

import { 
  Search, 
  Filter, 
  SortAsc, 
  SortDesc, 
  Clock, 
  Trophy, 
  Star, 
  Grid3X3, 
  List,
  Heart,
  Eye,
  EyeOff,
  Edit3,
  Plus,
  Gamepad2,
  Calendar
} from "lucide-react";
import { Game, GameRating, Platform, InsertGameRating } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

type GameWithExtras = Game & { 
  rating?: GameRating;
  platformName?: string;
  genre?: string;
};

const MOOD_OPTIONS = [
  { value: "happy", label: "😊 Fröhlich", color: "bg-yellow-400" },
  { value: "relaxed", label: "😌 Entspannt", color: "bg-blue-400" },
  { value: "excited", label: "🤩 Aufgeregt", color: "bg-orange-400" },
  { value: "focused", label: "🎯 Fokussiert", color: "bg-purple-400" },
  { value: "stressed", label: "😤 Gestresst", color: "bg-red-400" },
  { value: "frustrated", label: "😠 Frustriert", color: "bg-red-600" },
  { value: "nostalgic", label: "🥺 Nostalgisch", color: "bg-pink-400" },
  { value: "adventurous", label: "🗺️ Abenteuerlustig", color: "bg-green-400" }
];

const CONTEXT_OPTIONS = [
  { value: "solo", label: "🧍 Solo", color: "bg-blue-500" },
  { value: "friends", label: "👥 Mit Freunden", color: "bg-green-500" },
  { value: "family", label: "👨‍👩‍👧‍👦 Familie", color: "bg-pink-500" },
  { value: "competitive", label: "🏆 Wettkampf", color: "bg-red-500" },
  { value: "casual", label: "😎 Entspannt", color: "bg-cyan-500" },
  { value: "story_focused", label: "📚 Story-fokussiert", color: "bg-purple-500" }
];

// Genre-based color schemes
const GENRE_COLORS = {
  "Action": { accent: "border-red-500", gradient: "from-red-900/20", text: "text-red-400", bg: "bg-red-500/10" },
  "Adventure": { accent: "border-green-500", gradient: "from-green-900/20", text: "text-green-400", bg: "bg-green-500/10" },
  "RPG": { accent: "border-purple-500", gradient: "from-purple-900/20", text: "text-purple-400", bg: "bg-purple-500/10" },
  "Strategy": { accent: "border-blue-500", gradient: "from-blue-900/20", text: "text-blue-400", bg: "bg-blue-500/10" },
  "Shooter": { accent: "border-orange-500", gradient: "from-orange-900/20", text: "text-orange-400", bg: "bg-orange-500/10" },
  "Sport": { accent: "border-yellow-500", gradient: "from-yellow-900/20", text: "text-yellow-400", bg: "bg-yellow-500/10" },
  "Racing": { accent: "border-cyan-500", gradient: "from-cyan-900/20", text: "text-cyan-400", bg: "bg-cyan-500/10" },
  "Simulation": { accent: "border-teal-500", gradient: "from-teal-900/20", text: "text-teal-400", bg: "bg-teal-500/10" },
  "Horror": { accent: "border-red-700", gradient: "from-red-950/30", text: "text-red-300", bg: "bg-red-900/20" },
  "Puzzle": { accent: "border-indigo-500", gradient: "from-indigo-900/20", text: "text-indigo-400", bg: "bg-indigo-500/10" },
  "Fighting": { accent: "border-pink-500", gradient: "from-pink-900/20", text: "text-pink-400", bg: "bg-pink-500/10" },
  "Platformer": { accent: "border-lime-500", gradient: "from-lime-900/20", text: "text-lime-400", bg: "bg-lime-500/10" }
};

const getGenreColors = (genre: string) => {
  return GENRE_COLORS[genre as keyof typeof GENRE_COLORS] || GENRE_COLORS["Action"];
};

export default function GamesAndRatings() {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<"title" | "playtime" | "rating" | "lastPlayed">("title");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [filterRating, setFilterRating] = useState<string>("all");
  const [filterGenre, setFilterGenre] = useState<string>("all");
  const [filterPlatform, setFilterPlatform] = useState<string>("all");
  const [filterFavorites, setFilterFavorites] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  
  // Rating dialog state
  const [isRatingDialogOpen, setIsRatingDialogOpen] = useState(false);
  const [editingRating, setEditingRating] = useState<GameRating | null>(null);
  const [ratingGameId, setRatingGameId] = useState<string>("");

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: games, isLoading: gamesLoading } = useQuery<Game[]>({
    queryKey: ["/api/games"],
  });

  const { data: platforms } = useQuery<Platform[]>({
    queryKey: ["/api/platforms"],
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
      let genre = game.genre || "Action";
      if (typeof genre === 'string' && genre.includes(',')) {
        genre = genre.split(',')[0].trim();
      }
      
      return {
        ...game,
        rating,
        platformName: platform?.name || "Unbekannt",
        genre: genre || "Action"
      };
    });
  }, [games, platforms, ratings]);

  // Filter und sortiere Spiele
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

      let matchesGenre = filterGenre === "all" || game.genre === filterGenre;
      let matchesPlatform = filterPlatform === "all" || game.platformName === filterPlatform;
      let matchesFavorites = filterFavorites === "all" || 
        (filterFavorites === "favorites" && game.rating?.isFavorite) ||
        (filterFavorites === "excluded" && game.rating?.excludeFromRatings);

      return matchesSearch && matchesRating && matchesGenre && matchesPlatform && matchesFavorites;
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
          const aRating = a.rating && !a.rating.excludeFromRatings ? a.rating.rating : -1;
          const bRating = b.rating && !b.rating.excludeFromRatings ? b.rating.rating : -1;
          comparison = bRating - aRating; // Höhere Bewertungen zuerst
          break;
        case "lastPlayed":
          const aDate = a.lastPlayed ? new Date(a.lastPlayed).getTime() : 0;
          const bDate = b.lastPlayed ? new Date(b.lastPlayed).getTime() : 0;
          comparison = bDate - aDate; // Neueste zuerst
          break;
      }
      
      return sortOrder === "desc" ? -comparison : comparison;
    });

    return filtered;
  }, [gamesWithExtras, searchTerm, filterRating, filterGenre, filterPlatform, filterFavorites, sortBy, sortOrder]);

  // Unique genres and platforms for filters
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
    mutationFn: async (data: InsertGameRating) => {
      return apiRequest("/api/ratings", "POST", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ratings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/games/top-rated"] });
      toast({ title: "Bewertung gespeichert!" });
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
      queryClient.invalidateQueries({ queryKey: ["/api/games/top-rated"] });
      toast({ title: "Bewertung aktualisiert!" });
      setIsRatingDialogOpen(false);
      setEditingRating(null);
    },
  });

  const handleRate = (game: Game) => {
    const existingRating = getGameRating(game.id);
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
      className="gaming-card transition-all duration-300 cursor-pointer group transform hover:-translate-y-1 hover:scale-[1.02] relative overflow-hidden hover:shadow-lg hover:border-blue-500"
      onClick={() => setSelectedGame(game)}
      data-testid={`game-card-${game.id}`}
    >
      {/* Genre-based gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
      
      <CardContent className="p-4 relative z-10">
        <div className="flex items-start space-x-4">
          {/* Game Cover */}
          <div className="w-16 h-16 rounded bg-[var(--steam-darker)] flex items-center justify-center flex-shrink-0">
            {game.coverImage ? (
              <img 
                src={game.coverImage} 
                alt={game.title}
                className="w-full h-full object-cover rounded"
              />
            ) : (
              <Gamepad2 className="w-8 h-8 text-[var(--steam-light)]" />
            )}
          </div>

          {/* Game Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <h3 className="text-white font-semibold truncate transition-colors duration-300 group-hover:text-blue-400">
                  {game.title}
                </h3>
                <p className="text-[var(--steam-light)] text-sm group-hover:text-white transition-colors duration-300">{game.platformName}</p>
                
                {/* Stats */}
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
                  <Badge variant="secondary" className="text-xs transition-all duration-300 border-0 group-hover:scale-105 bg-blue-500/20 text-blue-300">
                    {game.genre}
                  </Badge>
                </div>
              </div>

              {/* Rating & Actions */}
              <div className="flex flex-col items-end space-y-2">
                {game.rating && !game.rating.excludeFromRatings ? (
                  <div className="flex items-center space-x-1">
                    <StarRating rating={game.rating.rating} maxRating={10} size="sm" />
                    <span className="text-yellow-400 text-sm font-medium">
                      {game.rating.rating}/10
                    </span>
                  </div>
                ) : (
                  <span className="text-[var(--steam-light)] text-sm">Nicht bewertet</span>
                )}

                <div className="flex items-center space-x-1">
                  {game.rating?.isFavorite && (
                    <Heart className="w-4 h-4 text-red-400 fill-current" />
                  )}
                  {game.rating?.excludeFromRatings && (
                    <EyeOff className="w-4 h-4 text-gray-400" />
                  )}
                  {game.rating?.mood && (
                    <span className="text-lg">{getMoodEmoji(game.rating.mood)}</span>
                  )}
                  {game.rating?.playContext && (
                    <span className="text-lg">{getContextEmoji(game.rating.playContext)}</span>
                  )}
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRate(game);
                  }}
                  className="text-xs transition-all duration-300 hover:border-transparent group-hover:scale-105 hover:shadow-md"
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

  const GameTile = ({ game }: { game: GameWithExtras }) => {
    const genreColors = getGenreColors(game.genre || "Action");
    
    return (
    <Card 
      className="gaming-card transition-all duration-300 cursor-pointer group aspect-[3/4] relative overflow-hidden transform hover:-translate-y-2 hover:scale-105 hover:shadow-xl hover:border-blue-500"
      onClick={() => setSelectedGame(game)}
      data-testid={`game-tile-${game.id}`}
    >
      {/* Genre-based gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10" />
      
      <CardContent className="p-0 h-full relative">
        {/* Cover Image */}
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
          
          {/* Rating Overlay */}
          {game.rating && !(game.rating.excludeFromRatings || false) && (
            <div className="absolute top-2 right-2 bg-black/70 rounded px-2 py-1 flex items-center space-x-1 transition-all duration-300 group-hover:scale-110 group-hover:bg-blue-500/70">
              <Star className="w-3 h-3 text-yellow-400 fill-current group-hover:text-white transition-colors duration-300" />
              <span className="text-white text-xs font-medium">{game.rating.rating}</span>
            </div>
          )}

          {/* Favorite & Status Icons */}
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

        {/* Game Info */}
        <div className="p-3 h-1/3 flex flex-col justify-between relative z-20">
          <div>
            <h3 className="text-white font-semibold text-sm truncate transition-colors duration-300 group-hover:text-blue-400">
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
                className="text-xs h-6 px-2 transition-all duration-300 hover:border-transparent group-hover:scale-110 hover:shadow-md"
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
                Verwalte deine Spielebibliothek und bewerte deine Gaming-Erfahrungen
              </p>
            </div>
            
            <div className="flex items-center space-x-4">
              {/* View Mode Toggle */}
              <div className="flex items-center space-x-1 bg-[var(--steam-medium)] rounded-lg p-1">
                <Button
                  variant={viewMode === "list" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode("list")}
                  className={viewMode === "list" ? "bg-[var(--steam-blue)] text-white" : "text-[var(--steam-light)]"}
                  data-testid="view-list"
                >
                  <List className="w-4 h-4" />
                </Button>
                <Button
                  variant={viewMode === "grid" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode("grid")}
                  className={viewMode === "grid" ? "bg-[var(--steam-blue)] text-white" : "text-[var(--steam-light)]"}
                  data-testid="view-grid"
                >
                  <Grid3X3 className="w-4 h-4" />
                </Button>
              </div>

              <GameAddDialog />
            </div>
          </div>

          {/* Filters and Search */}
          <div className="bg-[var(--steam-medium)] rounded-lg p-6 mb-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[var(--steam-light)] w-4 h-4" />
                <Input
                  placeholder="Spiele durchsuchen..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-[var(--steam-darker)] border-[var(--steam-medium)] text-white"
                  data-testid="search-games"
                />
              </div>

              {/* Rating Filter */}
              <Select value={filterRating} onValueChange={setFilterRating}>
                <SelectTrigger className="bg-[var(--steam-darker)] border-[var(--steam-medium)] text-white">
                  <SelectValue placeholder="Bewertung filtern" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Alle Bewertungen</SelectItem>
                  <SelectItem value="rated">Bewertet</SelectItem>
                  <SelectItem value="unrated">Nicht bewertet</SelectItem>
                  <SelectItem value="9">9+ Sterne</SelectItem>
                  <SelectItem value="8">8+ Sterne</SelectItem>
                  <SelectItem value="7">7+ Sterne</SelectItem>
                  <SelectItem value="6">6+ Sterne</SelectItem>
                </SelectContent>
              </Select>

              {/* Genre Filter */}
              <Select value={filterGenre} onValueChange={setFilterGenre}>
                <SelectTrigger className="bg-[var(--steam-darker)] border-[var(--steam-medium)] text-white">
                  <SelectValue placeholder="Genre filtern" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Alle Genres</SelectItem>
                  {uniqueGenres.map(genre => (
                    <SelectItem key={genre} value={genre}>{genre}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Platform Filter */}
              <Select value={filterPlatform} onValueChange={setFilterPlatform}>
                <SelectTrigger className="bg-[var(--steam-darker)] border-[var(--steam-medium)] text-white">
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

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Sort By */}
              <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
                <SelectTrigger className="bg-[var(--steam-darker)] border-[var(--steam-medium)] text-white">
                  <SelectValue placeholder="Sortieren nach" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="title">Name</SelectItem>
                  <SelectItem value="rating">Bewertung</SelectItem>
                  <SelectItem value="playtime">Spielzeit</SelectItem>
                  <SelectItem value="lastPlayed">Zuletzt gespielt</SelectItem>
                </SelectContent>
              </Select>

              {/* Sort Order */}
              <Button
                variant="outline"
                onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
                className="border-[var(--steam-medium)] text-[var(--steam-light)] hover:text-white"
                data-testid="sort-order"
              >
                {sortOrder === "asc" ? <SortAsc className="w-4 h-4 mr-2" /> : <SortDesc className="w-4 h-4 mr-2" />}
                {sortOrder === "asc" ? "Aufsteigend" : "Absteigend"}
              </Button>

              {/* Favorites Filter */}
              <Select value={filterFavorites} onValueChange={setFilterFavorites}>
                <SelectTrigger className="bg-[var(--steam-darker)] border-[var(--steam-medium)] text-white">
                  <SelectValue placeholder="Status filtern" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Alle Spiele</SelectItem>
                  <SelectItem value="favorites">Nur Favoriten</SelectItem>
                  <SelectItem value="excluded">Ausgeschlossen</SelectItem>
                </SelectContent>
              </Select>

              {/* Results Count */}
              <div className="flex items-center justify-center bg-[var(--steam-darker)] rounded border border-[var(--steam-medium)] px-3 text-[var(--steam-light)]">
                {filteredAndSortedGames.length} Spiele
              </div>
            </div>
          </div>

          {/* Games List/Grid */}
          {viewMode === "list" ? (
            <div className="space-y-4">
              {filteredAndSortedGames.map(game => (
                <GameCard key={game.id} game={game} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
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
        isOpen={isRatingDialogOpen}
        onClose={() => {
          setIsRatingDialogOpen(false);
          setEditingRating(null);
        }}
        gameId={ratingGameId}
        existingRating={editingRating}
      />
    </div>
  );
}