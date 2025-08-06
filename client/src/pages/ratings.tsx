import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import GameRatingDialog from "@/components/game-rating-dialog";
import StarRating from "@/components/ui/star-rating";
import { Button } from "@/components/ui/button";
import { Game, GameRating } from "@shared/schema";

export default function Ratings() {
  const { data: games, isLoading: gamesLoading } = useQuery<Game[]>({
    queryKey: ["/api/games"],
  });

  const { data: topRatedGames, isLoading: ratingsLoading } = useQuery<(Game & { rating?: GameRating })[]>({
    queryKey: ["/api/games/top-rated"],
  });

  const isLoading = gamesLoading || ratingsLoading;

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
              Bewerte deine Spiele und teile deine Erfahrungen
            </p>
          </div>

          {isLoading ? (
            <div className="gaming-card p-8 text-center">
              <div className="animate-spin w-8 h-8 border-4 border-[var(--steam-blue)] border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-[var(--steam-light)]">Lade Bewertungen...</p>
            </div>
          ) : (
            <div className="space-y-8">
              {/* Top bewertete Spiele */}
              {topRatedGames && topRatedGames.length > 0 && (
                <section>
                  <h2 className="text-xl font-semibold text-white mb-4">
                    Deine Top-bewerteten Spiele
                  </h2>
                  <div className="grid gap-4">
                    {topRatedGames.map((game) => (
                      <div key={game.id} className="gaming-card p-6">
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
                              <h3 className="text-white font-semibold">{game.title}</h3>
                              <div className="flex items-center space-x-2 mt-1">
                                <StarRating
                                  rating={game.rating?.rating || 0}
                                  readonly
                                  size="sm"
                                />
                                <span className="text-[var(--steam-light)] text-sm">
                                  {Math.floor((game.totalPlaytime || 0) / 60)} Stunden gespielt
                                </span>
                              </div>
                              {game.rating?.review && (
                                <p className="text-[var(--steam-light)] text-sm mt-2 opacity-75">
                                  "{game.rating.review}"
                                </p>
                              )}
                            </div>
                          </div>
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
                            >
                              Bearbeiten
                            </Button>
                          </GameRatingDialog>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Alle Spiele */}
              {games && games.length > 0 && (
                <section>
                  <h2 className="text-xl font-semibold text-white mb-4">
                    Alle deine Spiele
                  </h2>
                  <div className="grid gap-4">
                    {games.map((game) => (
                      <div key={game.id} className="gaming-card p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="w-12 h-12 bg-gray-600 rounded-lg flex items-center justify-center">
                              {game.coverImage ? (
                                <img 
                                  src={game.coverImage} 
                                  alt={game.title}
                                  className="w-full h-full object-cover rounded-lg"
                                />
                              ) : (
                                <span className="text-xl">🎮</span>
                              )}
                            </div>
                            <div>
                              <h3 className="text-white font-medium">{game.title}</h3>
                              <p className="text-[var(--steam-light)] text-sm opacity-75">
                                {Math.floor((game.totalPlaytime || 0) / 60)} Stunden gespielt
                              </p>
                            </div>
                          </div>
                          <GameRatingDialog
                            gameId={game.id}
                            gameTitle={game.title}
                          >
                            <Button
                              variant="outline"
                              size="sm"
                              className="bg-transparent border-[var(--steam-medium)] text-[var(--steam-light)] hover:bg-[var(--steam-blue)]"
                            >
                              Bewerten
                            </Button>
                          </GameRatingDialog>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {(!games || games.length === 0) && (
                <div className="gaming-card p-8 text-center">
                  <div className="text-4xl mb-4">⭐</div>
                  <h3 className="text-white font-semibold mb-2">Noch keine Spiele zum Bewerten</h3>
                  <p className="text-[var(--steam-light)] opacity-75 mb-4">
                    Verbinde deine Gaming-Plattformen und synchronisiere deine Spiele, um sie bewerten zu können.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}