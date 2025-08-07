import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import GameRatingDialog from "@/components/game-rating-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Heart, Search, Star, Edit } from "lucide-react";
import { Game, GameRating } from "@shared/schema";

export default function Ratings() {
  const [searchTerm, setSearchTerm] = useState("");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [favoriteFilter, setFavoriteFilter] = useState("all");
  const [sortBy, setSortBy] = useState("rating");

  const { data: games, isLoading: gamesLoading } = useQuery<Game[]>({
    queryKey: ["/api/games"],
  });

  const { data: ratings, isLoading: ratingsLoading } = useQuery<GameRating[]>({
    queryKey: ["/api/ratings"],
  });

  const { data: topRatedGames } = useQuery<(Game & { rating?: GameRating })[]>({
    queryKey: ["/api/games/top-rated"],
  });

  const isLoading = gamesLoading || ratingsLoading;

  // Helper function to get game rating
  const getGameRating = (gameId: string) => {
    return ratings?.find(r => r.gameId === gameId);
  };

  // Filter and sort games
  const filteredGames = games?.filter(game => {
    const matchesSearch = game.title.toLowerCase().includes(searchTerm.toLowerCase());
    const gameRating = getGameRating(game.id);
    
    let matchesRating = true;
    if (ratingFilter === "rated") {
      matchesRating = !!gameRating && !gameRating.excludeFromRatings;
    } else if (ratingFilter === "unrated") {
      matchesRating = !gameRating || (gameRating && gameRating.excludeFromRatings);
    } else if (ratingFilter !== "all") {
      const minRating = parseInt(ratingFilter);
      matchesRating = gameRating && !gameRating.excludeFromRatings && gameRating.rating >= minRating;
    }

    let matchesFavorite = true;
    if (favoriteFilter === "favorites") {
      matchesFavorite = gameRating?.isFavorite === true;
    }

    return matchesSearch && matchesRating && matchesFavorite;
  }) || [];

  const sortedGames = [...filteredGames].sort((a, b) => {
    const aRating = getGameRating(a.id);
    const bRating = getGameRating(b.id);

    if (sortBy === "rating") {
      // Sort by rating (highest first), but put unrated games last
      const aValue = aRating && !aRating.excludeFromRatings ? aRating.rating : -1;
      const bValue = bRating && !bRating.excludeFromRatings ? bRating.rating : -1;
      
      // If both have ratings, sort by rating
      if (aValue >= 0 && bValue >= 0) {
        return bValue - aValue;
      }
      // If only one has rating, put rated game first
      if (aValue >= 0) return -1;
      if (bValue >= 0) return 1;
      // If neither has rating, sort alphabetically
      return a.title.localeCompare(b.title);
    } else if (sortBy === "playtime") {
      return (b.totalPlaytime || 0) - (a.totalPlaytime || 0);
    } else if (sortBy === "name") {
      return a.title.localeCompare(b.title);
    }
    return 0;
  });

  const renderRating = (rating: number) => {
    return (
      <div className="flex items-center space-x-1">
        <Star className="w-4 h-4 text-yellow-400 fill-current" />
        <span className="text-white font-medium">{rating}/10</span>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[var(--deep-dark)] flex">
      <Sidebar />
      <main className="flex-1 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2" data-testid="text-page-title">
              Spiele-Bewertungen
            </h1>
            <p className="text-[var(--steam-light)] opacity-75" data-testid="text-page-description">
              Bewerte deine Spiele von 0-10 und setze Favoriten
            </p>
          </div>

          {isLoading ? (
            <div className="gaming-card p-8 text-center">
              <div className="animate-spin w-8 h-8 border-4 border-[var(--steam-blue)] border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-[var(--steam-light)]">Lade Bewertungen...</p>
            </div>
          ) : (
            <div className="space-y-8">
              {/* Filter Controls */}
              <section className="gaming-card p-6">
                <h2 className="text-xl font-semibold text-white mb-4">Filter & Suche</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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
                  
                  <Select value={ratingFilter} onValueChange={setRatingFilter}>
                    <SelectTrigger className="bg-[var(--deep-dark)] border-[var(--steam-medium)] text-white" data-testid="select-rating-filter">
                      <SelectValue placeholder="Bewertung filtern" />
                    </SelectTrigger>
                    <SelectContent className="bg-[var(--deep-dark)] border-[var(--steam-medium)]">
                      <SelectItem value="all" className="text-white hover:bg-[var(--steam-medium)] focus:bg-[var(--steam-medium)]">Alle Bewertungen</SelectItem>
                      <SelectItem value="rated" className="text-white hover:bg-[var(--steam-medium)] focus:bg-[var(--steam-medium)]">Nur bewertete</SelectItem>
                      <SelectItem value="unrated" className="text-white hover:bg-[var(--steam-medium)] focus:bg-[var(--steam-medium)]">Unbewertete</SelectItem>
                      <SelectItem value="8" className="text-white hover:bg-[var(--steam-medium)] focus:bg-[var(--steam-medium)]">8+ Sterne</SelectItem>
                      <SelectItem value="6" className="text-white hover:bg-[var(--steam-medium)] focus:bg-[var(--steam-medium)]">6+ Sterne</SelectItem>
                      <SelectItem value="4" className="text-white hover:bg-[var(--steam-medium)] focus:bg-[var(--steam-medium)]">4+ Sterne</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  <Select value={favoriteFilter} onValueChange={setFavoriteFilter}>
                    <SelectTrigger className="bg-[var(--deep-dark)] border-[var(--steam-medium)] text-white" data-testid="select-favorite-filter">
                      <SelectValue placeholder="Favoriten" />
                    </SelectTrigger>
                    <SelectContent className="bg-[var(--deep-dark)] border-[var(--steam-medium)]">
                      <SelectItem value="all" className="text-white hover:bg-[var(--steam-medium)] focus:bg-[var(--steam-medium)]">Alle Spiele</SelectItem>
                      <SelectItem value="favorites" className="text-white hover:bg-[var(--steam-medium)] focus:bg-[var(--steam-medium)]">Nur Favoriten</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger className="bg-[var(--deep-dark)] border-[var(--steam-medium)] text-white" data-testid="select-sort">
                      <SelectValue placeholder="Sortieren nach" />
                    </SelectTrigger>
                    <SelectContent className="bg-[var(--deep-dark)] border-[var(--steam-medium)]">
                      <SelectItem value="rating" className="text-white hover:bg-[var(--steam-medium)] focus:bg-[var(--steam-medium)]">Bewertung</SelectItem>
                      <SelectItem value="playtime" className="text-white hover:bg-[var(--steam-medium)] focus:bg-[var(--steam-medium)]">Spielzeit</SelectItem>
                      <SelectItem value="name" className="text-white hover:bg-[var(--steam-medium)] focus:bg-[var(--steam-medium)]">Name</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </section>

              {/* Games List */}
              <section>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold text-white">
                    Spiele ({sortedGames.length})
                  </h2>
                  {/* Empty for now - could add manual game adding feature later */}
                </div>
                
                <div className="grid gap-4">
                  {sortedGames.map((game) => {
                    const gameRating = getGameRating(game.id);
                    return (
                      <div 
                        key={game.id} 
                        className={`gaming-card p-6 transition-all duration-300 hover:scale-[1.01] hover:shadow-lg hover:shadow-black/10 hover:bg-black/20 ${
                          gameRating?.excludeFromRatings ? 'opacity-50 saturate-50' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-4">
                            <div className="w-16 h-16 bg-gray-600 rounded-lg flex items-center justify-center">
                              {game.coverImage ? (
                                <img 
                                  src={game.coverImage} 
                                  alt={game.title}
                                  className="w-full h-full object-cover rounded-lg"
                                />
                              ) : (
                                <span className="text-2xl">🎮</span>
                              )}
                            </div>
                            <div>
                              <div className="flex items-center space-x-2">
                                <h3 className="text-white font-semibold">{game.title}</h3>
                                {gameRating?.isFavorite && (
                                  <Heart className="w-4 h-4 text-red-500 fill-current" />
                                )}
                              </div>
                              <div className="flex items-center space-x-4 mt-1">
                                {gameRating && !gameRating.excludeFromRatings ? (
                                  renderRating(gameRating.rating)
                                ) : gameRating && gameRating.excludeFromRatings ? (
                                  <span className="text-gray-400 text-xs">Von Bewertung ausgeschlossen</span>
                                ) : (
                                  <span className="text-[var(--steam-light)] text-sm">Noch nicht bewertet</span>
                                )}
                                <span className="text-[var(--steam-light)] text-sm">
                                  {Math.floor((game.totalPlaytime || 0) / 60)} Stunden gespielt
                                </span>
                              </div>
                              {gameRating?.review && (
                                <p className="text-[var(--steam-light)] text-sm mt-2 opacity-75">{gameRating.review}</p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <GameRatingDialog gameId={game.id} gameTitle={game.title}>
                              <Button
                                size="sm"
                                variant="outline"
                                className="border-[var(--steam-blue)] text-[var(--steam-blue)] hover:bg-[var(--steam-blue)] hover:text-white"
                                data-testid={`button-rate-${game.id}`}
                              >
                                <Edit className="w-4 h-4 mr-1" />
                                {gameRating ? 'Bewertung ändern' : 'Bewerten'}
                              </Button>
                            </GameRatingDialog>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                
                {sortedGames.length === 0 && (
                  <div className="gaming-card p-8 text-center">
                    <p className="text-[var(--steam-light)]">
                      Keine Spiele gefunden. Probiere andere Filter.
                    </p>
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}