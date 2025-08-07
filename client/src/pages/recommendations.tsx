import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import GameDetailModal from "@/components/GameDetailModal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Sparkles, 
  TrendingUp, 
  Target, 
  Compass, 
  Star, 
  Clock, 
  GamepadIcon,
  RefreshCw
} from "lucide-react";
import { Game } from "@shared/schema";

interface GameRecommendation {
  game: Game;
  score: number;
  reasons: string[];
  category: 'genre_match' | 'similar_playtime' | 'high_rated' | 'unexplored_genre' | 'trending';
}

export default function Recommendations() {
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const { data: recommendations, isLoading, refetch } = useQuery<GameRecommendation[]>({
    queryKey: ["/api/recommendations"],
  });

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'genre_match': return <Target className="w-4 h-4" />;
      case 'similar_playtime': return <Clock className="w-4 h-4" />;
      case 'high_rated': return <Star className="w-4 h-4" />;
      case 'unexplored_genre': return <Compass className="w-4 h-4" />;
      case 'trending': return <TrendingUp className="w-4 h-4" />;
      default: return <GamepadIcon className="w-4 h-4" />;
    }
  };

  const getCategoryTitle = (category: string) => {
    switch (category) {
      case 'genre_match': return 'Passend zu deinen Lieblingsgenres';
      case 'similar_playtime': return 'Ähnliche Spielzeit';
      case 'high_rated': return 'Hoch bewertete Spiele';
      case 'unexplored_genre': return 'Neue Genres entdecken';
      case 'trending': return 'Beliebte Spiele';
      default: return 'Alle Empfehlungen';
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'genre_match': return 'text-blue-400 border-blue-500/30';
      case 'similar_playtime': return 'text-green-400 border-green-500/30';
      case 'high_rated': return 'text-yellow-400 border-yellow-500/30';
      case 'unexplored_genre': return 'text-purple-400 border-purple-500/30';
      case 'trending': return 'text-red-400 border-red-500/30';
      default: return 'text-gray-400 border-gray-500/30';
    }
  };

  const getScoreLabel = (score: number) => {
    if (score >= 0.8) return { label: "Perfekt", color: "text-green-400" };
    if (score >= 0.6) return { label: "Sehr gut", color: "text-blue-400" };
    if (score >= 0.4) return { label: "Gut", color: "text-yellow-400" };
    return { label: "Interessant", color: "text-gray-400" };
  };

  const filteredRecommendations = selectedCategory === "all" 
    ? recommendations 
    : recommendations?.filter(rec => rec.category === selectedCategory);

  const categoryStats = recommendations?.reduce((acc, rec) => {
    acc[rec.category] = (acc[rec.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const formatPlaytime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    return hours > 0 ? `${hours}h` : `${minutes}m`;
  };

  return (
    <div className="min-h-screen bg-[var(--deep-dark)] flex">
      <Sidebar />
      <main className="flex-1 p-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center space-x-3">
              <Sparkles className="w-8 h-8 text-[var(--steam-blue)]" />
              <div>
                <h1 className="text-3xl font-bold text-white">Spielempfehlungen</h1>
                <p className="text-[var(--steam-light)] opacity-75">
                  Personalisierte Empfehlungen basierend auf deiner Spielhistorie
                </p>
              </div>
            </div>
            <Button
              onClick={() => refetch()}
              variant="outline"
              className="bg-[var(--deep-dark)] border-[var(--steam-blue)] text-[var(--steam-blue)] hover:bg-[var(--steam-blue)] hover:text-white"
              data-testid="button-refresh-recommendations"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Aktualisieren
            </Button>
          </div>

          {isLoading ? (
            <div className="gaming-card p-12 text-center">
              <div className="animate-spin w-12 h-12 border-4 border-[var(--steam-blue)] border-t-transparent rounded-full mx-auto mb-6"></div>
              <h3 className="text-xl font-semibold text-white mb-2">Empfehlungen werden generiert...</h3>
              <p className="text-[var(--steam-light)]">Analysiere deine Spielgewohnheiten</p>
            </div>
          ) : !recommendations || recommendations.length === 0 ? (
            <div className="gaming-card p-12 text-center">
              <GamepadIcon className="w-16 h-16 text-[var(--steam-light)] opacity-50 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">Keine Empfehlungen verfügbar</h3>
              <p className="text-[var(--steam-light)]">
                Spiele ein paar Spiele und bewerte sie, um personalisierte Empfehlungen zu erhalten.
              </p>
            </div>
          ) : (
            <>
              {/* Category Filter */}
              <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="mb-8">
                <TabsList className="bg-[var(--card-bg)] border-[var(--steam-medium)]">
                  <TabsTrigger value="all" className="text-white data-[state=active]:bg-[var(--steam-blue)]">
                    Alle ({recommendations.length})
                  </TabsTrigger>
                  <TabsTrigger value="genre_match" className="text-white data-[state=active]:bg-[var(--steam-blue)]">
                    Genre-Match ({categoryStats?.genre_match || 0})
                  </TabsTrigger>
                  <TabsTrigger value="similar_playtime" className="text-white data-[state=active]:bg-[var(--steam-blue)]">
                    Ähnliche Spielzeit ({categoryStats?.similar_playtime || 0})
                  </TabsTrigger>
                  <TabsTrigger value="high_rated" className="text-white data-[state=active]:bg-[var(--steam-blue)]">
                    Hoch bewertet ({categoryStats?.high_rated || 0})
                  </TabsTrigger>
                  <TabsTrigger value="unexplored_genre" className="text-white data-[state=active]:bg-[var(--steam-blue)]">
                    Neue Genres ({categoryStats?.unexplored_genre || 0})
                  </TabsTrigger>
                </TabsList>

                <TabsContent value={selectedCategory} className="space-y-6 mt-6">
                  {/* Results Summary */}
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-semibold text-white">
                      {getCategoryTitle(selectedCategory)}
                    </h2>
                    <span className="text-[var(--steam-light)] opacity-75">
                      {filteredRecommendations?.length} Empfehlungen
                    </span>
                  </div>

                  {/* Recommendations Grid */}
                  <div className="grid gap-6">
                    {filteredRecommendations?.map((recommendation, index) => {
                      const { game, score, reasons, category } = recommendation;
                      const scoreInfo = getScoreLabel(score);
                      
                      return (
                        <Card 
                          key={game.id} 
                          className="gaming-card p-6 cursor-pointer transition-all duration-300 hover:scale-[1.01] hover:shadow-lg hover:shadow-black/10 hover:bg-black/20"
                          onClick={() => setSelectedGame(game)}
                          data-testid={`card-recommendation-${game.id}`}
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
                              <div className="flex items-start justify-between mb-3">
                                <div className="flex-1 min-w-0">
                                  <h3 className="text-white font-semibold text-lg mb-1 truncate">
                                    {game.title}
                                  </h3>
                                  
                                  <div className="flex items-center space-x-3 mb-2">
                                    <Badge variant="outline" className={`${getCategoryColor(category)}`}>
                                      {getCategoryIcon(category)}
                                      <span className="ml-1">{getCategoryTitle(category)}</span>
                                    </Badge>
                                    
                                    <Badge variant="outline" className={`${scoreInfo.color} border-current`}>
                                      <Star className="w-3 h-3 mr-1" />
                                      {scoreInfo.label}
                                    </Badge>
                                  </div>

                                  <div className="flex items-center space-x-6 text-sm text-[var(--steam-light)] opacity-75 mb-2">
                                    {game.totalPlaytime && (
                                      <div className="flex items-center space-x-1">
                                        <Clock className="w-4 h-4" />
                                        <span>{formatPlaytime(game.totalPlaytime)}</span>
                                      </div>
                                    )}
                                    {game.genres && (
                                      <span>{game.genres.split(',')[0].trim()}</span>
                                    )}
                                  </div>

                                  {/* Recommendation Reasons */}
                                  <div className="space-y-1">
                                    {reasons.map((reason, idx) => (
                                      <div key={idx} className="flex items-center space-x-2">
                                        <div className="w-1 h-1 bg-[var(--steam-blue)] rounded-full"></div>
                                        <span className="text-sm text-[var(--steam-light)]">{reason}</span>
                                      </div>
                                    ))}
                                  </div>
                                </div>

                                {/* Recommendation Rank */}
                                <div className="flex flex-col items-center space-y-2 flex-shrink-0">
                                  <div className="w-8 h-8 bg-[var(--steam-blue)] rounded-full flex items-center justify-center text-white font-bold text-sm">
                                    #{index + 1}
                                  </div>
                                  <div className="text-xs text-[var(--steam-light)] opacity-50">
                                    {Math.round(score * 100)}% Match
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </Card>
                      );
                    })}
                  </div>

                  {filteredRecommendations?.length === 0 && (
                    <div className="gaming-card p-8 text-center">
                      <p className="text-[var(--steam-light)]">
                        Keine Empfehlungen in dieser Kategorie gefunden.
                      </p>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </>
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