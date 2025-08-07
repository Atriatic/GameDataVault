import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Play, 
  Pause, 
  SkipForward, 
  SkipBack, 
  Volume2, 
  BookOpen,
  Clock,
  Calendar,
  Heart,
  Star,
  TrendingUp,
  Gamepad2,
  Image,
  Award,
  Sparkles
} from "lucide-react";
import type { Game, GameRating, GamingSession } from "@shared/schema";

interface GameStory {
  id: string;
  title: string;
  description: string;
  game: Game;
  rating?: GameRating;
  sessions?: GamingSession[];
  storyType: 'discovery' | 'milestone' | 'journey' | 'achievement' | 'memory';
  timestamp: string;
  mood: string;
  visualStyle: 'dramatic' | 'celebratory' | 'nostalgic' | 'exciting' | 'peaceful';
  duration: number; // in seconds
}

export default function AnimatedGameTransitionStoryteller() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStoryIndex, setCurrentStoryIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  const { data: games } = useQuery<Game[]>({
    queryKey: ["/api/games"],
  });

  const { data: ratings } = useQuery<GameRating[]>({
    queryKey: ["/api/ratings"],
  });

  const { data: sessions } = useQuery<GamingSession[]>({
    queryKey: ["/api/sessions"],
  });

  // Generate compelling game stories from user data
  const generateGameStories = (): GameStory[] => {
    if (!games || games.length === 0) return [];

    const stories: GameStory[] = [];

    // Recent high-rated discoveries
    const recentHighRated = games
      .filter(game => {
        const rating = ratings?.find(r => r.gameId === game.id);
        return rating && parseInt(rating.rating) >= 8;
      })
      .slice(0, 3);

    recentHighRated.forEach(game => {
      const rating = ratings?.find(r => r.gameId === game.id);
      stories.push({
        id: `discovery-${game.id}`,
        title: "Eine neue Lieblingsentdeckung",
        description: `Du hast ${game.title} entdeckt und warst sofort begeistert! Mit einer Bewertung von ${rating?.rating}/10 hat es dich von der ersten Minute an gefesselt.`,
        game,
        rating,
        storyType: 'discovery',
        timestamp: game.addedToLibrary || new Date().toISOString(),
        mood: 'excited',
        visualStyle: 'exciting',
        duration: 5
      });
    });

    // Playtime milestones
    const mostPlayedGames = games
      .filter(game => game.totalPlaytime && game.totalPlaytime > 300) // 5+ hours
      .sort((a, b) => (b.totalPlaytime || 0) - (a.totalPlaytime || 0))
      .slice(0, 3);

    mostPlayedGames.forEach(game => {
      const hours = Math.floor((game.totalPlaytime || 0) / 60);
      stories.push({
        id: `milestone-${game.id}`,
        title: "Eine epische Gaming-Reise",
        description: `${hours} Stunden mit ${game.title} - eine wahre Gaming-Odyssee! Jede Minute war es wert, in diese Welt einzutauchen.`,
        game,
        storyType: 'milestone',
        timestamp: game.addedToLibrary || new Date().toISOString(),
        mood: 'accomplished',
        visualStyle: 'dramatic',
        duration: 6
      });
    });

    // Achievement stories
    const achievementGames = games
      .filter(game => game.achievementsEarned && game.achievementsEarned > 0)
      .slice(0, 3);

    achievementGames.forEach(game => {
      stories.push({
        id: `achievement-${game.id}`,
        title: "Erfolge gesammelt",
        description: `In ${game.title} hast du ${game.achievementsEarned} Erfolge freigeschaltet! Jeder einzelne ein Beweis deines Könnens.`,
        game,
        storyType: 'achievement',
        timestamp: game.addedToLibrary || new Date().toISOString(),
        mood: 'proud',
        visualStyle: 'celebratory',
        duration: 4
      });
    });

    // Genre exploration stories
    const genres = [...new Set(games.flatMap(game => game.genre ? [game.genre] : []))];
    genres.slice(0, 2).forEach((genre, index) => {
      const genreGames = games.filter(game => game.genre === genre);
      if (genreGames.length >= 3) {
        const representativeGame = genreGames[0];
        stories.push({
          id: `journey-${genre}`,
          title: `Deine ${genre}-Reise`,
          description: `Du hast ${genreGames.length} ${genre}-Spiele in deiner Sammlung. Von ${representativeGame.title} bis zu neueren Entdeckungen - deine Leidenschaft für das Genre ist deutlich erkennbar.`,
          game: representativeGame,
          storyType: 'journey',
          timestamp: new Date().toISOString(),
          mood: 'reflective',
          visualStyle: 'nostalgic',
          duration: 7
        });
      }
    });

    // Recent gaming sessions
    if (sessions && sessions.length > 0) {
      const recentSessions = sessions
        .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime())
        .slice(0, 2);

      recentSessions.forEach(session => {
        const game = games.find(g => g.id === session.gameId);
        if (game) {
          stories.push({
            id: `memory-${session.id}`,
            title: "Eine besondere Gaming-Session",
            description: `Gestern hattest du eine großartige ${Math.floor(session.duration / 60)}-Stunden-Session mit ${game.title}. ${session.achievementsEarned ? `Dabei hast du sogar ${session.achievementsEarned} neue Erfolge freigeschaltet!` : 'Zeit verging wie im Flug!'}`,
            game,
            sessions: [session],
            storyType: 'memory',
            timestamp: session.startTime,
            mood: 'nostalgic',
            visualStyle: 'peaceful',
            duration: 5
          });
        }
      });
    }

    return stories.slice(0, 8); // Limit to 8 stories for better performance
  };

  const stories = generateGameStories();
  const currentStory = stories[currentStoryIndex];

  // Auto-play logic
  useEffect(() => {
    if (!isPlaying || !autoPlay || !currentStory) return;

    const interval = setInterval(() => {
      setProgress(prev => {
        const newProgress = prev + (100 / (currentStory.duration * 10)); // Update every 100ms
        
        if (newProgress >= 100) {
          // Move to next story
          setCurrentStoryIndex(prev => (prev + 1) % stories.length);
          return 0;
        }
        return newProgress;
      });
    }, 100);

    return () => clearInterval(interval);
  }, [isPlaying, autoPlay, currentStory, stories.length]);

  const playPause = () => {
    setIsPlaying(!isPlaying);
  };

  const nextStory = () => {
    setCurrentStoryIndex((prev) => (prev + 1) % stories.length);
    setProgress(0);
  };

  const previousStory = () => {
    setCurrentStoryIndex((prev) => (prev - 1 + stories.length) % stories.length);
    setProgress(0);
  };

  const getVisualStyleClasses = (style: string) => {
    switch (style) {
      case 'dramatic':
        return 'bg-gradient-to-br from-red-900/30 to-purple-900/30 border-red-500/30';
      case 'celebratory':
        return 'bg-gradient-to-br from-yellow-900/30 to-orange-900/30 border-yellow-500/30';
      case 'nostalgic':
        return 'bg-gradient-to-br from-blue-900/30 to-indigo-900/30 border-blue-500/30';
      case 'exciting':
        return 'bg-gradient-to-br from-green-900/30 to-teal-900/30 border-green-500/30';
      case 'peaceful':
        return 'bg-gradient-to-br from-purple-900/30 to-pink-900/30 border-purple-500/30';
      default:
        return 'bg-gradient-to-br from-gray-900/30 to-gray-800/30 border-gray-500/30';
    }
  };

  const getStoryTypeIcon = (type: string) => {
    switch (type) {
      case 'discovery': return <Sparkles className="w-5 h-5" />;
      case 'milestone': return <Award className="w-5 h-5" />;
      case 'journey': return <BookOpen className="w-5 h-5" />;
      case 'achievement': return <Star className="w-5 h-5" />;
      case 'memory': return <Heart className="w-5 h-5" />;
      default: return <Gamepad2 className="w-5 h-5" />;
    }
  };

  if (!stories.length) {
    return (
      <Card className="gaming-card border-[var(--steam-medium)]">
        <CardContent className="p-8 text-center">
          <BookOpen className="w-12 h-12 mx-auto mb-4 text-[var(--steam-light)] opacity-50" />
          <h3 className="text-white text-lg font-medium mb-2">Deine Gaming-Geschichten</h3>
          <p className="text-[var(--steam-light)]">
            Spiele mehr Games und sammle Bewertungen, um deine persönlichen Gaming-Geschichten zu entdecken!
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="gaming-card border-[var(--steam-medium)] overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <motion.div
              animate={{ rotate: isPlaying ? 360 : 0 }}
              transition={{ duration: 2, repeat: isPlaying ? Infinity : 0, ease: "linear" }}
            >
              <BookOpen className="w-6 h-6 text-[var(--steam-blue)]" />
            </motion.div>
            <div>
              <CardTitle className="text-white">Gaming Storyteller</CardTitle>
              <p className="text-[var(--steam-light)] text-sm">
                Deine persönlichen Gaming-Geschichten
              </p>
            </div>
          </div>
          <Badge variant="secondary" className="bg-[var(--steam-blue)]/20 text-[var(--steam-blue)]">
            {currentStoryIndex + 1}/{stories.length}
          </Badge>
        </div>
      </CardHeader>

      <CardContent>
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStory.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.5 }}
            className={`relative p-6 rounded-lg border-2 ${getVisualStyleClasses(currentStory.visualStyle)}`}
            data-testid={`story-${currentStory.id}`}
          >
            {/* Story Header */}
            <div className="flex items-start space-x-4 mb-4">
              <div className="w-16 h-16 rounded-lg bg-[var(--deep-dark)] border border-[var(--steam-medium)] flex items-center justify-center overflow-hidden">
                {currentStory.game.coverImage ? (
                  <img 
                    src={currentStory.game.coverImage} 
                    alt={currentStory.game.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Image className="w-8 h-8 text-[var(--steam-light)]" />
                )}
              </div>
              
              <div className="flex-1">
                <div className="flex items-center space-x-2 mb-1">
                  {getStoryTypeIcon(currentStory.storyType)}
                  <h3 className="text-white font-semibold">
                    {currentStory.title}
                  </h3>
                </div>
                <p className="text-[var(--steam-light)] text-sm mb-2">
                  {currentStory.description}
                </p>
                <div className="flex items-center space-x-4 text-xs text-[var(--steam-light)]">
                  <div className="flex items-center space-x-1">
                    <Gamepad2 className="w-3 h-3" />
                    <span>{currentStory.game.title}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Calendar className="w-3 h-3" />
                    <span>{new Date(currentStory.timestamp).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Game Details */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              {currentStory.game.totalPlaytime && (
                <div className="text-center">
                  <div className="text-lg font-bold text-white">
                    {Math.floor(currentStory.game.totalPlaytime / 60)}h
                  </div>
                  <div className="text-xs text-[var(--steam-light)]">Spielzeit</div>
                </div>
              )}
              
              {currentStory.rating && (
                <div className="text-center">
                  <div className="text-lg font-bold text-white flex items-center justify-center">
                    {currentStory.rating.rating}
                    <Star className="w-4 h-4 ml-1 text-yellow-400" />
                  </div>
                  <div className="text-xs text-[var(--steam-light)]">Bewertung</div>
                </div>
              )}
              
              {currentStory.game.achievementsEarned && (
                <div className="text-center">
                  <div className="text-lg font-bold text-white">
                    {currentStory.game.achievementsEarned}
                  </div>
                  <div className="text-xs text-[var(--steam-light)]">Erfolge</div>
                </div>
              )}
              
              {currentStory.game.genre && (
                <div className="text-center">
                  <div className="text-sm font-medium text-white">
                    {currentStory.game.genre}
                  </div>
                  <div className="text-xs text-[var(--steam-light)]">Genre</div>
                </div>
              )}
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-gray-700 rounded-full h-1 mb-4">
              <motion.div
                className="h-1 bg-gradient-to-r from-[var(--steam-blue)] to-blue-400 rounded-full"
                style={{ width: `${progress}%` }}
                transition={{ duration: 0.1 }}
              />
            </div>

            {/* Story Animation Effects */}
            {isPlaying && (
              <motion.div
                className="absolute inset-0 pointer-events-none"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.1, 0] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent" />
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Controls */}
        <div className="flex items-center justify-between mt-6">
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={previousStory}
              className="border-[var(--steam-medium)] text-[var(--steam-light)] hover:text-white"
              data-testid="button-previous-story"
            >
              <SkipBack className="w-4 h-4" />
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={playPause}
              className="border-[var(--steam-medium)] text-[var(--steam-light)] hover:text-white"
              data-testid="button-play-pause"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={nextStory}
              className="border-[var(--steam-medium)] text-[var(--steam-light)] hover:text-white"
              data-testid="button-next-story"
            >
              <SkipForward className="w-4 h-4" />
            </Button>
          </div>

          <div className="flex items-center space-x-2">
            <Button
              variant={autoPlay ? "default" : "outline"}
              size="sm"
              onClick={() => setAutoPlay(!autoPlay)}
              className={autoPlay 
                ? "bg-[var(--steam-blue)] hover:bg-[var(--steam-blue)]/80 text-white" 
                : "border-[var(--steam-medium)] text-[var(--steam-light)] hover:text-white"
              }
              data-testid="button-autoplay"
            >
              <Volume2 className="w-4 h-4 mr-1" />
              Auto
            </Button>
            
            <div className="text-xs text-[var(--steam-light)]">
              {currentStory.duration}s
            </div>
          </div>
        </div>

        {/* Story Navigation Dots */}
        <div className="flex justify-center space-x-2 mt-4">
          {stories.map((_, index) => (
            <motion.button
              key={index}
              className={`w-2 h-2 rounded-full transition-all ${
                index === currentStoryIndex 
                  ? 'bg-[var(--steam-blue)]' 
                  : 'bg-gray-600 hover:bg-gray-500'
              }`}
              onClick={() => {
                setCurrentStoryIndex(index);
                setProgress(0);
              }}
              whileHover={{ scale: 1.2 }}
              whileTap={{ scale: 0.9 }}
              data-testid={`story-dot-${index}`}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}