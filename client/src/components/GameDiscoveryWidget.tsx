import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Shuffle, 
  Star, 
  Clock, 
  Sparkles, 
  Heart,
  Gamepad2,
  TrendingUp,
  Zap,
  Award,
  Play,
  Pause
} from "lucide-react";
import { Game, GameRating } from "@shared/schema";

interface DiscoveryGame extends Game {
  rating?: number;
  reason: string;
  category: string;
  isRecommended?: boolean;
}

const DISCOVERY_CATEGORIES = [
  { name: 'Trending', icon: TrendingUp, color: 'from-red-500 to-pink-500', reasons: ['Beliebtes Spiel', 'Viel gespielt', 'Hohe Bewertung'] },
  { name: 'Hidden Gems', icon: Sparkles, color: 'from-purple-500 to-indigo-500', reasons: ['Versteckter Schatz', 'Unterbewertetes Spiel', 'Geheimtipp'] },
  { name: 'Quick Play', icon: Zap, color: 'from-yellow-500 to-orange-500', reasons: ['Schnelle Runde', 'Kurze Sessions', 'Perfekt für zwischendurch'] },
  { name: 'Marathon', icon: Award, color: 'from-blue-500 to-cyan-500', reasons: ['Lange Spielzeit', 'Tiefes Gameplay', 'Stundenlang fesselnd'] },
  { name: 'Favorites', icon: Heart, color: 'from-pink-500 to-rose-500', reasons: ['Lieblingsspiel', 'Hoch bewertet', 'Persönlicher Favorit'] }
];

