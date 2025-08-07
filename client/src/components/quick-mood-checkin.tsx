import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  Heart, 
  Smile, 
  Frown, 
  Meh, 
  Angry, 
  Zap, 
  Coffee, 
  Moon, 
  Sun,
  Star,
  TrendingUp,
  Calendar,
  Timer,
  Brain,
  Target,
  Gamepad2
} from "lucide-react";

interface MoodEntry {
  id: string;
  mood: string;
  emoji: string;
  energy: number; // 1-5
  motivation: number; // 1-5
  gamingDesire: number; // 1-5
  notes?: string;
  timestamp: string;
  gameContext?: string; // What they were playing/planning to play
}

const MOOD_OPTIONS = [
  { id: 'excited', emoji: '🎉', label: 'Aufgeregt', color: 'text-yellow-400' },
  { id: 'happy', emoji: '😊', label: 'Glücklich', color: 'text-green-400' },
  { id: 'focused', emoji: '🎯', label: 'Fokussiert', color: 'text-blue-400' },
  { id: 'relaxed', emoji: '😌', label: 'Entspannt', color: 'text-purple-400' },
  { id: 'neutral', emoji: '😐', label: 'Neutral', color: 'text-gray-400' },
  { id: 'tired', emoji: '😴', label: 'Müde', color: 'text-indigo-400' },
  { id: 'frustrated', emoji: '😤', label: 'Frustriert', color: 'text-orange-400' },
  { id: 'sad', emoji: '😢', label: 'Traurig', color: 'text-blue-300' },
];

const GAMING_CONTEXTS = [
  { id: 'competitive', label: 'Competitive Gaming', icon: '🏆' },
  { id: 'casual', label: 'Casual Gaming', icon: '🎮' },
  { id: 'story', label: 'Story-driven', icon: '📖' },
  { id: 'multiplayer', label: 'Multiplayer', icon: '👥' },
  { id: 'solo', label: 'Solo Gaming', icon: '🧘' },
  { id: 'discovery', label: 'Game Discovery', icon: '🔍' },
];

