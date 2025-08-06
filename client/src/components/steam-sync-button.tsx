import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Download, CheckCircle, AlertCircle } from "lucide-react";

interface SteamSyncButtonProps {
  platformId: string;
  onSyncComplete?: () => void;
}

export function SteamSyncButton({ platformId, onSyncComplete }: SteamSyncButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [steamId, setSteamId] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [syncResult, setSyncResult] = useState<{
    success: boolean;
    gamesAdded: number;
    errors: string[];
  } | null>(null);
  const { toast } = useToast();

  const handleSync = async () => {
    if (!steamId.trim()) {
      toast({
        title: "Steam ID fehlt",
        description: "Bitte gib deine Steam ID ein",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    setSyncResult(null);

    try {
      const response = await apiRequest(`/api/platforms/${platformId}/sync`, {
        method: "POST",
        body: JSON.stringify({ steamId: steamId.trim() }),
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const data = await response.json();
        setSyncResult({
          success: true,
          gamesAdded: data.gamesUpdated || 0,
          errors: [],
        });
        
        toast({
          title: "Steam-Sync erfolgreich!",
          description: `${data.gamesUpdated} Spiele wurden synchronisiert`,
        });
        
        onSyncComplete?.();
      } else {
        const errorData = await response.json();
        setSyncResult({
          success: false,
          gamesAdded: 0,
          errors: errorData.errors || [errorData.message],
        });
        
        toast({
          title: "Steam-Sync fehlgeschlagen",
          description: errorData.message || "Unbekannter Fehler",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Steam sync error:", error);
      setSyncResult({
        success: false,
        gamesAdded: 0,
        errors: ["Netzwerkfehler bei der Steam-Synchronisation"],
      });
      
      toast({
        title: "Verbindungsfehler",
        description: "Konnte nicht mit Steam verbinden",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="outline" 
          size="sm" 
          className="gap-2"
          data-testid="button-steam-sync"
        >
          <Download className="w-4 h-4" />
          Steam Sync
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            🎮 Steam Bibliothek synchronisieren
          </DialogTitle>
          <DialogDescription>
            Verbinde dein Steam-Konto, um deine Spielebibliothek automatisch zu synchronisieren.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="steamId">Steam ID</Label>
            <Input
              id="steamId"
              placeholder="z.B. 76561198000000000"
              value={steamId}
              onChange={(e) => setSteamId(e.target.value)}
              disabled={isLoading}
              data-testid="input-steam-id"
            />
            <p className="text-sm text-muted-foreground">
              Du findest deine Steam ID in deinem Profil oder auf Websites wie steamid.io
            </p>
          </div>

          {syncResult && (
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 mb-2">
                  {syncResult.success ? (
                    <CheckCircle className="w-5 h-5 text-green-500" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-red-500" />
                  )}
                  <span className="font-medium">
                    {syncResult.success ? "Sync erfolgreich!" : "Sync fehlgeschlagen"}
                  </span>
                </div>
                
                {syncResult.success && (
                  <p className="text-sm text-muted-foreground">
                    {syncResult.gamesAdded} Spiele wurden zu deiner Bibliothek hinzugefügt.
                  </p>
                )}
                
                {syncResult.errors.length > 0 && (
                  <div className="mt-2">
                    <p className="text-sm font-medium text-red-600 mb-1">Fehler:</p>
                    <ul className="text-sm text-red-600 space-y-1">
                      {syncResult.errors.map((error, index) => (
                        <li key={index}>• {error}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <div className="flex gap-2">
            <Button
              onClick={handleSync}
              disabled={isLoading || !steamId.trim()}
              className="flex-1"
              data-testid="button-start-sync"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Synchronisiere...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-2" />
                  Synchronisieren
                </>
              )}
            </Button>
            <Button
              variant="outline"
              onClick={() => setIsOpen(false)}
              disabled={isLoading}
              data-testid="button-cancel-sync"
            >
              Abbrechen
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}