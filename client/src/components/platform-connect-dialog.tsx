import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Plus, Gamepad2, Key, User } from "lucide-react";

interface PlatformConnectDialogProps {
  children: React.ReactNode;
}

export default function PlatformConnectDialog({ children }: PlatformConnectDialogProps) {
  const [open, setOpen] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<string>("");
  const [steamApiKey, setSteamApiKey] = useState("");
  const [steamId, setSteamId] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const connectMutation = useMutation({
    mutationFn: async (data: { platform: string; apiKey?: string; steamId?: string }) => {
      if (data.platform === "nintendo") {
        return await apiRequest("/api/platforms/nintendo/connect", "POST");
      } else if (data.platform === "steam") {
        return await apiRequest("/api/platforms/steam/connect", "POST", { 
          apiKey: data.apiKey, 
          steamId: data.steamId 
        });
      }
      throw new Error("Unsupported platform");
    },
    onSuccess: (data, variables) => {
      toast({
        title: "Plattform verbunden",
        description: `${variables.platform} wurde erfolgreich verbunden.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/platforms"] });
      setOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      toast({
        title: "Verbindung fehlgeschlagen",
        description: error.message || "Fehler beim Verbinden der Plattform.",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setSelectedPlatform("");
    setSteamApiKey("");
    setSteamId("");
  };

  const handleConnect = () => {
    if (selectedPlatform === "steam") {
      if (!steamApiKey || !steamId) {
        toast({
          title: "Fehlende Daten",
          description: "Steam API Key und Steam ID sind erforderlich.",
          variant: "destructive",
        });
        return;
      }
      connectMutation.mutate({ platform: "steam", apiKey: steamApiKey, steamId: steamId });
    } else if (selectedPlatform === "nintendo") {
      connectMutation.mutate({ platform: "nintendo" });
    }
  };

  const platforms = [
    {
      id: "nintendo",
      name: "Nintendo Switch",
      icon: "🎮",
      color: "#ff6b35",
      description: "Verbinde deine Nintendo Switch Gaming-Daten",
      requiresAuth: false,
    },
    {
      id: "steam",
      name: "Steam",
      icon: "🎮",
      color: "var(--steam-blue)",
      description: "Verbinde deine Steam-Bibliothek",
      requiresAuth: true,
    },
  ];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md bg-[var(--card-bg)] border-[var(--steam-medium)]">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center space-x-2">
            <Plus className="w-5 h-5" />
            <span>Plattform verbinden</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {!selectedPlatform ? (
            <div className="space-y-3">
              <p className="text-[var(--steam-light)] text-sm">
                Wähle eine Gaming-Plattform aus, um deine Spieledaten zu importieren:
              </p>
              
              {platforms.map((platform) => (
                <button
                  key={platform.id}
                  onClick={() => setSelectedPlatform(platform.id)}
                  className="w-full p-4 bg-[var(--deep-dark)] border border-[var(--steam-medium)] rounded-lg hover:border-[var(--steam-blue)] transition-colors text-left"
                  data-testid={`button-select-${platform.id}`}
                >
                  <div className="flex items-center space-x-3">
                    <span className="text-2xl" style={{ color: platform.color }}>
                      {platform.icon}
                    </span>
                    <div>
                      <h3 className="text-white font-medium">{platform.name}</h3>
                      <p className="text-[var(--steam-light)] text-xs opacity-75">
                        {platform.description}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedPlatform("")}
                  className="text-[var(--steam-light)]"
                  data-testid="button-back"
                >
                  ← Zurück
                </Button>
              </div>

              {selectedPlatform === "steam" && (
                <div className="space-y-4">
                  <div className="p-4 bg-blue-500 bg-opacity-10 border border-blue-500 border-opacity-20 rounded-lg">
                    <h3 className="text-white font-medium mb-2 flex items-center space-x-2">
                      <Key className="w-4 h-4" />
                      <span>Steam API Einrichtung</span>
                    </h3>
                    <p className="text-[var(--steam-light)] text-sm mb-3">
                      Um deine Steam-Daten abzurufen, benötigst du einen Steam Web API Key:
                    </p>
                    <ol className="text-[var(--steam-light)] text-xs space-y-1 mb-3">
                      <li>1. Gehe zu <span className="text-[var(--steam-blue)]">steamcommunity.com/dev/apikey</span></li>
                      <li>2. Erstelle einen neuen API Key</li>
                      <li>3. Kopiere deinen Steam ID (Zahlen aus deiner Profil-URL)</li>
                    </ol>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <Label htmlFor="steam-api-key" className="text-white">
                        Steam Web API Key
                      </Label>
                      <Input
                        id="steam-api-key"
                        type="password"
                        placeholder="Dein Steam Web API Key"
                        value={steamApiKey}
                        onChange={(e) => setSteamApiKey(e.target.value)}
                        className="bg-[var(--deep-dark)] border-[var(--steam-medium)] text-white"
                        data-testid="input-steam-api-key"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="steam-id" className="text-white">
                        Steam ID
                      </Label>
                      <Input
                        id="steam-id"
                        type="text"
                        placeholder="z.B. 76561198012345678"
                        value={steamId}
                        onChange={(e) => setSteamId(e.target.value)}
                        className="bg-[var(--deep-dark)] border-[var(--steam-medium)] text-white"
                        data-testid="input-steam-id"
                      />
                    </div>
                  </div>
                </div>
              )}

              {selectedPlatform === "nintendo" && (
                <div className="space-y-4">
                  <div className="p-4 bg-orange-500 bg-opacity-10 border border-orange-500 border-opacity-20 rounded-lg">
                    <h3 className="text-white font-medium mb-2 flex items-center space-x-2">
                      <Gamepad2 className="w-4 h-4" />
                      <span>Nintendo Switch Verbindung</span>
                    </h3>
                    <p className="text-[var(--steam-light)] text-sm">
                      Die Nintendo Switch Verbindung verwendet Demo-Daten für die Entwicklung. 
                      In der Vollversion würdest du dich mit deinem Nintendo Account anmelden.
                    </p>
                  </div>
                </div>
              )}

              <div className="flex justify-end space-x-2">
                <Button
                  variant="outline"
                  onClick={() => setOpen(false)}
                  className="bg-transparent border-[var(--steam-medium)] text-[var(--steam-light)]"
                  data-testid="button-cancel"
                >
                  Abbrechen
                </Button>
                <Button
                  onClick={handleConnect}
                  disabled={connectMutation.isPending}
                  className="bg-[var(--steam-blue)] hover:bg-[var(--steam-blue)]/80 text-white"
                  data-testid="button-connect"
                >
                  {connectMutation.isPending ? "Verbinde..." : "Verbinden"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}