export default function QuickMoodCheckin() {
  const [selectedMood, setSelectedMood] = useState<string>('');
  const [selectedEmoji, setSelectedEmoji] = useState<string>('');
  const [energy, setEnergy] = useState<number>(3);
  const [motivation, setMotivation] = useState<number>(3);
  const [gamingDesire, setGamingDesire] = useState<number>(3);
  const [gameContext, setGameContext] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [showSuccess, setShowSuccess] = useState<boolean>(false);
  const [streak, setStreak] = useState<number>(0);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch recent mood entries
  const { data: recentMoods } = useQuery({
    queryKey: ["/api/mood-entries"],
  });

  // Calculate streak from recent moods
  useEffect(() => {
    if (recentMoods && recentMoods.length > 0) {
      // Calculate consecutive days with mood entries
      const today = new Date();
      let currentStreak = 0;
      
      for (let i = 0; i < 30; i++) {
        const checkDate = new Date(today);
        checkDate.setDate(today.getDate() - i);
        const dateStr = checkDate.toDateString();
        
        const hasEntry = recentMoods.some((mood: MoodEntry) => 
          new Date(mood.timestamp).toDateString() === dateStr
        );
        
        if (hasEntry) {
          currentStreak++;
        } else {
          break;
        }
      }
      
      setStreak(currentStreak);
    }
  }, [recentMoods]);

  // Submit mood entry
  const submitMoodMutation = useMutation({
    mutationFn: async (moodData: Omit<MoodEntry, 'id' | 'timestamp'>) => {
      const response = await apiRequest("/api/mood-entries", {
        method: "POST",
        body: JSON.stringify({
          ...moodData,
          timestamp: new Date().toISOString()
        }),
      });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/mood-entries"] });
      setShowSuccess(true);
      resetForm();
      
      toast({
        title: "Mood Check-in gespeichert!",
        description: "Deine Gaming-Stimmung wurde erfasst.",
      });
      
      setTimeout(() => setShowSuccess(false), 3000);
    },
  });

  const resetForm = () => {
    setSelectedMood('');
    setSelectedEmoji('');
    setEnergy(3);
    setMotivation(3);
    setGamingDesire(3);
    setGameContext('');
    setNotes('');
  };

  const handleMoodSelect = (moodId: string) => {
    const mood = MOOD_OPTIONS.find(m => m.id === moodId);
    if (mood) {
      setSelectedMood(moodId);
      setSelectedEmoji(mood.emoji);
    }
  };

  const handleSubmit = () => {
    if (!selectedMood) {
      toast({
        title: "Mood auswählen",
        description: "Bitte wähle deine aktuelle Stimmung aus.",
        variant: "destructive"
      });
      return;
    }

    submitMoodMutation.mutate({
      mood: selectedMood,
      emoji: selectedEmoji,
      energy,
      motivation,
      gamingDesire,
      gameContext,
      notes: notes.trim() || undefined
    });
  };

  const getRatingColor = (value: number) => {
    if (value >= 4) return 'text-green-400';
    if (value >= 3) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getRatingIcon = (type: string, value: number) => {
    switch (type) {
      case 'energy':
        return value >= 4 ? <Zap className="w-4 h-4" /> : value >= 3 ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />;
      case 'motivation':
        return value >= 4 ? <Star className="w-4 h-4" /> : value >= 3 ? <Target className="w-4 h-4" /> : <Coffee className="w-4 h-4" />;
      case 'gaming':
        return value >= 4 ? <Gamepad2 className="w-4 h-4" /> : value >= 3 ? <Heart className="w-4 h-4" /> : <Meh className="w-4 h-4" />;
      default:
        return null;
    }
  };

  const getTodaysMoodSummary = () => {
    if (!recentMoods || recentMoods.length === 0) return null;
    
    const today = new Date().toDateString();
    const todaysMoods = recentMoods.filter((mood: MoodEntry) => 
      new Date(mood.timestamp).toDateString() === today
    );
    
    if (todaysMoods.length === 0) return null;
    
    const latestMood = todaysMoods[todaysMoods.length - 1];
    const avgEnergy = todaysMoods.reduce((sum: number, mood: MoodEntry) => sum + mood.energy, 0) / todaysMoods.length;
    const avgMotivation = todaysMoods.reduce((sum: number, mood: MoodEntry) => sum + mood.motivation, 0) / todaysMoods.length;
    
    return { latestMood, avgEnergy, avgMotivation, count: todaysMoods.length };
  };

  const todaysSummary = getTodaysMoodSummary();

  return (
    <Card className="gaming-card border-[var(--steam-medium)]">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <Brain className="w-6 h-6 text-[var(--steam-blue)]" />
            </motion.div>
            <div>
              <CardTitle className="text-white">Quick Mood Check-in</CardTitle>
              <p className="text-[var(--steam-light)] text-sm">
                Wie fühlst du dich heute beim Gaming?
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            {streak > 0 && (
              <Badge variant="secondary" className="bg-orange-500/20 text-orange-300">
                {streak} Tage Streak 🔥
              </Badge>
            )}
            {todaysSummary && (
              <Badge variant="secondary" className="bg-[var(--steam-blue)]/20 text-[var(--steam-blue)]">
                {todaysSummary.count} Check-ins heute
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <AnimatePresence>
          {showSuccess && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-6 p-4 bg-green-500/20 border border-green-500/30 rounded-lg"
            >
              <div className="flex items-center space-x-2 text-green-300">
                <motion.div
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ duration: 0.5 }}
                >
                  ✨
                </motion.div>
                <span className="font-medium">Mood Check-in erfolgreich gespeichert!</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Today's Summary */}
        {todaysSummary && (
          <div className="mb-6 p-4 bg-[var(--steam-medium)]/30 rounded-lg">
            <h4 className="text-white font-medium mb-3 flex items-center">
              <Calendar className="w-4 h-4 mr-2" />
              Heutige Stimmung
            </h4>
            <div className="flex items-center space-x-4">
              <div className="text-2xl">{todaysSummary.latestMood.emoji}</div>
              <div className="flex-1 grid grid-cols-2 gap-4 text-sm">
                <div className="flex items-center space-x-2">
                  <Zap className="w-4 h-4 text-yellow-400" />
                  <span className="text-[var(--steam-light)]">Energie:</span>
                  <span className={getRatingColor(todaysSummary.avgEnergy)}>
                    {todaysSummary.avgEnergy.toFixed(1)}/5
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <Star className="w-4 h-4 text-blue-400" />
                  <span className="text-[var(--steam-light)]">Motivation:</span>
                  <span className={getRatingColor(todaysSummary.avgMotivation)}>
                    {todaysSummary.avgMotivation.toFixed(1)}/5
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-6">
          {/* Mood Selection */}
          <div>
            <h4 className="text-white font-medium mb-3">Wie fühlst du dich gerade?</h4>
            <div className="grid grid-cols-4 gap-2">
              {MOOD_OPTIONS.map((mood) => (
                <motion.button
                  key={mood.id}
                  onClick={() => handleMoodSelect(mood.id)}
                  className={`p-3 rounded-lg border-2 transition-all text-center ${
                    selectedMood === mood.id
                      ? 'border-[var(--steam-blue)] bg-[var(--steam-blue)]/20'
                      : 'border-[var(--steam-medium)] hover:border-[var(--steam-light)]'
                  }`}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  data-testid={`mood-${mood.id}`}
                >
                  <div className="text-2xl mb-1">{mood.emoji}</div>
                  <div className={`text-xs ${mood.color}`}>{mood.label}</div>
                </motion.button>
              ))}
            </div>
          </div>

          {/* Rating Sliders */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-white text-sm font-medium mb-2">
                <div className="flex items-center space-x-2">
                  {getRatingIcon('energy', energy)}
                  <span>Energie-Level</span>
                </div>
              </label>
              <div className="flex items-center space-x-2">
                {[1, 2, 3, 4, 5].map((value) => (
                  <motion.button
                    key={value}
                    onClick={() => setEnergy(value)}
                    className={`w-8 h-8 rounded-full border-2 transition-all ${
                      energy >= value
                        ? 'bg-[var(--steam-blue)] border-[var(--steam-blue)]'
                        : 'border-[var(--steam-medium)] hover:border-[var(--steam-light)]'
                    }`}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    data-testid={`energy-${value}`}
                  >
                    <span className="text-xs text-white">{value}</span>
                  </motion.button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-white text-sm font-medium mb-2">
                <div className="flex items-center space-x-2">
                  {getRatingIcon('motivation', motivation)}
                  <span>Motivation</span>
                </div>
              </label>
              <div className="flex items-center space-x-2">
                {[1, 2, 3, 4, 5].map((value) => (
                  <motion.button
                    key={value}
                    onClick={() => setMotivation(value)}
                    className={`w-8 h-8 rounded-full border-2 transition-all ${
                      motivation >= value
                        ? 'bg-purple-500 border-purple-500'
                        : 'border-[var(--steam-medium)] hover:border-[var(--steam-light)]'
                    }`}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    data-testid={`motivation-${value}`}
                  >
                    <span className="text-xs text-white">{value}</span>
                  </motion.button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-white text-sm font-medium mb-2">
                <div className="flex items-center space-x-2">
                  {getRatingIcon('gaming', gamingDesire)}
                  <span>Gaming-Lust</span>
                </div>
              </label>
              <div className="flex items-center space-x-2">
                {[1, 2, 3, 4, 5].map((value) => (
                  <motion.button
                    key={value}
                    onClick={() => setGamingDesire(value)}
                    className={`w-8 h-8 rounded-full border-2 transition-all ${
                      gamingDesire >= value
                        ? 'bg-green-500 border-green-500'
                        : 'border-[var(--steam-medium)] hover:border-[var(--steam-light)]'
                    }`}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    data-testid={`gaming-desire-${value}`}
                  >
                    <span className="text-xs text-white">{value}</span>
                  </motion.button>
                ))}
              </div>
            </div>
          </div>

          {/* Gaming Context */}
          <div>
            <h4 className="text-white font-medium mb-3">Was für Gaming schwebt dir vor?</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {GAMING_CONTEXTS.map((context) => (
                <motion.button
                  key={context.id}
                  onClick={() => setGameContext(context.id === gameContext ? '' : context.id)}
                  className={`p-2 rounded-lg border transition-all text-left ${
                    gameContext === context.id
                      ? 'border-[var(--steam-blue)] bg-[var(--steam-blue)]/20'
                      : 'border-[var(--steam-medium)] hover:border-[var(--steam-light)]'
                  }`}
                  whileHover={{ scale: 1.02 }}
                  data-testid={`context-${context.id}`}
                >
                  <div className="flex items-center space-x-2">
                    <span className="text-lg">{context.icon}</span>
                    <span className="text-sm text-white">{context.label}</span>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-white text-sm font-medium mb-2">
              Notizen (optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Wie fühlst du dich heute? Worauf hast du Lust?"
              className="w-full p-3 bg-[var(--steam-medium)] border border-[var(--steam-medium)] rounded-lg text-white placeholder-[var(--steam-light)] focus:border-[var(--steam-blue)] focus:ring-1 focus:ring-[var(--steam-blue)] resize-none"
              rows={3}
              maxLength={200}
              data-testid="input-notes"
            />
            <div className="text-xs text-[var(--steam-light)] mt-1">
              {notes.length}/200 Zeichen
            </div>
          </div>

          {/* Submit Button */}
          <Button
            onClick={handleSubmit}
            disabled={!selectedMood || submitMoodMutation.isPending}
            className="w-full bg-[var(--steam-blue)] hover:bg-[var(--steam-blue)]/80 text-white"
            data-testid="button-submit-mood"
          >
            {submitMoodMutation.isPending ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                className="w-4 h-4 mr-2"
              >
                <Timer className="w-4 h-4" />
              </motion.div>
            ) : (
              <Heart className="w-4 h-4 mr-2" />
            )}
            {submitMoodMutation.isPending ? 'Speichere...' : 'Mood Check-in speichern'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}