import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import GamertagValidator from "@/components/gamertag-validator";
import { GamepadIcon } from "lucide-react";

interface PlatformConnectDialogProps {
  children: React.ReactNode;
}

export default function PlatformConnectDialog({ children }: PlatformConnectDialogProps) {
  const [open, setOpen] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<string>("");
  const [apiKey, setApiKey] = useState("");
  const [username, setUsername] = useState("");
  const [steamId, setSteamId] = useState("76561197981602788");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const availablePlatforms = [
    { value: "Nintendo", label: "Nintendo Switch", icon: "🎮", requiresAuth: false },
    { value: "PlayStation", label: "PlayStation Network", icon: "🎮", requiresAuth: true },
    { value: "Battle.net", label: "Battle.net", icon: "🌐", requiresAuth: true },
    { value: "Xbox", label: "Xbox Live", icon: "🎮", requiresAuth: true, oauth: false },
    { value: "Steam", label: "Steam", icon: "🎮", requiresAuth: true, disabled: false },
    { value: "EA/Origin", label: "EA Origin / EA App", icon: "🔥", requiresAuth: true, oauth: true },
  ];

  const connectMutation = useMutation({
    mutationFn: async (data: { name: string; apiKey?: string; username?: string; steamId?: string }) => {
      return await apiRequest("POST", "/api/platforms", {
        name: data.name,
        isConnected: true,
        apiKey: data.apiKey,
        username: data.username,
        steamId: data.steamId,
      });
    },
    onSuccess: () => {
      toast({
        title: "Plattform verbunden",
        description: `${selectedPlatform} wurde erfolgreich hinzugefügt.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/platforms"] });
      setOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      toast({
        title: "Verbindung fehlgeschlagen",
        description: error.message || "Die Plattform konnte nicht verbunden werden.",
        variant: "destructive",
      });
    },
  });

  const handleConnect = () => {
    if (!selectedPlatform) {
      toast({
        title: "Plattform erforderlich",
        description: "Bitte wähle eine Gaming-Plattform aus.",
        variant: "destructive",
      });
      return;
    }

    const platform = availablePlatforms.find(p => p.value === selectedPlatform);
    if (platform?.requiresAuth && !username) {
      toast({
        title: "Benutzername erforderlich",
        description: "Bitte gib deinen Benutzername/ID für diese Plattform an.",
        variant: "destructive",
      });
      return;
    }

    // Steam-specific validation
    if (selectedPlatform === "Steam") {
      if (!apiKey) {
        toast({
          title: "Steam Web API Key erforderlich",
          description: "Bitte gib deinen Steam Web API Key ein.",
          variant: "destructive",
        });
        return;
      }
      if (!steamId) {
        toast({
          title: "Steam ID erforderlich", 
          description: "Bitte gib deine Steam ID ein.",
          variant: "destructive",
        });
        return;
      }
    }

    // Battle.net-specific validation
    if (selectedPlatform === "Battle.net") {
      if (!apiKey) {
        toast({
          title: "Battle.net Client ID erforderlich",
          description: "Bitte gib deine Battle.net Client ID ein.",
          variant: "destructive",
        });
        return;
      }
      if (!username) {
        toast({
          title: "Battle.net Client Secret erforderlich",
          description: "Bitte gib dein Battle.net Client Secret ein.",
          variant: "destructive",
        });
        return;
      }
    }

    const selectedPlatformConfig = availablePlatforms.find(p => p.value === selectedPlatform);
    
    if (selectedPlatformConfig?.oauth) {
      // OAuth flow for platforms like EA/Origin and Battle.net
      if (selectedPlatform === "EA/Origin") {
        // Special handling for EA/Origin since they don't provide a public API yet
        toast({
          title: "EA/Origin API nicht verfügbar",
          description: "EA bietet derzeit keine öffentliche API für Gaming-Statistiken an. Die Integration ist für zukünftige Verfügbarkeit vorbereitet.",
          variant: "destructive",
        });
        return;
      }
      
      if (selectedPlatform === "Xbox") {
        // Special handling for Xbox - use manual entry for now
        toast({
          title: "Xbox Integration in Entwicklung",
          description: "Die Xbox Live API benötigt spezielle Entwicklerberechtigungen. Verwende vorerst die manuelle Eingabe für Xbox-Daten.",
          variant: "destructive",
        });
        return;
      }
      
      const authUrl = selectedPlatform === "EA/Origin" ? "/auth/ea" : 
                       selectedPlatform === "Xbox" ? "/auth/xbox" : "/auth/battlenet";
      window.location.href = authUrl;
      return;
    }

    if (selectedPlatform === "Steam") {
      // Special handling for Steam
      connectMutation.mutate({
        name: selectedPlatform,
        steamId: steamId,
      });
    } else {
      connectMutation.mutate({
        name: selectedPlatform,
        apiKey: apiKey,
        username: username,
      });
    }
  };

  const resetForm = () => {
    setSelectedPlatform("");
    setApiKey("");
    setUsername("");
    setSteamId("76561197981602788"); // Keep user's Steam ID as default
  };

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      resetForm();
    }
  };

  const selectedPlatformData = availablePlatforms.find(p => p.value === selectedPlatform);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md bg-[var(--card-bg)] border-[var(--steam-medium)]">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center space-x-2">
            <GamepadIcon className="w-5 h-5 text-[var(--steam-blue)]" />
            <span>Gaming-Plattform verbinden</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Platform Selection */}
          <div className="space-y-3">
            <Label className="text-white">Gaming-Plattform</Label>
            <Select value={selectedPlatform} onValueChange={setSelectedPlatform}>
              <SelectTrigger className="bg-[var(--deep-dark)] border-[var(--steam-medium)] text-white">
                <SelectValue placeholder="Wähle eine Plattform..." />
              </SelectTrigger>
              <SelectContent className="bg-[var(--card-bg)] border-[var(--steam-medium)]">
                {availablePlatforms.map((platform) => (
                  <SelectItem
                    key={platform.value}
                    value={platform.value}
                    disabled={platform.disabled}
                    className="text-white hover:bg-[var(--steam-blue)] focus:bg-[var(--steam-blue)]"
                  >
                    <div className="flex items-center space-x-2">
                      <span>{platform.icon}</span>
                      <span>{platform.label}</span>
                      {platform.disabled && <span className="text-xs opacity-50">(Bald)</span>}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Platform-specific fields */}
          {selectedPlatformData?.requiresAuth && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username" className="text-white">
                  {selectedPlatform === "PlayStation" && "PSN ID"}
                  {selectedPlatform === "Battle.net" && "Client Secret"}
                  {selectedPlatform === "EA Origin" && "Origin ID"}
                  {selectedPlatform === "Steam" && "Steam Profilname"}
                  {!["PlayStation", "Battle.net", "EA Origin", "Steam"].includes(selectedPlatform) && "Benutzername"}
                </Label>
                <Input
                  id="username"
                  type={selectedPlatform === "Battle.net" ? "password" : "text"}
                  placeholder={
                    selectedPlatform === "PlayStation" ? "MeineID#1234" :
                    selectedPlatform === "Battle.net" ? "Battle.net Client Secret" :
                    selectedPlatform === "EA Origin" ? "MeineOriginID" :
                    selectedPlatform === "Steam" ? "Dein Steam Profilname" :
                    "Benutzername"
                  }
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="bg-[var(--deep-dark)] border-[var(--steam-medium)] text-white"
                  data-testid="input-username"
                />
              </div>

              {selectedPlatform === "Steam" && (
                <div className="space-y-2">
                  <Label htmlFor="steamId" className="text-white">
                    Steam ID (64-Bit)
                  </Label>
                  <Input
                    id="steamId"
                    placeholder="z.B. 76561197981602788"
                    value={steamId}
                    onChange={(e) => setSteamId(e.target.value)}
                    className="bg-[var(--deep-dark)] border-[var(--steam-medium)] text-white"
                    data-testid="input-steam-id"
                  />
                  <p className="text-xs text-[var(--steam-light)] opacity-75">
                    Du findest deine Steam ID auf steamid.io oder in deinem Steam-Profil
                  </p>
                </div>
              )}

              {selectedPlatformData?.oauth ? (
                <div className="space-y-3 p-4 bg-orange-600/10 rounded-lg border border-orange-500/30">
                  <h4 className="text-sm font-semibold text-orange-400 flex items-center space-x-2">
                    <span>🔗</span>
                    <span>OAuth-Authentifizierung</span>
                  </h4>
                  <p className="text-sm text-gray-300">
                    Diese Plattform verwendet eine sichere OAuth-Verbindung. Du wirst zur offiziellen {selectedPlatform}-Website weitergeleitet.
                  </p>
                  {selectedPlatform === "EA/Origin" && (
                    <div className="space-y-2">
                      <p className="text-xs text-orange-300">
                        ⚠️ Hinweis: EA bietet derzeit keine öffentliche API an. Diese Integration ist für zukünftige EA API-Verfügbarkeit vorbereitet.
                      </p>
                    </div>
                  )}
                  {selectedPlatform === "Xbox" && (
                    <div className="space-y-2">
                      <p className="text-xs text-yellow-300">
                        ⚠️ Xbox Live API benötigt spezielle Entwicklerberechtigungen. Verwende vorerst die manuelle Eingabe.
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="apiKey" className="text-white">
                    {selectedPlatform === "Steam" ? "Steam Web API Key" : 
                     selectedPlatform === "Battle.net" ? "Battle.net Client ID" : 
                     "API Key (optional)"}
                  </Label>
                  <Input
                    id="apiKey"
                    type="password"
                    placeholder={
                      selectedPlatform === "Steam" ? 
                      "Steam Web API Key von steamcommunity.com/dev/apikey" :
                      selectedPlatform === "Battle.net" ?
                      "Battle.net Client ID von develop.battle.net" :
                      "API-Schlüssel für erweiterte Features"
                    }
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    className="bg-[var(--deep-dark)] border-[var(--steam-medium)] text-white"
                    data-testid="input-api-key"
                  />
                  <p className="text-xs text-[var(--steam-light)] opacity-75">
                    {selectedPlatform === "Steam" ? 
                      "Erforderlich für Steam-Integration. Besuche steamcommunity.com/dev/apikey" :
                      selectedPlatform === "Battle.net" ?
                      "Erforderlich für Battle.net-Integration. Erstelle eine App auf develop.battle.net" :
                      "Für Demo-Zwecke werden Beispieldaten verwendet"
                    }
                  </p>
                </div>
              )}
            </div>
          )}

          {selectedPlatform === "Nintendo" && (
            <div className="p-3 bg-[var(--deep-dark)] rounded-lg">
              <p className="text-sm text-[var(--steam-light)] opacity-75">
                Nintendo Switch verwendet Demo-Daten mit beliebten Spielen wie Zelda: Breath of the Wild, Mario Odyssey und Splatoon 3.
              </p>
            </div>
          )}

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
              onClick={handleConnect}
              disabled={connectMutation.isPending || !selectedPlatform || selectedPlatformData?.disabled}
              className="bg-[var(--steam-blue)] hover:bg-[var(--steam-blue)]/80 text-white"
              data-testid="button-connect"
            >
              {connectMutation.isPending ? "Verbindet..." : 
               selectedPlatformData?.oauth ? "OAuth-Verbindung starten" : 
               "Verbinden"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}