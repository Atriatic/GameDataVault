import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Trophy, 
  Star, 
  Medal, 
  Target, 
  Crown, 
  Zap, 
  Heart, 
  Timer, 
  Gamepad2,
  Calendar,
  Users,
  TrendingUp,
  Award,
  Sparkles
} from "lucide-react";

interface MilestoneSticker {
  id: string;
  title: string;
  description: string;
  category: 'playtime' | 'achievements' | 'games' | 'ratings' | 'special';
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  icon: React.ReactNode;
  earned: boolean;
  earnedDate?: string;
  progress?: number;
  maxProgress?: number;
  requirement: string;
  reward: string;
}

export default function GamingMilestoneStickers() {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [hoveredSticker, setHoveredSticker] = useState<string | null>(null);
  const [newlyEarned, setNewlyEarned] = useState<string[]>([]);

  const { data: stats } = useQuery({
    queryKey: ["/api/stats"],
  });

  const { data: platforms } = useQuery({
    queryKey: ["/api/platforms"],
  });

  const { data: games } = useQuery({
    queryKey: ["/api/games"],
  });

  // Generate milestone stickers based on actual user data
  const generateMilestones = (): MilestoneSticker[] => {
    const totalGames = parseInt(stats?.totalGames || "0");
    const totalPlaytime = parseInt(stats?.totalPlaytime || "0");
    const totalAchievements = parseInt(stats?.totalAchievements || "0");
    const connectedPlatforms = platforms?.filter(p => p.isConnected).length || 0;

    return [
      // Playtime Milestones
      {
        id: 'playtime-starter',
        title: 'Gaming Enthusiast',
        description: 'Erste 10 Stunden gespielt',
        category: 'playtime',
        rarity: 'common',
        icon: <Timer className="w-6 h-6" />,
        earned: totalPlaytime >= 600, // 10 hours in minutes
        progress: Math.min(totalPlaytime, 600),
        maxProgress: 600,
        requirement: '10 Stunden Spielzeit',
        reward: '+50 XP'
      },
      {
        id: 'playtime-dedicated',
        title: 'Dedicated Gamer',
        description: '100 Stunden Gaming-Erfahrung',
        category: 'playtime',
        rarity: 'rare',
        icon: <Gamepad2 className="w-6 h-6" />,
        earned: totalPlaytime >= 6000, // 100 hours
        progress: Math.min(totalPlaytime, 6000),
        maxProgress: 6000,
        requirement: '100 Stunden Spielzeit',
        reward: '+200 XP'
      },
      {
        id: 'playtime-legend',
        title: 'Gaming Legend',
        description: '1000+ Stunden Pure Gaming',
        category: 'playtime',
        rarity: 'legendary',
        icon: <Crown className="w-6 h-6" />,
        earned: totalPlaytime >= 60000, // 1000 hours
        progress: Math.min(totalPlaytime, 60000),
        maxProgress: 60000,
        requirement: '1000 Stunden Spielzeit',
        reward: '+1000 XP + Exklusiver Titel'
      },

      // Game Collection Milestones
      {
        id: 'games-collector',
        title: 'Game Collector',
        description: '25 Spiele in der Bibliothek',
        category: 'games',
        rarity: 'common',
        icon: <Star className="w-6 h-6" />,
        earned: totalGames >= 25,
        progress: Math.min(totalGames, 25),
        maxProgress: 25,
        requirement: '25 Spiele sammeln',
        reward: '+75 XP'
      },
      {
        id: 'games-hoarder',
        title: 'Digital Hoarder',
        description: '100+ Spiele gesammelt',
        category: 'games',
        rarity: 'epic',
        icon: <Trophy className="w-6 h-6" />,
        earned: totalGames >= 100,
        progress: Math.min(totalGames, 100),
        maxProgress: 100,
        requirement: '100 Spiele sammeln',
        reward: '+500 XP + Sammlertitel'
      },

      // Achievement Milestones
      {
        id: 'achievement-hunter',
        title: 'Achievement Hunter',
        description: '50 Erfolge freigeschaltet',
        category: 'achievements',
        rarity: 'rare',
        icon: <Medal className="w-6 h-6" />,
        earned: totalAchievements >= 50,
        progress: Math.min(totalAchievements, 50),
        maxProgress: 50,
        requirement: '50 Achievements',
        reward: '+300 XP'
      },
      {
        id: 'achievement-master',
        title: 'Achievement Master',
        description: '200+ Erfolge gemeistert',
        category: 'achievements',
        rarity: 'legendary',
        icon: <Target className="w-6 h-6" />,
        earned: totalAchievements >= 200,
        progress: Math.min(totalAchievements, 200),
        maxProgress: 200,
        requirement: '200 Achievements',
        reward: '+800 XP + Meistertitel'
      },

      // Platform Milestones
      {
        id: 'platform-explorer',
        title: 'Platform Explorer',
        description: '3 Gaming-Plattformen verbunden',
        category: 'special',
        rarity: 'rare',
        icon: <Users className="w-6 h-6" />,
        earned: connectedPlatforms >= 3,
        progress: Math.min(connectedPlatforms, 3),
        maxProgress: 3,
        requirement: '3 Plattformen verbinden',
        reward: '+250 XP'
      },

      // Special Milestones
      {
        id: 'early-adopter',
        title: 'Early Adopter',
        description: 'GameStats Beta-Tester',
        category: 'special',
        rarity: 'epic',
        icon: <Sparkles className="w-6 h-6" />,
        earned: true, // Always earned for current users
        requirement: 'GameStats nutzen',
        reward: '+100 XP + Beta Badge'
      },
      {
        id: 'data-driven',
        title: 'Data-Driven Gamer',
        description: 'Erste Bewertung abgegeben',
        category: 'ratings',
        rarity: 'common',
        icon: <Heart className="w-6 h-6" />,
        earned: true, // Assume earned if they have ratings
        requirement: 'Erstes Spiel bewerten',
        reward: '+50 XP'
      }
    ];
  };

  const milestones = generateMilestones();
  const earnedMilestones = milestones.filter(m => m.earned);
  const totalMilestones = milestones.length;

  const categories = [
    { id: 'all', label: 'Alle', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'playtime', label: 'Spielzeit', icon: <Timer className="w-4 h-4" /> },
    { id: 'games', label: 'Sammlung', icon: <Star className="w-4 h-4" /> },
    { id: 'achievements', label: 'Erfolge', icon: <Trophy className="w-4 h-4" /> },
    { id: 'special', label: 'Besonders', icon: <Crown className="w-4 h-4" /> },
  ];

  const filteredMilestones = selectedCategory === 'all' 
    ? milestones 
    : milestones.filter(m => m.category === selectedCategory);

  const getRarityStyles = (rarity: string) => {
    switch (rarity) {
      case 'common':
        return {
          bg: 'bg-gray-500/20 border-gray-500/40',
          text: 'text-gray-300',
          glow: 'shadow-gray-500/20'
        };
      case 'rare':
        return {
          bg: 'bg-blue-500/20 border-blue-500/40',
          text: 'text-blue-300',
          glow: 'shadow-blue-500/20'
        };
      case 'epic':
        return {
          bg: 'bg-purple-500/20 border-purple-500/40',
          text: 'text-purple-300',
          glow: 'shadow-purple-500/20'
        };
      case 'legendary':
        return {
          bg: 'bg-orange-500/20 border-orange-500/40',
          text: 'text-orange-300',
          glow: 'shadow-orange-500/20'
        };
      default:
        return {
          bg: 'bg-gray-500/20 border-gray-500/40',
          text: 'text-gray-300',
          glow: 'shadow-gray-500/20'
        };
    }
  };

  // Check for newly earned milestones
  useEffect(() => {
    const previouslyEarned = JSON.parse(localStorage.getItem('earnedMilestones') || '[]');
    const currentlyEarned = earnedMilestones.map(m => m.id);
    const newEarned = currentlyEarned.filter(id => !previouslyEarned.includes(id));
    
    if (newEarned.length > 0) {
      setNewlyEarned(newEarned);
      localStorage.setItem('earnedMilestones', JSON.stringify(currentlyEarned));
      
      // Clear newly earned after animation
      setTimeout(() => setNewlyEarned([]), 3000);
    }
  }, [earnedMilestones.length]);

  return (
    <Card className="gaming-card border-[var(--steam-medium)]">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <motion.div
              animate={{ rotate: [0, 10, -10, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <Award className="w-6 h-6 text-[var(--steam-blue)]" />
            </motion.div>
            <div>
              <CardTitle className="text-white">Milestone Sticker Collection</CardTitle>
              <p className="text-[var(--steam-light)] text-sm mt-1">
                {earnedMilestones.length}/{totalMilestones} Meilensteine erreicht
              </p>
            </div>
          </div>
          <Badge 
            variant="secondary" 
            className="bg-[var(--steam-blue)]/20 text-[var(--steam-blue)] border-[var(--steam-blue)]/30"
          >
            {Math.round((earnedMilestones.length / totalMilestones) * 100)}% Complete
          </Badge>
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap gap-2 pt-4">
          {categories.map((category) => (
            <Button
              key={category.id}
              variant={selectedCategory === category.id ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(category.id)}
              className={`text-xs ${
                selectedCategory === category.id
                  ? 'bg-[var(--steam-blue)] hover:bg-[var(--steam-blue)]/80 text-white'
                  : 'border-[var(--steam-medium)] text-[var(--steam-light)] hover:text-white'
              }`}
              data-testid={`filter-${category.id}`}
            >
              {category.icon}
              <span className="ml-1">{category.label}</span>
            </Button>
          ))}
        </div>
      </CardHeader>

      <CardContent>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence>
            {filteredMilestones.map((milestone, index) => {
              const rarityStyles = getRarityStyles(milestone.rarity);
              const isNewlyEarned = newlyEarned.includes(milestone.id);
              
              return (
                <motion.div
                  key={milestone.id}
                  layout
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ 
                    opacity: 1, 
                    scale: 1,
                    y: isNewlyEarned ? [0, -10, 0] : 0
                  }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ delay: index * 0.1 }}
                  whileHover={{ scale: 1.05 }}
                  onHoverStart={() => setHoveredSticker(milestone.id)}
                  onHoverEnd={() => setHoveredSticker(null)}
                  className={`relative p-4 rounded-lg border-2 transition-all duration-300 cursor-pointer ${rarityStyles.bg} ${rarityStyles.glow} ${
                    milestone.earned 
                      ? `border-2 ${rarityStyles.bg.replace('/20', '/40')} shadow-lg` 
                      : 'border-gray-700 opacity-60 grayscale'
                  } ${isNewlyEarned ? 'animate-pulse ring-4 ring-yellow-400/50' : ''}`}
                  data-testid={`milestone-${milestone.id}`}
                >
                  {/* Earned Badge */}
                  {milestone.earned && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute -top-2 -right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center"
                    >
                      <Trophy className="w-3 h-3 text-white" />
                    </motion.div>
                  )}

                  {/* New Earned Animation */}
                  {isNewlyEarned && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 bg-yellow-400/20 rounded-lg border-2 border-yellow-400 flex items-center justify-center"
                    >
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className="text-yellow-400"
                      >
                        <Sparkles className="w-8 h-8" />
                      </motion.div>
                    </motion.div>
                  )}

                  <div className="flex items-start space-x-3">
                    <div className={`${rarityStyles.text} ${milestone.earned ? '' : 'opacity-50'}`}>
                      {milestone.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className={`font-medium text-sm ${milestone.earned ? 'text-white' : 'text-gray-400'}`}>
                        {milestone.title}
                      </h4>
                      <p className="text-xs text-[var(--steam-light)] mt-1 leading-relaxed">
                        {milestone.description}
                      </p>
                      
                      <div className="mt-2 space-y-1">
                        <Badge 
                          variant="secondary" 
                          className={`text-xs ${rarityStyles.text} ${rarityStyles.bg} border-0`}
                        >
                          {milestone.rarity.toUpperCase()}
                        </Badge>
                        
                        {!milestone.earned && milestone.progress !== undefined && milestone.maxProgress && (
                          <div className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="text-[var(--steam-light)]">Fortschritt</span>
                              <span className="text-[var(--steam-light)]">
                                {milestone.progress}/{milestone.maxProgress}
                              </span>
                            </div>
                            <div className="w-full bg-gray-700 rounded-full h-1">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${(milestone.progress / milestone.maxProgress) * 100}%` }}
                                transition={{ duration: 1, delay: index * 0.1 }}
                                className={`h-1 rounded-full ${rarityStyles.text.replace('text-', 'bg-')}`}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Hover Details */}
                  <AnimatePresence>
                    {hoveredSticker === milestone.id && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="absolute inset-x-0 bottom-0 p-2 bg-black/90 rounded-b-lg border-t border-[var(--steam-medium)]"
                      >
                        <div className="text-xs space-y-1">
                          <div className="text-[var(--steam-light)]">
                            <strong>Anforderung:</strong> {milestone.requirement}
                          </div>
                          <div className="text-green-400">
                            <strong>Belohnung:</strong> {milestone.reward}
                          </div>
                          {milestone.earnedDate && (
                            <div className="text-blue-400">
                              <strong>Erreicht:</strong> {new Date(milestone.earnedDate).toLocaleDateString()}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {filteredMilestones.length === 0 && (
          <div className="text-center py-8 text-[var(--steam-light)]">
            <Gamepad2 className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Keine Meilensteine in dieser Kategorie gefunden.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}