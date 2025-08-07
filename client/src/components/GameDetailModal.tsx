import React, { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Star, Clock, Trophy, Calendar, Heart, Award, Target, Gamepad2, Brain } from "lucide-react";
import { Game, GameRating } from "@shared/schema";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface Achievement {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  unlockedAt?: string;
  externalId: string;
}

interface GameDetailModalProps {
  game: Game;
  isOpen: boolean;
  onClose: () => void;
}

export default function GameDetailModal({ game, isOpen, onClose }: GameDetailModalProps) {
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState("");
  const [isFavorite, setIsFavorite] = useState(false);
  const [excludeFromRatings, setExcludeFromRatings] = useState(false);
  const [mood, setMood] = useState("");
  const [playContext, setPlayContext] = useState("");
  const [emotionalImpact, setEmotionalImpact] = useState(3);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const moodOptions = [
    { value: "happy", label: "😊 Fröhlich", color: "text-yellow-400" },
    { value: "relaxed", label: "😌 Entspannt", color: "text-blue-400" },
    { value: "excited", label: "🤩 Aufgeregt", color: "text-orange-400" },
    { value: "focused", label: "🎯 Fokussiert", color: "text-purple-400" },
    { value: "stressed", label: "😤 Gestresst", color: "text-red-400" },
    { value: "frustrated", label: "😠 Frustriert", color: "text-red-600" },
    { value: "nostalgic", label: "🥺 Nostalgisch", color: "text-pink-400" },
    { value: "adventurous", label: "🗺️ Abenteuerlustig", color: "text-green-400" }
  ];

  const contextOptions = [
    { value: "solo", label: "🧍 Solo" },
    { value: "friends", label: "👥 Mit Freunden" },
    { value: "family", label: "👨‍👩‍👧‍👦 Familie" },
    { value: "competitive", label: "🏆 Wettkampf" },
    { value: "casual", label: "😎 Entspannt" },
    { value: "story_focused", label: "📚 Story-fokussiert" }
  ];

  const { data: existingRating } = useQuery<GameRating>({
    queryKey: ["game-rating", game.id],
    queryFn: () => fetch(`/api/games/${game.id}/rating`).then(res => res.json()),
    enabled: isOpen,
  });

  const { data: achievements } = useQuery<Achievement[]>({
    queryKey: ["game-achievements", game.id],
    queryFn: async () => {
      const response = await fetch(`/api/achievements?gameId=${game.id}`);
      if (!response.ok) {
        return [];
      }
      return response.json();
    },
    enabled: isOpen,
  });

  const saveRatingMutation = useMutation({
    mutationFn: async (ratingData: { rating: number; review: string; isFavorite: boolean; excludeFromRatings: boolean; mood: string; playContext: string; emotionalImpact: number }) => {
      const response = await fetch(`/api/ratings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          gameId: game.id,
          ...ratingData
        })
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Rating save failed:', errorText);
        throw new Error(`Failed to save rating: ${response.status}`);
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Bewertung gespeichert",
        description: "Deine Bewertung wurde erfolgreich gespeichert.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/ratings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/games"] });
      queryClient.invalidateQueries({ queryKey: ["game-rating", game.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/games/top-rated"] });
      onClose();
    },
    onError: () => {
      toast({
        title: "Fehler",
        description: "Die Bewertung konnte nicht gespeichert werden.",
        variant: "destructive",
      });
    }
  });

  // Set initial values when existing rating loads
  React.useEffect(() => {
    if (existingRating) {
      setRating(existingRating.rating);
      setReview(existingRating.review || "");
      setIsFavorite(existingRating.isFavorite || false);
      setExcludeFromRatings(existingRating.excludeFromRatings || false);
      setMood(existingRating.mood || "");
      setPlayContext(existingRating.playContext || "");
      setEmotionalImpact(existingRating.emotionalImpact || 3);
    }
  }, [existingRating]);

  const handleSaveRating = () => {
    // If excluding from ratings, rating can be 0
    if (!excludeFromRatings && rating === 0) {
      toast({
        title: "Bewertung erforderlich",
        description: "Bitte gib eine Bewertung von 1-10 ab oder schließe das Spiel von Bewertungen aus.",
        variant: "destructive",
      });
      return;
    }

    saveRatingMutation.mutate({
      rating: excludeFromRatings ? 0 : rating, // Set rating to 0 if excluded
      review,
      isFavorite,
      excludeFromRatings,
      mood,
      playContext,
      emotionalImpact,
    });
  };

  const formatPlaytime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  const unlockedAchievements = achievements?.filter(a => a.unlockedAt) || [];
  const achievementProgress = game.achievements > 0 ? (unlockedAchievements.length / game.achievements) * 100 : 0;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[95vh] overflow-y-auto bg-[var(--deep-dark)] border-2 border-[var(--steam-blue)]/40 shadow-2xl">
        <DialogHeader className="pb-4 border-b border-[var(--steam-blue)]/20">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-3xl font-bold text-white mb-2">{game.title}</DialogTitle>
              <div className="flex items-center gap-3">
                {game.genre && (
                  <Badge variant="secondary" className="bg-[var(--steam-blue)]/20 text-[var(--steam-blue)]">
                    {game.genre}
                  </Badge>
                )}
                {game.releaseDate && (
                  <span className="text-sm text-[var(--steam-light)] flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {new Date(game.releaseDate).getFullYear()}
                  </span>
                )}
                {game.igdbRating && (
                  <span className="text-sm text-yellow-400 flex items-center gap-1">
                    <Star className="w-4 h-4 fill-current" />
                    {game.igdbRating}/100
                  </span>
                )}
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 py-6">
          {/* Spiel-Informationen */}
          <div className="lg:col-span-2 space-y-6">
            {/* Cover und Basis-Info */}
            <Card className="bg-[var(--steam-darker)] border-[var(--steam-blue)]/30">
              <CardContent className="p-6">
                <div className="flex items-start space-x-6">
                  {game.coverImage && (
                    <div className="shrink-0">
                      <img
                        src={game.coverImage}
                        alt={game.title}
                        className="w-40 h-56 object-cover rounded-lg shadow-xl border-2 border-[var(--steam-blue)]/30"
                      />
                    </div>
                  )}
                  
                  <div className="flex-1 space-y-6">
                    {/* Statistiken */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-[var(--deep-dark)] p-4 rounded-lg">
                        <div className="flex items-center space-x-3">
                          <Clock className="w-6 h-6 text-[var(--steam-blue)]" />
                          <div>
                            <p className="text-sm text-[var(--steam-light)]">Spielzeit</p>
                            <p className="text-xl font-bold text-white">
                              {game.totalPlaytime ? formatPlaytime(game.totalPlaytime) : "0h 0m"}
                            </p>
                          </div>
                        </div>
                      </div>
                      
                      <div className="bg-[var(--deep-dark)] p-4 rounded-lg">
                        <div className="flex items-center space-x-3">
                          <Trophy className="w-6 h-6 text-yellow-400" />
                          <div>
                            <p className="text-sm text-[var(--steam-light)]">Achievements</p>
                            <p className="text-xl font-bold text-white">
                              {unlockedAchievements.length}/{game.achievements || 0}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Achievement Progress */}
                    {game.achievements > 0 && (
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-[var(--steam-light)]">Achievement-Fortschritt</span>
                          <span className="text-white font-semibold">{Math.round(achievementProgress)}%</span>
                        </div>
                        <Progress value={achievementProgress} className="h-3" />
                      </div>
                    )}

                    {/* Letzte Aktivität */}
                    {game.lastPlayed && (
                      <div className="flex items-center space-x-2 text-sm text-[var(--steam-light)]">
                        <Gamepad2 className="w-4 h-4" />
                        <span>Zuletzt gespielt: {new Date(game.lastPlayed).toLocaleDateString('de-DE')}</span>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Beschreibung */}
            {game.description && (
              <Card className="bg-[var(--steam-darker)] border-[var(--steam-blue)]/30">
                <CardHeader>
                  <CardTitle className="text-white">Beschreibung</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-[var(--steam-light)] leading-relaxed">
                    {game.description}
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Achievements */}
            {achievements && achievements.length > 0 && (
              <Card className="bg-[var(--steam-darker)] border-[var(--steam-blue)]/30">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Award className="w-5 h-5" />
                    Achievements ({unlockedAchievements.length}/{achievements.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="max-h-60 overflow-y-auto space-y-2">
                    {achievements.slice(0, 10).map((achievement) => (
                      <div
                        key={achievement.id}
                        className={`flex items-center space-x-3 p-3 rounded-lg ${
                          achievement.unlockedAt 
                            ? 'bg-green-900/20 border border-green-400/30' 
                            : 'bg-gray-800/20 border border-gray-600/30'
                        }`}
                      >
                        <div className={`w-2 h-2 rounded-full ${
                          achievement.unlockedAt ? 'bg-green-400' : 'bg-gray-500'
                        }`} />
                        <div className="flex-1">
                          <h4 className="font-semibold text-white text-sm">
                            {achievement.name}
                          </h4>
                          {achievement.description && (
                            <p className="text-xs text-[var(--steam-light)] mt-1">
                              {achievement.description}
                            </p>
                          )}
                          {achievement.unlockedAt && (
                            <p className="text-xs text-green-400 mt-1">
                              Freigeschaltet am {new Date(achievement.unlockedAt).toLocaleDateString('de-DE')}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  {achievements.length > 10 && (
                    <p className="text-sm text-[var(--steam-light)] text-center">
                      Und {achievements.length - 10} weitere Achievements...
                    </p>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Bewertungs-Sektion */}
          <div className="space-y-6">
            <Card className="bg-[var(--steam-darker)] border-[var(--steam-blue)]/30">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Star className="w-5 h-5" />
                  Deine Bewertung
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Rating */}
                <div className="space-y-3">
                  <label className="text-sm font-medium text-[var(--steam-light)]">
                    Bewertung (0-10) {excludeFromRatings && <span className="text-orange-400">(optional bei Ausschluss)</span>}
                  </label>
                  <div className={`flex space-x-2 ${excludeFromRatings ? 'opacity-50' : ''}`}>
                    {[...Array(11)].map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setRating(i)}
                        disabled={excludeFromRatings}
                        className={`w-8 h-8 rounded-lg text-sm font-bold transition-colors ${
                          rating === i
                            ? 'bg-[var(--steam-blue)] text-white'
                            : 'bg-[var(--deep-dark)] text-[var(--steam-light)] hover:bg-[var(--steam-blue)]/20'
                        } ${excludeFromRatings ? 'cursor-not-allowed' : ''}`}
                        data-testid={`rating-button-${i}`}
                      >
                        {i}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Favorite Toggle */}
                <div className="flex flex-col space-y-3">
                  <button
                    onClick={() => setIsFavorite(!isFavorite)}
                    className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                      isFavorite
                        ? 'bg-red-600 text-white'
                        : 'bg-[var(--deep-dark)] text-[var(--steam-light)] hover:bg-red-600/20'
                    }`}
                    data-testid="favorite-toggle"
                  >
                    <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
                    <span>{isFavorite ? 'Favorit' : 'Als Favorit markieren'}</span>
                  </button>

                  {/* Exclude from Ratings Toggle */}
                  <button
                    onClick={() => setExcludeFromRatings(!excludeFromRatings)}
                    className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                      excludeFromRatings
                        ? 'bg-orange-600 text-white'
                        : 'bg-[var(--deep-dark)] text-[var(--steam-light)] hover:bg-orange-600/20'
                    }`}
                    data-testid="exclude-toggle"
                  >
                    <Target className={`w-4 h-4 ${excludeFromRatings ? 'fill-current' : ''}`} />
                    <span>{excludeFromRatings ? 'Von Bewertung ausgeschlossen' : 'Von Bewertung ausschließen'}</span>
                  </button>
                </div>

                {/* Mood Tracker Section */}
                <div className="space-y-4 p-6 bg-gradient-to-br from-gray-900/60 to-gray-800/40 rounded-xl border border-gray-600/30 backdrop-blur-sm">
                  <h4 className="text-white font-semibold flex items-center space-x-2 text-lg">
                    <Brain className="w-5 h-5 text-blue-400" />
                    <span>Mood Tracker</span>
                  </h4>
                  
                  {/* Mood Selection */}
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-gray-300">
                      Wie hast du dich beim Spielen gefühlt?
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      {moodOptions.map((moodOption) => (
                        <button
                          key={moodOption.value}
                          onClick={() => setMood(moodOption.value)}
                          className={`p-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                            mood === moodOption.value
                              ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30 scale-105'
                              : 'bg-gray-800/60 text-gray-300 hover:bg-gray-700/60 hover:text-white border border-gray-600/40'
                          }`}
                          data-testid={`mood-${moodOption.value}`}
                        >
                          {moodOption.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Play Context */}
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-gray-300">
                      In welchem Kontext hast du gespielt?
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      {contextOptions.map((contextOption) => (
                        <button
                          key={contextOption.value}
                          onClick={() => setPlayContext(contextOption.value)}
                          className={`p-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                            playContext === contextOption.value
                              ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30 scale-105'
                              : 'bg-gray-800/60 text-gray-300 hover:bg-gray-700/60 hover:text-white border border-gray-600/40'
                          }`}
                          data-testid={`context-${contextOption.value}`}
                        >
                          {contextOption.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Emotional Impact */}
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-gray-300">
                      Wie stark hat das Spiel deine Stimmung beeinflusst?
                    </label>
                    <div className="flex items-center justify-center space-x-2 py-2">
                      <span className="text-xs text-gray-400 min-w-[40px]">Wenig</span>
                      <div className="flex space-x-2">
                        {[1, 2, 3, 4, 5].map((impact) => (
                          <button
                            key={impact}
                            onClick={() => setEmotionalImpact(impact)}
                            className={`w-10 h-10 rounded-full font-bold text-sm transition-all duration-200 ${
                              emotionalImpact >= impact
                                ? 'bg-gradient-to-br from-orange-500 to-red-500 text-white shadow-lg shadow-orange-500/30 scale-110'
                                : 'bg-gray-800/60 text-gray-400 hover:bg-gray-700/60 hover:text-white border border-gray-600/40 hover:scale-105'
                            }`}
                            data-testid={`impact-${impact}`}
                          >
                            {impact}
                          </button>
                        ))}
                      </div>
                      <span className="text-xs text-gray-400 min-w-[40px] text-right">Stark</span>
                    </div>
                  </div>
                </div>

                {/* Review */}
                <div className="space-y-3">
                  <label className="text-sm font-medium text-[var(--steam-light)]">
                    Deine Review (optional)
                  </label>
                  <Textarea
                    value={review}
                    onChange={(e) => setReview(e.target.value)}
                    placeholder="Schreibe deine Gedanken zu diesem Spiel..."
                    className="bg-[var(--deep-dark)] border-[var(--steam-blue)]/30 text-white min-h-24 resize-none"
                    data-testid="review-textarea"
                  />
                </div>

                {/* Save Button */}
                <Button
                  onClick={handleSaveRating}
                  disabled={saveRatingMutation.isPending}
                  className="w-full bg-[var(--steam-blue)] hover:bg-[var(--steam-blue)]/80 text-white"
                  data-testid="save-rating-button"
                >
                  {saveRatingMutation.isPending ? "Speichert..." : "Bewertung speichern"}
                </Button>
              </CardContent>
            </Card>

            {/* Existing Rating Display */}
            {existingRating && (
              <Card className="bg-gradient-to-br from-gray-900/60 to-gray-800/40 border-gray-600/30 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-white text-sm flex items-center space-x-2">
                    <Brain className="w-4 h-4 text-blue-400" />
                    <span>Aktuelle Bewertung & Mood</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center space-x-2">
                      <Star className="w-4 h-4 text-yellow-400 fill-current" />
                      <span className="text-white font-semibold">{existingRating.rating}/10</span>
                      {existingRating.isFavorite && (
                        <Heart className="w-4 h-4 text-red-500 fill-current" />
                      )}
                    </div>
                    
                    {/* Mood Display */}
                    {existingRating.mood && (
                      <div className="p-3 bg-blue-600/20 rounded-lg border border-blue-500/30">
                        <div className="flex items-center space-x-2">
                          <span className="text-sm font-medium text-blue-300">Mood:</span>
                          <span className="text-sm text-white font-medium">
                            {moodOptions.find(m => m.value === existingRating.mood)?.label || existingRating.mood}
                          </span>
                        </div>
                      </div>
                    )}
                    
                    {/* Context Display */}
                    {existingRating.playContext && (
                      <div className="p-3 bg-purple-600/20 rounded-lg border border-purple-500/30">
                        <div className="flex items-center space-x-2">
                          <span className="text-sm font-medium text-purple-300">Kontext:</span>
                          <span className="text-sm text-white font-medium">
                            {contextOptions.find(c => c.value === existingRating.playContext)?.label || existingRating.playContext}
                          </span>
                        </div>
                      </div>
                    )}
                    
                    {/* Emotional Impact Display */}
                    {existingRating.emotionalImpact && (
                      <div className="p-3 bg-orange-600/20 rounded-lg border border-orange-500/30">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-orange-300">Emotionaler Einfluss:</span>
                          <div className="flex space-x-1">
                            {[1, 2, 3, 4, 5].map((impact) => (
                              <div
                                key={impact}
                                className={`w-5 h-5 rounded-full ${
                                  existingRating.emotionalImpact >= impact
                                    ? 'bg-gradient-to-br from-orange-400 to-red-500 shadow-sm'
                                    : 'bg-gray-600'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {existingRating.review && (
                      <div className="p-3 bg-gray-800/40 rounded-lg border border-gray-600/30">
                        <p className="text-sm text-gray-300 italic">
                          "{existingRating.review}"
                        </p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}