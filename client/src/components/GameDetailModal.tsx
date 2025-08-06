import React, { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Star, Clock, Trophy, Calendar, Heart } from "lucide-react";
import { Game, GameRating } from "@shared/schema";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface GameDetailModalProps {
  game: Game;
  isOpen: boolean;
  onClose: () => void;
}

export default function GameDetailModal({ game, isOpen, onClose }: GameDetailModalProps) {
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState("");
  const [isFavorite, setIsFavorite] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: existingRating } = useQuery<GameRating>({
    queryKey: ["game-rating", game.id],
    queryFn: () => fetch(`/api/games/${game.id}/rating`).then(res => res.json()),
    enabled: isOpen,
  });

  const { data: achievements } = useQuery<Achievement[]>({
    queryKey: ["game-achievements", game.id],
    queryFn: () => fetch(`/api/achievements?gameId=${game.id}`).then(res => res.json()),
    enabled: isOpen,
  });

  const saveRatingMutation = useMutation({
    mutationFn: async (ratingData: { rating: number; review: string; isFavorite: boolean }) => {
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
    }
  }, [existingRating]);

  const handleSaveRating = () => {
    if (rating === 0) {
      toast({
        title: "Bewertung erforderlich",
        description: "Bitte gib eine Bewertung von 1-10 ab.",
        variant: "destructive",
      });
      return;
    }

    saveRatingMutation.mutate({
      rating,
      review,
      isFavorite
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

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-[var(--steam-darker)] border-[var(--steam-blue)]/30">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-white">{game.title}</DialogTitle>
          <DialogDescription className="text-[var(--steam-light)]">
            Spiel-Details und Bewertung
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Spiel-Informationen */}
          <div className="lg:col-span-2 space-y-6">
            <div className="gaming-card p-6">
              <div className="flex items-start space-x-4">
                {game.coverImage && (
                  <img
                    src={game.coverImage}
                    alt={game.title}
                    className="w-32 h-44 object-cover rounded-lg"
                  />
                )}
                
                <div className="flex-1 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center space-x-2">
                      <Clock className="w-5 h-5 text-[var(--steam-blue)]" />
                      <div>
                        <p className="text-sm text-[var(--steam-light)]">Spielzeit</p>
                        <p className="font-semibold text-white">
                          {game.totalPlaytime ? formatPlaytime(game.totalPlaytime) : "Keine Daten"}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Trophy className="w-5 h-5 text-yellow-400" />
                      <div>
                        <p className="text-sm text-[var(--steam-light)]">Achievements</p>
                        <p className="font-semibold text-white">
                          {game.achievements || 0}
                        </p>
                      </div>
                    </div>
                    
                    {game.firstPlayed && (
                      <div className="flex items-center space-x-2">
                        <Calendar className="w-5 h-5 text-green-400" />
                        <div>
                          <p className="text-sm text-[var(--steam-light)]">Erstes Spiel</p>
                          <p className="font-semibold text-white">
                            {new Date(game.firstPlayed).toLocaleDateString('de-DE')}
                          </p>
                        </div>
                      </div>
                    )}
                    
                    {game.lastPlayed && (
                      <div className="flex items-center space-x-2">
                        <Calendar className="w-5 h-5 text-orange-400" />
                        <div>
                          <p className="text-sm text-[var(--steam-light)]">Zuletzt gespielt</p>
                          <p className="font-semibold text-white">
                            {new Date(game.lastPlayed).toLocaleDateString('de-DE')}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Genres werden momentan nicht in der Datenbank gespeichert */}
                </div>
              </div>
            </div>

            {/* Achievement-Sektion */}
            {achievements && achievements.length > 0 && (
              <div className="gaming-card p-6">
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
                  <Trophy className="w-5 h-5 text-yellow-400" />
                  <span>Achievements ({achievements.length})</span>
                </h3>
                
                <div className="grid gap-3 max-h-64 overflow-y-auto">
                  {achievements.slice(0, 10).map((achievement) => (
                    <div key={achievement.id} className="flex items-center space-x-3 p-3 bg-black/20 rounded-lg">
                      <Trophy className="w-4 h-4 text-yellow-400 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="font-medium text-white truncate">{achievement.name}</p>
                        <p className="text-sm text-[var(--steam-light)] truncate">{achievement.description}</p>
                        {achievement.unlockedAt && (
                          <p className="text-xs text-gray-400">
                            Freigeschaltet am {new Date(achievement.unlockedAt).toLocaleDateString('de-DE')}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                  
                  {achievements.length > 10 && (
                    <p className="text-center text-[var(--steam-light)] text-sm">
                      ... und {achievements.length - 10} weitere
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Bewertungs-Sektion */}
          <div className="gaming-card p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Bewertung</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-[var(--steam-light)] mb-2">
                  Bewertung (0-10)
                </label>
                <Input
                  type="number"
                  min="0"
                  max="10"
                  value={rating}
                  onChange={(e) => setRating(parseInt(e.target.value) || 0)}
                  className="bg-[var(--steam-darker)] border-[var(--steam-blue)]/30 text-white"
                  data-testid="input-game-rating"
                />
              </div>

              <div>
                <label className="block text-sm text-[var(--steam-light)] mb-2">
                  Review (optional)
                </label>
                <Textarea
                  value={review}
                  onChange={(e) => setReview(e.target.value)}
                  className="bg-[var(--steam-darker)] border-[var(--steam-blue)]/30 text-white min-h-24"
                  placeholder="Schreibe eine Review zu diesem Spiel..."
                  data-testid="textarea-game-review"
                />
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="favorite"
                  checked={isFavorite}
                  onChange={(e) => setIsFavorite(e.target.checked)}
                  className="w-4 h-4 text-red-600 bg-[var(--steam-darker)] border-[var(--steam-blue)]/30 rounded focus:ring-red-500"
                  data-testid="checkbox-game-favorite"
                />
                <label htmlFor="favorite" className="flex items-center space-x-1 text-sm text-[var(--steam-light)] cursor-pointer">
                  <Heart className="w-4 h-4" />
                  <span>Als Favorit markieren</span>
                </label>
              </div>

              {existingRating && (
                <div className="p-3 bg-[var(--steam-blue)]/10 rounded-lg border border-[var(--steam-blue)]/20">
                  <p className="text-sm text-[var(--steam-light)]">Aktuelle Bewertung: {existingRating.rating}/10</p>
                  {existingRating.isFavorite && (
                    <p className="text-sm text-red-400 flex items-center space-x-1 mt-1">
                      <Heart className="w-4 h-4 fill-current" />
                      <span>Favorit</span>
                    </p>
                  )}
                </div>
              )}

              <div className="flex space-x-2">
                <Button
                  onClick={handleSaveRating}
                  disabled={saveRatingMutation.isPending}
                  className="flex-1 bg-[var(--steam-blue)] hover:bg-blue-600"
                  data-testid="button-save-rating"
                >
                  <Star className="w-4 h-4 mr-2" />
                  {saveRatingMutation.isPending ? "Speichern..." : "Bewertung speichern"}
                </Button>
                
                <Button
                  onClick={onClose}
                  variant="outline"
                  className="border-[var(--steam-blue)]/30 text-[var(--steam-light)] hover:bg-[var(--steam-blue)]/10"
                  data-testid="button-close-modal"
                >
                  Schließen
                </Button>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}