export default function GameDiscoveryWidget() {
  const [currentGame, setCurrentGame] = useState<DiscoveryGame | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isAutoPlay, setIsAutoPlay] = useState(true);
  const [animationPhase, setAnimationPhase] = useState<'enter' | 'stay' | 'exit'>('enter');

  const { data: games } = useQuery<Game[]>({
    queryKey: ["/api/games"],
  });

  const { data: ratings } = useQuery<GameRating[]>({
    queryKey: ["/api/ratings"],
  });

  // Generate discovery games with categories and reasons
  const discoveryGames = React.useMemo(() => {
    if (!games || !ratings) return [];

    const gamesWithRatings = games.map(game => {
      const rating = ratings.find(r => r.gameId === game.id && !r.excludeFromRatings);
      return {
        ...game,
        rating: rating?.rating,
        isFavorite: rating?.isFavorite || false
      };
    });

    const discoveries: DiscoveryGame[] = [];

    // Trending games (high playtime)
    gamesWithRatings
      .filter(g => (g.totalPlaytime || 0) > 300) // More than 5 hours
      .sort((a, b) => (b.totalPlaytime || 0) - (a.totalPlaytime || 0))
      .slice(0, 3)
      .forEach(game => {
        const category = DISCOVERY_CATEGORIES[0];
        discoveries.push({
          ...game,
          reason: category.reasons[Math.floor(Math.random() * category.reasons.length)],
          category: category.name
        });
      });

    // Hidden gems (good ratings but low playtime)
    gamesWithRatings
      .filter(g => g.rating && g.rating >= 7 && (g.totalPlaytime || 0) < 120)
      .slice(0, 3)
      .forEach(game => {
        const category = DISCOVERY_CATEGORIES[1];
        discoveries.push({
          ...game,
          reason: category.reasons[Math.floor(Math.random() * category.reasons.length)],
          category: category.name
        });
      });

    // Quick play games (shorter sessions)
    gamesWithRatings
      .filter(g => (g.totalPlaytime || 0) > 30 && (g.totalPlaytime || 0) < 180)
      .slice(0, 3)
      .forEach(game => {
        const category = DISCOVERY_CATEGORIES[2];
        discoveries.push({
          ...game,
          reason: category.reasons[Math.floor(Math.random() * category.reasons.length)],
          category: category.name
        });
      });

    // Marathon games (long playtime)
    gamesWithRatings
      .filter(g => (g.totalPlaytime || 0) > 600) // More than 10 hours
      .slice(0, 3)
      .forEach(game => {
        const category = DISCOVERY_CATEGORIES[3];
        discoveries.push({
          ...game,
          reason: category.reasons[Math.floor(Math.random() * category.reasons.length)],
          category: category.name
        });
      });

    // Favorites
    gamesWithRatings
      .filter(g => g.isFavorite || (g.rating && g.rating >= 9))
      .slice(0, 3)
      .forEach(game => {
        const category = DISCOVERY_CATEGORIES[4];
        discoveries.push({
          ...game,
          reason: category.reasons[Math.floor(Math.random() * category.reasons.length)],
          category: category.name
        });
      });

    // Add some random games if we don't have enough
    const remainingGames = gamesWithRatings
      .filter(g => !discoveries.find(d => d.id === g.id))
      .slice(0, Math.max(0, 10 - discoveries.length));

    remainingGames.forEach(game => {
      const category = DISCOVERY_CATEGORIES[Math.floor(Math.random() * DISCOVERY_CATEGORIES.length)];
      discoveries.push({
        ...game,
        reason: category.reasons[Math.floor(Math.random() * category.reasons.length)],
        category: category.name
      });
    });

    return discoveries;
  }, [games, ratings]);

  // Auto-rotation effect
  useEffect(() => {
    if (!isAutoPlay || discoveryGames.length === 0) return;

    const rotateGame = () => {
      setAnimationPhase('exit');
      
      setTimeout(() => {
        const randomGame = discoveryGames[Math.floor(Math.random() * discoveryGames.length)];
        setCurrentGame(randomGame);
        setAnimationPhase('enter');
        
        setTimeout(() => {
          setAnimationPhase('stay');
        }, 300);
      }, 200);
    };

    // Initial game
    if (!currentGame && discoveryGames.length > 0) {
      const randomGame = discoveryGames[Math.floor(Math.random() * discoveryGames.length)];
      setCurrentGame(randomGame);
      setAnimationPhase('enter');
      setTimeout(() => setAnimationPhase('stay'), 300);
    }

    const interval = setInterval(rotateGame, 4000); // Change every 4 seconds
    return () => clearInterval(interval);
  }, [isAutoPlay, discoveryGames, currentGame]);

  const handleShuffle = () => {
    if (discoveryGames.length === 0) return;
    
    setIsAnimating(true);
    setAnimationPhase('exit');
    
    setTimeout(() => {
      const randomGame = discoveryGames[Math.floor(Math.random() * discoveryGames.length)];
      setCurrentGame(randomGame);
      setAnimationPhase('enter');
      
      setTimeout(() => {
        setAnimationPhase('stay');
        setIsAnimating(false);
      }, 300);
    }, 200);
  };

  const getCategoryStyle = (categoryName: string) => {
    const category = DISCOVERY_CATEGORIES.find(c => c.name === categoryName);
    return category ? category.color : 'from-gray-500 to-gray-600';
  };

  const getCategoryIcon = (categoryName: string) => {
    const category = DISCOVERY_CATEGORIES.find(c => c.name === categoryName);
    return category ? category.icon : Gamepad2;
  };

  if (!currentGame) {
    return (
      <Card className="w-full max-w-md bg-gradient-to-br from-gray-900/80 to-gray-800/60 border-gray-600/40 backdrop-blur-sm">
        <CardContent className="p-6 text-center">
          <div className="animate-spin w-8 h-8 border-3 border-[var(--steam-blue)] border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-400">Entdecke neue Spiele...</p>
        </CardContent>
      </Card>
    );
  }

  const CategoryIcon = getCategoryIcon(currentGame.category);

  return (
    <Card className="w-full max-w-md bg-gradient-to-br from-gray-900/90 to-gray-800/70 border-gray-600/50 backdrop-blur-lg shadow-2xl overflow-hidden">
      <CardContent className="p-0">
        {/* Header with controls */}
        <div className="p-4 border-b border-gray-600/30 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-yellow-400" />
            <h3 className="text-white font-semibold">Game Discovery</h3>
          </div>
          <div className="flex items-center space-x-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsAutoPlay(!isAutoPlay)}
              className="bg-gray-800/50 border-gray-600/50 hover:bg-gray-700/50"
            >
              {isAutoPlay ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </Button>
            <Button
              size="sm"
              onClick={handleShuffle}
              disabled={isAnimating}
              className="bg-[var(--steam-blue)] hover:bg-[var(--steam-blue)]/80"
            >
              <Shuffle className="w-4 h-4 mr-1" />
              {isAnimating ? "..." : "Neu"}
            </Button>
          </div>
        </div>

        {/* Game showcase */}
        <div className="relative overflow-hidden">
          <div 
            className={`transition-all duration-300 ease-in-out ${
              animationPhase === 'exit' ? 'transform translate-x-full opacity-0' :
              animationPhase === 'enter' ? 'transform -translate-x-full opacity-0 float-up-animation' :
              'transform translate-x-0 opacity-100 slide-in-right-animation'
            }`}
          >
            {/* Category badge with animation */}
            <div className="absolute top-4 left-4 z-10">
              <Badge className={`bg-gradient-to-r ${getCategoryStyle(currentGame.category)} text-white border-0 shadow-lg`}>
                <CategoryIcon className="w-3 h-3 mr-1" />
                {currentGame.category}
              </Badge>
            </div>

            {/* Game image/cover */}
            <div className="h-48 bg-gradient-to-br from-gray-800 to-gray-900 relative overflow-hidden">
              {currentGame.coverImage ? (
                <img 
                  src={currentGame.coverImage} 
                  alt={currentGame.title}
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-110"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Gamepad2 className="w-16 h-16 text-gray-600" />
                </div>
              )}
              
              {/* Overlay gradient */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
              
              {/* Play stats overlay */}
              <div className="absolute bottom-4 left-4 right-4">
                <div className="flex items-center justify-between text-white">
                  <div className="flex items-center space-x-3">
                    {currentGame.totalPlaytime && (
                      <div className="flex items-center space-x-1 bg-black/40 px-2 py-1 rounded">
                        <Clock className="w-3 h-3" />
                        <span className="text-xs">{Math.floor(currentGame.totalPlaytime / 60)}h</span>
                      </div>
                    )}
                    {currentGame.rating && (
                      <div className="flex items-center space-x-1 bg-black/40 px-2 py-1 rounded">
                        <Star className="w-3 h-3 text-yellow-400" />
                        <span className="text-xs">{currentGame.rating}/10</span>
                      </div>
                    )}
                  </div>
                  {currentGame.isFavorite && (
                    <Heart className="w-4 h-4 text-red-500 fill-current" />
                  )}
                </div>
              </div>
            </div>

            {/* Game info */}
            <div className="p-4 space-y-3">
              <div>
                <h4 className="text-white font-bold text-lg leading-tight mb-1">
                  {currentGame.title}
                </h4>
                <p className="text-gray-400 text-sm">
                  {currentGame.reason}
                </p>
              </div>

              {/* Game details */}
              <div className="flex items-center space-x-3">
                {currentGame.genre && (
                  <Badge variant="outline" className="bg-gray-800/50 text-gray-300 border-gray-600/50 text-xs">
                    {currentGame.genre}
                  </Badge>
                )}
                {currentGame.releaseDate && (
                  <span className="text-xs text-gray-500">
                    {new Date(currentGame.releaseDate).getFullYear()}
                  </span>
                )}
              </div>

              {/* Description */}
              {currentGame.description && (
                <p className="text-gray-400 text-xs leading-relaxed line-clamp-2">
                  {currentGame.description}
                </p>
              )}

              {/* Action button */}
              <Button 
                className="w-full bg-gradient-to-r from-[var(--steam-blue)] to-blue-600 hover:from-[var(--steam-blue)]/90 hover:to-blue-600/90 text-white border-0"
                size="sm"
              >
                <Play className="w-4 h-4 mr-2" />
                Jetzt spielen
              </Button>
            </div>
          </div>
        </div>

        {/* Progress indicator for auto-play */}
        {isAutoPlay && (
          <div className="px-4 pb-2">
            <div className="w-full bg-gray-700/50 rounded-full h-1">
              <div 
                className={`bg-gradient-to-r from-[var(--steam-blue)] to-blue-500 h-1 rounded-full transition-all ${
                  animationPhase === 'stay' ? 'discovery-progress-animation' : ''
                }`}
                style={{
                  width: animationPhase === 'stay' ? '100%' : '0%'
                }}
              />
            </div>
          </div>
        )}
      </CardContent>


    </Card>
  );
}