import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Star, Heart } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface GameRatingDialogProps {
  gameId: string;
  gameTitle: string;
  children: React.ReactNode;
  currentRating?: {
    rating: number;
    review?: string;
    isFavorite: boolean;
  };
}

export default function GameRatingDialog({ gameId, gameTitle, children, currentRating }: GameRatingDialogProps) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(currentRating?.rating || 0);
  const [review, setReview] = useState(currentRating?.review || "");
  const [isFavorite, setIsFavorite] = useState(currentRating?.isFavorite || false);
  const [hoveredRating, setHoveredRating] = useState(0);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const saveRatingMutation = useMutation({
    mutationFn: async (data: { gameId: string; rating: number; review: string; isFavorite: boolean }) => {
      const response = await fetch('/api/ratings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          gameId: data.gameId,
          rating: data.rating,
          review: data.review,
          isFavorite: data.isFavorite,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to save rating: ${response.status}`);
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/games"] });
      queryClient.invalidateQueries({ queryKey: ["/api/games/top-rated"] });
      queryClient.invalidateQueries({ queryKey: ["/api/ratings"] });
      setOpen(false);
      toast({
        title: "Bewertung gespeichert",
        description: `${gameTitle} wurde erfolgreich bewertet.`,
      });
    },
    onError: () => {
      toast({
        title: "Fehler",
        description: "Die Bewertung konnte nicht gespeichert werden.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) {
      toast({
        title: "Bewertung erforderlich",
        description: "Bitte gib eine Bewertung von 1-10 ab.",
        variant: "destructive",
      });
      return;
    }

    saveRatingMutation.mutate({
      gameId,
      rating,
      review: review.trim(),
      isFavorite,
    });
  };

  const renderStars = () => {
    return (
      <div className="flex items-center space-x-1">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((star) => (
          <button
            key={star}
            type="button"
            className="focus:outline-none"
            onMouseEnter={() => setHoveredRating(star)}
            onMouseLeave={() => setHoveredRating(0)}
            onClick={() => setRating(star)}
            data-testid={`star-${star}`}
          >
            <Star
              className={`w-6 h-6 transition-colors ${
                star <= (hoveredRating || rating)
                  ? "text-yellow-400 fill-current"
                  : "text-gray-400"
              }`}
            />
          </button>
        ))}
        <span className="ml-2 text-white font-medium">{rating}/10</span>
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="bg-[var(--deep-dark)] border-[var(--steam-medium)] max-w-md">
        <DialogHeader>
          <DialogTitle className="text-white">
            {currentRating ? 'Bewertung bearbeiten' : 'Spiel bewerten'}
          </DialogTitle>
          <DialogDescription className="text-[var(--steam-light)]">
            Bewerte "{gameTitle}" von 0-10 Sternen und füge optional eine Bewertung hinzu.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <Label htmlFor="rating" className="text-white mb-3 block">
              Bewertung *
            </Label>
            {renderStars()}
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="favorite" className="text-white flex items-center space-x-2">
              <Heart className={`w-4 h-4 ${isFavorite ? 'text-red-500 fill-current' : 'text-gray-400'}`} />
              <span>Als Favorit markieren</span>
            </Label>
            <Switch
              id="favorite"
              checked={isFavorite}
              onCheckedChange={setIsFavorite}
              data-testid="switch-favorite"
            />
          </div>

          <div>
            <Label htmlFor="review" className="text-white mb-2 block">
              Bewertung (optional)
            </Label>
            <Textarea
              id="review"
              placeholder="Schreibe deine Gedanken zu diesem Spiel..."
              value={review}
              onChange={(e) => setReview(e.target.value)}
              className="bg-[var(--steam-dark)] border-[var(--steam-medium)] text-white placeholder-[var(--steam-light)] resize-none"
              rows={3}
              data-testid="textarea-review"
            />
          </div>

          <div className="flex justify-end space-x-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              className="border-[var(--steam-medium)] text-[var(--steam-light)] hover:bg-[var(--steam-medium)]"
            >
              Abbrechen
            </Button>
            <Button
              type="submit"
              disabled={saveRatingMutation.isPending}
              className="bg-[var(--steam-blue)] hover:bg-blue-600"
              data-testid="button-save-rating"
            >
              {saveRatingMutation.isPending ? 'Speichern...' : 'Bewertung speichern'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}