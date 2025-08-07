import { useState, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Share2, 
  Download, 
  Play, 
  Pause, 
  SkipForward, 
  SkipBack,
  Camera,
  Film,
  Twitter,
  Instagram,
  Facebook,
  Copy,
  Sparkles,
  Trophy,
  Star,
  Clock,
  TrendingUp,
  Heart,
  Gamepad2,
  Calendar,
  Zap,
  Award,
  Target,
  Users
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Game, GameRating, Platform } from "@shared/schema";

interface HighlightReel {
  id: string;
  title: string;
  description: string;
  duration: number; // in seconds
  scenes: HighlightScene[];
  theme: 'achievement' | 'journey' | 'milestone' | 'discovery' | 'collection';
  mood: 'epic' | 'celebratory' | 'nostalgic' | 'inspiring' | 'dramatic';
  createdAt: string;
  shareUrl?: string;
}

interface HighlightScene {
  id: string;
  type: 'game-showcase' | 'stat-reveal' | 'achievement-moment' | 'milestone-celebration' | 'quote-card';
  duration: number;
  content: {
    game?: Game;
    rating?: GameRating;
    statistic?: { label: string; value: string; icon: React.ReactNode };
    achievement?: { title: string; description: string; icon: React.ReactNode };
    quote?: { text: string; author: string };
    milestone?: { title: string; progress: number; total: number };
  };
  transition: 'fade' | 'slide' | 'zoom' | 'flip' | 'bounce' | 'glow';
  visualStyle: {
    background: string;
    textColor: string;
    accentColor: string;
    gradient: string;
  };
}

