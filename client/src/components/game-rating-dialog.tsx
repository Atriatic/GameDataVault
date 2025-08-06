import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Star } from "lucide-react";
import StarRating from "@/components/ui/star-rating";

interface GameRatingDialogProps {
  gameId: string;
  gameTitle: string;
  children: React.ReactNode;
  currentRating?: number;
  currentReview?: string;
}

export default function GameRatingDialog({ 
  gameId, 
  gameTitle, 
  children, 
  currentRating = 0, 
  currentReview = "" 
}: GameRatingDialogProps) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(currentRating);
  const [review, setReview] = useState(currentReview);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const rateMutation = useMutation({
    mutationFn: async (data: { rating: number; review: string }) => {
      return await apiRequest(`/api/games/${gameId}/rating`, "POST", {
        rating: data.rating.toString(),
        review: data.review,
      });
    },
    onSuccess: () => {
      toast({
        title: "Bewertung gespeichert",
        description: `Deine Bewertung für "${gameTitle}" wurde erfolgreich gespeichert.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/games/top-rated"] });
      queryClient.invalidateQueries({ queryKey: ["/api/games"] });
      setOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Fehler beim Speichern",
        description: error.message || "Die Bewertung konnte nicht gespeichert werden.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = () => {
    if (rating === 0) {
      toast({
        title: "Bewertung erforderlich",
        description: "Bitte gib eine Sterne-Bewertung ab.",
        variant: "destructive",
      });
      return;
    }

    rateMutation.mutate({ rating, review });
  };

  const resetForm = () => {
    setRating(currentRating);
    setReview(currentReview);
  };

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      resetForm();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md bg-[var(--card-bg)] border-[var(--steam-medium)]">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center space-x-2">
            <Star className="w-5 h-5 text-yellow-400" />
            <span>Spiel bewerten</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Game Info */}
          <div className="flex items-center space-x-3 p-3 bg-[var(--deep-dark)] rounded-lg">
            <div className="w-12 h-12 bg-gray-600 rounded-lg flex items-center justify-center">
              <span className="text-2xl">🎮</span>
            </div>
            <div>
              <h3 className="text-white font-medium" data-testid="text-game-title">
                {gameTitle}
              </h3>
              <p className="text-[var(--steam-light)] text-sm opacity-75">
                Wie hat dir dieses Spiel gefallen?
              </p>
            </div>
          </div>

          {/* Rating */}
          <div className="space-y-3">
            <Label className="text-white">Bewertung</Label>
            <div className="flex items-center justify-center py-4">
              <StarRating
                rating={rating}
                onRatingChange={setRating}
                size="lg"
                data-testid="rating-game"
              />
            </div>
            {rating > 0 && (
              <p className="text-center text-[var(--steam-light)] text-sm">
                {rating === 1 && "Sehr schlecht"}
                {rating === 2 && "Schlecht"} 
                {rating === 3 && "Okay"}
                {rating === 4 && "Gut"}
                {rating === 5 && "Ausgezeichnet"}
              </p>
            )}
          </div>

          {/* Review */}
          <div className="space-y-3">
            <Label htmlFor="review" className="text-white">
              Rezension (optional)
            </Label>
            <Textarea
              id="review"
              placeholder="Teile deine Gedanken zu diesem Spiel..."
              value={review}
              onChange={(e) => setReview(e.target.value)}
              className="bg-[var(--deep-dark)] border-[var(--steam-medium)] text-white resize-none"
              rows={4}
              data-testid="textarea-review"
            />
            <p className="text-xs text-[var(--steam-light)] opacity-75">
              {review.length}/500 Zeichen
            </p>
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-3">
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              className="bg-transparent border-[var(--steam-medium)] text-[var(--steam-light)]"
              data-testid="button-cancel"
            >
              Abbrechen
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={rateMutation.isPending || rating === 0}
              className="bg-[var(--steam-blue)] hover:bg-[var(--steam-blue)]/80 text-white"
              data-testid="button-submit-rating"
            >
              {rateMutation.isPending ? "Speichert..." : "Bewertung speichern"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}