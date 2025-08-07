import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Plus } from "lucide-react";
import { Platform } from "@shared/schema";

interface GameAddDialogProps {
  children?: React.ReactNode;
}

export default function GameAddDialog({ children }: GameAddDialogProps) {
  const [open, setOpen] = useState(false);
  const [gameTitle, setGameTitle] = useState("");
  const [platformId, setPlatformId] = useState("");
  const [playtime, setPlaytime] = useState(0);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: platforms } = useQuery<Platform[]>({
    queryKey: ["/api/platforms"],
  });

  const addGameMutation = useMutation({
    mutationFn: async (data: { title: string; platformId: string; playtime: number }) => {
      return await apiRequest("POST", "/api/games", {
        title: data.title,
        platformId: data.platformId,
        playtime: data.playtime,
        lastPlayed: new Date().toISOString(),
        achievements: 0,
        totalAchievements: 0,
      });
    },
    onSuccess: () => {
      toast({
        title: "Spiel hinzugefügt",
        description: `${gameTitle} wurde erfolgreich zu deiner Bibliothek hinzugefügt.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/games"] });
      setOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      toast({
        title: "Fehler",
        description: error.message || "Das Spiel konnte nicht hinzugefügt werden.",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setGameTitle("");
    setPlatformId("");
    setPlaytime(0);
  };

  const handleSubmit = () => {
    if (!gameTitle.trim()) {
      toast({
        title: "Spieltitel erforderlich",
        description: "Bitte gib einen Spieltitel ein.",
        variant: "destructive",
      });
      return;
    }

    if (!platformId) {
      toast({
        title: "Plattform erforderlich",
        description: "Bitte wähle eine Plattform aus.",
        variant: "destructive",
      });
      return;
    }

    addGameMutation.mutate({
      title: gameTitle,
      platformId,
      playtime,
    });
  };

  const popularXboxGames = [
    "Halo Infinite",
    "Forza Horizon 5", 
    "Microsoft Flight Simulator",
    "Gears 5",
    "Ori and the Will of the Wisps",
    "Sea of Thieves",
    "Age of Empires IV",
    "FIFA 24",
    "Call of Duty: Modern Warfare III",
    "Assassin's Creed Mirage"
  ];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children || (
          <Button data-testid="button-add-game">
            <Plus className="h-4 w-4 mr-2" />
            Spiel hinzufügen
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Neues Spiel hinzufügen</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="game-title">Spieltitel</Label>
            <Input
              id="game-title"
              data-testid="input-game-title"
              placeholder="z.B. Halo Infinite"
              value={gameTitle}
              onChange={(e) => setGameTitle(e.target.value)}
            />
            
            {/* Quick suggestions for Xbox games */}
            <div className="flex flex-wrap gap-1 mt-2">
              {popularXboxGames.slice(0, 5).map((game) => (
                <Button
                  key={game}
                  variant="outline"
                  size="sm"
                  className="h-6 text-xs"
                  onClick={() => setGameTitle(game)}
                  data-testid={`suggestion-${game.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  {game}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="platform">Plattform</Label>
            <Select value={platformId} onValueChange={setPlatformId}>
              <SelectTrigger data-testid="select-platform">
                <SelectValue placeholder="Plattform auswählen" />
              </SelectTrigger>
              <SelectContent>
                {platforms?.map((platform) => (
                  <SelectItem key={platform.id} value={platform.id}>
                    {platform.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="playtime">Spielzeit (Stunden)</Label>
            <Input
              id="playtime"
              data-testid="input-playtime"
              type="number"
              placeholder="0"
              value={playtime}
              onChange={(e) => setPlaytime(Number(e.target.value) || 0)}
            />
          </div>
        </div>

        <div className="flex justify-end space-x-2">
          <Button 
            variant="outline" 
            onClick={() => setOpen(false)}
            data-testid="button-cancel"
          >
            Abbrechen
          </Button>
          <Button 
            onClick={handleSubmit}
            disabled={addGameMutation.isPending}
            data-testid="button-submit-game"
          >
            {addGameMutation.isPending ? "Wird hinzugefügt..." : "Spiel hinzufügen"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}