export default function SocialSharingHighlightReel() {
  const [currentReel, setCurrentReel] = useState<HighlightReel | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSceneIndex, setCurrentSceneIndex] = useState(0);
  const [sceneProgress, setSceneProgress] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [exportFormat, setExportFormat] = useState<'video' | 'gif' | 'images'>('video');
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();

  const { data: games } = useQuery<Game[]>({
    queryKey: ["/api/games"],
  });

  const { data: ratings } = useQuery<GameRating[]>({
    queryKey: ["/api/ratings"],
  });

  const { data: platforms } = useQuery<Platform[]>({
    queryKey: ["/api/platforms"],
  });

  const { data: stats } = useQuery({
    queryKey: ["/api/stats"],
  });

  // Generate highlight reel from user data
  const generateHighlightReel = (): HighlightReel => {
    if (!games || !stats) {
      return createSampleReel();
    }

    const scenes: HighlightScene[] = [];
    const totalGames = parseInt(stats?.totalGames || "0");
    const totalPlaytime = parseInt(stats?.totalPlaytime || "0");
    const totalAchievements = parseInt(stats?.totalAchievements || "0");
    const connectedPlatforms = platforms?.filter(p => p.isConnected).length || 0;

    // Scene 1: Welcome/Intro
    scenes.push({
      id: 'intro',
      type: 'quote-card',
      duration: 3,
      content: {
        quote: {
          text: "Deine Gaming-Reise in Zahlen",
          author: "GameStats Highlight Reel"
        }
      },
      transition: 'fade',
      visualStyle: {
        background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
        textColor: '#ffffff',
        accentColor: '#00d4ff',
        gradient: 'from-blue-600 to-purple-600'
      }
    });

    // Scene 2: Total Games Stat
    scenes.push({
      id: 'total-games',
      type: 'stat-reveal',
      duration: 4,
      content: {
        statistic: {
          label: 'Spiele in deiner Sammlung',
          value: totalGames.toString(),
          icon: <Gamepad2 className="w-8 h-8" />
        }
      },
      transition: 'zoom',
      visualStyle: {
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        textColor: '#ffffff',
        accentColor: '#f093fb',
        gradient: 'from-purple-500 to-pink-500'
      }
    });

    // Scene 3: Top rated game showcase
    const topRatedGame = games
      .filter(game => {
        const rating = ratings?.find(r => r.gameId === game.id);
        return rating && parseInt(rating.rating) >= 9;
      })
      .sort((a, b) => {
        const ratingA = ratings?.find(r => r.gameId === a.id);
        const ratingB = ratings?.find(r => r.gameId === b.id);
        return parseInt(ratingB?.rating || "0") - parseInt(ratingA?.rating || "0");
      })[0];

    if (topRatedGame) {
      const rating = ratings?.find(r => r.gameId === topRatedGame.id);
      scenes.push({
        id: 'top-game',
        type: 'game-showcase',
        duration: 5,
        content: {
          game: topRatedGame,
          rating: rating
        },
        transition: 'slide',
        visualStyle: {
          background: 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 50%, #fecfef 100%)',
          textColor: '#2d3748',
          accentColor: '#ed8936',
          gradient: 'from-orange-400 to-pink-400'
        }
      });
    }

    // Scene 4: Playtime achievement
    if (totalPlaytime > 6000) { // 100+ hours
      scenes.push({
        id: 'playtime-achievement',
        type: 'achievement-moment',
        duration: 4,
        content: {
          achievement: {
            title: 'Gaming Marathon',
            description: `${Math.floor(totalPlaytime / 60)} Stunden gespielt!`,
            icon: <Clock className="w-8 h-8" />
          }
        },
        transition: 'bounce',
        visualStyle: {
          background: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
          textColor: '#2d3748',
          accentColor: '#ed8936',
          gradient: 'from-yellow-400 to-orange-400'
        }
      });
    }

    // Scene 5: Platform connections
    if (connectedPlatforms > 1) {
      scenes.push({
        id: 'platform-explorer',
        type: 'milestone-celebration',
        duration: 4,
        content: {
          milestone: {
            title: 'Platform Explorer',
            progress: connectedPlatforms,
            total: 6
          }
        },
        transition: 'glow',
        visualStyle: {
          background: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
          textColor: '#2d3748',
          accentColor: '#38b2ac',
          gradient: 'from-teal-400 to-blue-400'
        }
      });
    }

    // Scene 6: Most played game
    const mostPlayedGame = games
      .filter(game => game.totalPlaytime && game.totalPlaytime > 300)
      .sort((a, b) => (b.totalPlaytime || 0) - (a.totalPlaytime || 0))[0];

    if (mostPlayedGame) {
      scenes.push({
        id: 'most-played',
        type: 'game-showcase',
        duration: 5,
        content: {
          game: mostPlayedGame
        },
        transition: 'flip',
        visualStyle: {
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          textColor: '#ffffff',
          accentColor: '#9f7aea',
          gradient: 'from-indigo-500 to-purple-600'
        }
      });
    }

    // Scene 7: Outro
    scenes.push({
      id: 'outro',
      type: 'quote-card',
      duration: 3,
      content: {
        quote: {
          text: "Weiter so, Gamer!",
          author: "Deine Gaming-Stats sprechen für sich"
        }
      },
      transition: 'fade',
      visualStyle: {
        background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
        textColor: '#ffffff',
        accentColor: '#00d4ff',
        gradient: 'from-blue-600 to-purple-600'
      }
    });

    return {
      id: `reel-${Date.now()}`,
      title: 'Meine Gaming Highlights',
      description: `Ein Rückblick auf ${totalGames} Spiele und ${Math.floor(totalPlaytime / 60)} Stunden Gaming`,
      duration: scenes.reduce((total, scene) => total + scene.duration, 0),
      scenes,
      theme: 'journey',
      mood: 'inspiring',
      createdAt: new Date().toISOString()
    };
  };

  const createSampleReel = (): HighlightReel => {
    return {
      id: 'sample-reel',
      title: 'Deine Gaming Journey wartet!',
      description: 'Sammle Spiele und Bewertungen, um dein persönliches Highlight Reel zu erstellen',
      duration: 10,
      scenes: [
        {
          id: 'sample',
          type: 'quote-card',
          duration: 10,
          content: {
            quote: {
              text: "Starte deine Gaming-Reise und sammle Highlights!",
              author: "GameStats"
            }
          },
          transition: 'fade',
          visualStyle: {
            background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
            textColor: '#ffffff',
            accentColor: '#00d4ff',
            gradient: 'from-blue-600 to-purple-600'
          }
        }
      ],
      theme: 'discovery',
      mood: 'inspiring',
      createdAt: new Date().toISOString()
    };
  };

  // Auto-generate reel on component mount
  useEffect(() => {
    const reel = generateHighlightReel();
    setCurrentReel(reel);
  }, [games, stats, ratings, platforms]);

  // Scene progression logic
  useEffect(() => {
    if (!isPlaying || !currentReel) return;

    intervalRef.current = setInterval(() => {
      setSceneProgress(prev => {
        const currentScene = currentReel.scenes[currentSceneIndex];
        const progressIncrement = 100 / (currentScene.duration * 10); // Update every 100ms
        
        if (prev + progressIncrement >= 100) {
          // Move to next scene
          if (currentSceneIndex < currentReel.scenes.length - 1) {
            setCurrentSceneIndex(prevIndex => prevIndex + 1);
          } else {
            // Reel finished
            setIsPlaying(false);
            setCurrentSceneIndex(0);
          }
          return 0;
        }
        return prev + progressIncrement;
      });
    }, 100);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isPlaying, currentSceneIndex, currentReel]);

  const playPause = () => {
    setIsPlaying(!isPlaying);
  };

  const nextScene = () => {
    if (currentReel && currentSceneIndex < currentReel.scenes.length - 1) {
      setCurrentSceneIndex(prev => prev + 1);
      setSceneProgress(0);
    }
  };

  const previousScene = () => {
    if (currentSceneIndex > 0) {
      setCurrentSceneIndex(prev => prev - 1);
      setSceneProgress(0);
    }
  };

  const regenerateReel = async () => {
    setIsGenerating(true);
    await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate generation
    const newReel = generateHighlightReel();
    setCurrentReel(newReel);
    setCurrentSceneIndex(0);
    setSceneProgress(0);
    setIsGenerating(false);
    
    toast({
      title: "Neues Highlight Reel erstellt!",
      description: "Dein personalisiertes Gaming Reel ist bereit zum Teilen.",
    });
  };

  const shareToSocial = (platform: string) => {
    const shareText = `Schau dir meine Gaming Highlights an! ${currentReel?.description} #GameStats #Gaming`;
    const shareUrl = `https://gamestats.app/reel/${currentReel?.id}`;
    
    let url = '';
    switch (platform) {
      case 'twitter':
        url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
        break;
      case 'facebook':
        url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
        break;
      case 'instagram':
        // Instagram doesn't support direct sharing, copy link instead
        navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
        toast({
          title: "Link kopiert!",
          description: "Teile dein Highlight Reel auf Instagram.",
        });
        return;
    }
    
    if (url) {
      window.open(url, '_blank', 'width=600,height=400');
    }
  };

  const exportReel = async (format: 'video' | 'gif' | 'images') => {
    toast({
      title: "Export gestartet",
      description: `Dein Highlight Reel wird als ${format.toUpperCase()} exportiert...`,
    });
    
    // Simulate export process
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    toast({
      title: "Export abgeschlossen!",
      description: `Dein ${format.toUpperCase()} ist bereit zum Download.`,
    });
  };

  if (!currentReel) {
    return (
      <Card className="gaming-card border-[var(--steam-medium)]">
        <CardContent className="p-8 text-center">
          <Film className="w-12 h-12 mx-auto mb-4 text-[var(--steam-light)] opacity-50" />
          <h3 className="text-white text-lg font-medium mb-2">Highlight Reel wird generiert...</h3>
          <Progress value={50} className="w-full max-w-xs mx-auto" />
        </CardContent>
      </Card>
    );
  }

  const currentScene = currentReel.scenes[currentSceneIndex];

  const renderSceneContent = (scene: HighlightScene) => {
    switch (scene.type) {
      case 'game-showcase':
        return (
          <div className="text-center space-y-4">
            <div className="w-32 h-32 mx-auto rounded-lg overflow-hidden border-4 border-white/20">
              {scene.content.game?.coverImage ? (
                <img 
                  src={scene.content.game.coverImage} 
                  alt={scene.content.game.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-[var(--deep-dark)] flex items-center justify-center">
                  <Gamepad2 className="w-12 h-12 text-white/50" />
                </div>
              )}
            </div>
            <div>
              <h2 className="text-3xl font-bold text-white mb-2">
                {scene.content.game?.title}
              </h2>
              {scene.content.rating && (
                <div className="flex items-center justify-center space-x-2">
                  <Star className="w-6 h-6 text-yellow-400 fill-current" />
                  <span className="text-2xl font-bold text-white">
                    {scene.content.rating.rating}/10
                  </span>
                </div>
              )}
              {scene.content.game?.totalPlaytime && (
                <p className="text-white/80 mt-2">
                  {Math.floor(scene.content.game.totalPlaytime / 60)} Stunden gespielt
                </p>
              )}
            </div>
          </div>
        );

      case 'stat-reveal':
        return (
          <div className="text-center space-y-6">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.5, type: "spring", stiffness: 200 }}
              className="text-8xl font-bold text-white"
            >
              {scene.content.statistic?.value}
            </motion.div>
            <div className="flex items-center justify-center space-x-3">
              <div className="text-white/80">
                {scene.content.statistic?.icon}
              </div>
              <h2 className="text-2xl font-semibold text-white">
                {scene.content.statistic?.label}
              </h2>
            </div>
          </div>
        );

      case 'achievement-moment':
        return (
          <div className="text-center space-y-6">
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
              className="w-24 h-24 mx-auto bg-yellow-400 rounded-full flex items-center justify-center"
            >
              {scene.content.achievement?.icon}
            </motion.div>
            <div>
              <h2 className="text-3xl font-bold text-white mb-2">
                {scene.content.achievement?.title}
              </h2>
              <p className="text-xl text-white/80">
                {scene.content.achievement?.description}
              </p>
            </div>
          </div>
        );

      case 'milestone-celebration':
        return (
          <div className="text-center space-y-6">
            <div>
              <h2 className="text-3xl font-bold text-white mb-4">
                {scene.content.milestone?.title}
              </h2>
              <div className="flex items-center justify-center space-x-4">
                <span className="text-2xl font-bold text-white">
                  {scene.content.milestone?.progress}
                </span>
                <div className="text-white/60">von</div>
                <span className="text-2xl font-bold text-white">
                  {scene.content.milestone?.total}
                </span>
              </div>
              <Progress 
                value={(scene.content.milestone?.progress || 0) / (scene.content.milestone?.total || 1) * 100} 
                className="w-full max-w-md mx-auto mt-4" 
              />
            </div>
          </div>
        );

      case 'quote-card':
        return (
          <div className="text-center space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
              <h2 className="text-4xl font-bold text-white mb-4">
                "{scene.content.quote?.text}"
              </h2>
              <p className="text-xl text-white/70">
                - {scene.content.quote?.author}
              </p>
            </motion.div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Card className="gaming-card border-[var(--steam-medium)] overflow-hidden">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <motion.div
              animate={{ rotate: isPlaying ? 360 : 0 }}
              transition={{ duration: 2, repeat: isPlaying ? Infinity : 0, ease: "linear" }}
            >
              <Film className="w-6 h-6 text-[var(--steam-blue)]" />
            </motion.div>
            <div>
              <CardTitle className="text-white">Social Sharing Highlight Reel</CardTitle>
              <p className="text-[var(--steam-light)] text-sm">
                {currentReel.title}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Badge variant="secondary" className="bg-[var(--steam-blue)]/20 text-[var(--steam-blue)]">
              {currentSceneIndex + 1}/{currentReel.scenes.length}
            </Badge>
            <Badge variant="secondary" className="bg-purple-500/20 text-purple-300">
              {currentReel.duration}s
            </Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {/* Cinematic Scene Display */}
        <div className="relative mb-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentScene.id}
              initial={{ 
                opacity: 0,
                scale: currentScene.transition === 'zoom' ? 0.8 : 1,
                x: currentScene.transition === 'slide' ? 100 : 0,
                rotateY: currentScene.transition === 'flip' ? 90 : 0
              }}
              animate={{ 
                opacity: 1, 
                scale: 1, 
                x: 0, 
                rotateY: 0,
                filter: currentScene.transition === 'glow' ? 'drop-shadow(0 0 20px rgba(255,255,255,0.3))' : 'none'
              }}
              exit={{ 
                opacity: 0,
                scale: currentScene.transition === 'zoom' ? 1.2 : 1,
                x: currentScene.transition === 'slide' ? -100 : 0,
                rotateY: currentScene.transition === 'flip' ? -90 : 0
              }}
              transition={{ 
                duration: 0.8,
                type: currentScene.transition === 'bounce' ? "spring" : "tween",
                stiffness: currentScene.transition === 'bounce' ? 200 : undefined
              }}
              className="relative aspect-video rounded-lg overflow-hidden border-4 border-[var(--steam-medium)]"
              style={{ background: currentScene.visualStyle.background }}
              data-testid={`scene-${currentScene.id}`}
            >
              <div className="absolute inset-0 flex items-center justify-center p-8">
                {renderSceneContent(currentScene)}
              </div>
              
              {/* Scene progress overlay */}
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/30">
                <motion.div
                  className="h-full bg-white/80"
                  style={{ width: `${sceneProgress}%` }}
                  transition={{ duration: 0.1 }}
                />
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={previousScene}
              disabled={currentSceneIndex === 0}
              className="border-[var(--steam-medium)] text-[var(--steam-light)] hover:text-white"
              data-testid="button-previous-scene"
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
              onClick={nextScene}
              disabled={currentSceneIndex === currentReel.scenes.length - 1}
              className="border-[var(--steam-medium)] text-[var(--steam-light)] hover:text-white"
              data-testid="button-next-scene"
            >
              <SkipForward className="w-4 h-4" />
            </Button>
          </div>

          <Button
            onClick={regenerateReel}
            disabled={isGenerating}
            className="bg-[var(--steam-blue)] hover:bg-[var(--steam-blue)]/80 text-white"
            data-testid="button-regenerate"
          >
            {isGenerating ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              >
                <Sparkles className="w-4 h-4 mr-2" />
              </motion.div>
            ) : (
              <Camera className="w-4 h-4 mr-2" />
            )}
            {isGenerating ? 'Generiere...' : 'Neues Reel'}
          </Button>
        </div>

        {/* Social Sharing & Export */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Social Sharing */}
          <div className="space-y-3">
            <h4 className="text-white font-medium flex items-center">
              <Share2 className="w-4 h-4 mr-2" />
              Teilen
            </h4>
            <div className="flex space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => shareToSocial('twitter')}
                className="border-blue-500/30 text-blue-300 hover:bg-blue-500/20"
                data-testid="button-share-twitter"
              >
                <Twitter className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => shareToSocial('facebook')}
                className="border-blue-600/30 text-blue-400 hover:bg-blue-600/20"
                data-testid="button-share-facebook"
              >
                <Facebook className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => shareToSocial('instagram')}
                className="border-pink-500/30 text-pink-300 hover:bg-pink-500/20"
                data-testid="button-share-instagram"
              >
                <Instagram className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  navigator.clipboard.writeText(`https://gamestats.app/reel/${currentReel.id}`);
                  toast({ title: "Link kopiert!", description: "Der Link wurde in die Zwischenablage kopiert." });
                }}
                className="border-gray-500/30 text-gray-300 hover:bg-gray-500/20"
                data-testid="button-copy-link"
              >
                <Copy className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Export Options */}
          <div className="space-y-3">
            <h4 className="text-white font-medium flex items-center">
              <Download className="w-4 h-4 mr-2" />
              Export
            </h4>
            <div className="flex space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => exportReel('video')}
                className="border-green-500/30 text-green-300 hover:bg-green-500/20"
                data-testid="button-export-video"
              >
                MP4
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => exportReel('gif')}
                className="border-orange-500/30 text-orange-300 hover:bg-orange-500/20"
                data-testid="button-export-gif"
              >
                GIF
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => exportReel('images')}
                className="border-purple-500/30 text-purple-300 hover:bg-purple-500/20"
                data-testid="button-export-images"
              >
                PNG
              </Button>
            </div>
          </div>
        </div>

        {/* Scene thumbnails */}
        <div className="mt-6">
          <h4 className="text-white font-medium mb-3">Szenen</h4>
          <div className="flex space-x-2 overflow-x-auto pb-2">
            {currentReel.scenes.map((scene, index) => (
              <button
                key={scene.id}
                onClick={() => {
                  setCurrentSceneIndex(index);
                  setSceneProgress(0);
                }}
                className={`flex-shrink-0 w-20 h-12 rounded border-2 transition-all ${
                  index === currentSceneIndex 
                    ? 'border-[var(--steam-blue)] ring-2 ring-[var(--steam-blue)]/30' 
                    : 'border-[var(--steam-medium)] hover:border-[var(--steam-light)]'
                }`}
                style={{ background: scene.visualStyle.background }}
                data-testid={`scene-thumbnail-${index}`}
              >
                <div className="w-full h-full flex items-center justify-center text-xs text-white font-medium">
                  {index + 1}
                </div>
              </button>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}