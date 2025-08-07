import { Platform } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { SteamSyncButton } from "./steam-sync-button";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Plus, RefreshCw } from "lucide-react";
import PlatformConnectDialog from "./platform-connect-dialog";

interface PlatformStatusProps {
  platforms?: Platform[];
}

export default function PlatformStatus({ platforms }: PlatformStatusProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const syncMutation = useMutation({
    mutationFn: async (platformId: string) => {
      return await apiRequest(`/api/platforms/${platformId}/sync`, "POST");
    },
    onSuccess: (data: any) => {
      toast({
        title: "Synchronisation erfolgreich",
        description: data.message || "Plattform-Daten wurden synchronisiert.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/platforms"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/games"] });
      queryClient.invalidateQueries({ queryKey: ["/api/memories"] });
    },
    onError: (error: any) => {
      toast({
        title: "Synchronisation fehlgeschlagen",
        description: error.message || "Fehler beim Synchronisieren der Plattform-Daten.",
        variant: "destructive",
      });
    },
  });

  const platformConfigs = [
    { name: "Steam", icon: "🎮", color: "var(--steam-blue)", showConnect: true },
    { name: "Nintendo", icon: "🎮", color: "#ff6b35", showConnect: true },
    { name: "PlayStation", icon: "🎮", color: "#0070d1", showConnect: true },
    { name: "Battle.net", icon: "🌐", color: "#1f8ff0", showConnect: true },
    { name: "Xbox", icon: "🎮", color: "#107c10", showConnect: true },
    { name: "EA/Origin", icon: "🔥", color: "#ff6a00", showConnect: true },
  ];

  const getPlatformStatus = (configName: string) => {
    // Handle EA/Origin name variations
    const normalizedName = configName.toLowerCase();
    const platform = platforms?.find(p => {
      const platformName = p.name.toLowerCase();
      return platformName === normalizedName || 
             (normalizedName === "ea/origin" && platformName === "ea/origin") ||
             (normalizedName === "ea origin" && platformName === "ea/origin");
    });
    return platform;
  };

  const handleSync = (platformId: string) => {
    syncMutation.mutate(platformId);
  };
  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white" data-testid="text-platforms-title">
          Plattform-Verbindungen
        </h3>
        <PlatformConnectDialog>
          <Button
            variant="outline"
            size="sm"
            className="bg-transparent border-[var(--steam-medium)] text-[var(--steam-light)] hover:bg-[var(--steam-blue)] hover:text-white"
            data-testid="button-add-platform"
          >
            <Plus className="w-4 h-4 mr-2" />
            Plattform hinzufügen
          </Button>
        </PlatformConnectDialog>
      </div>
      
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {platformConfigs.map((config) => {
          const platform = getPlatformStatus(config.name);
          const isConnected = platform?.isConnected;
          const lastSync = platform?.lastSync;
          
          return (
            <div
              key={config.name}
              className="gaming-card p-4 relative group"
              data-testid={`card-platform-${config.name.toLowerCase()}`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-2xl" style={{ color: config.color }}>
                  {config.icon}
                </span>
                <div className="flex items-center space-x-2">
                  {platform && isConnected && (
                    <button
                      onClick={() => handleSync(platform.id)}
                      disabled={syncMutation.isPending}
                      className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-[var(--steam-blue)] hover:text-white"
                      data-testid={`button-sync-${config.name.toLowerCase()}`}
                    >
                      <RefreshCw className={`w-3 h-3 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
                    </button>
                  )}
                  <div
                    className={`w-3 h-3 rounded-full ${
                      isConnected
                        ? "bg-green-500"
                        : platform
                        ? "bg-yellow-500"
                        : "bg-red-500"
                    }`}
                    data-testid={`status-platform-${config.name.toLowerCase()}`}
                  />
                </div>
              </div>
              
              <h4 className="font-medium text-white mb-1" data-testid={`text-platform-name-${config.name.toLowerCase()}`}>
                {config.name}
              </h4>
              
              <p className="text-xs text-[var(--steam-light)] opacity-75" data-testid={`text-platform-status-${config.name.toLowerCase()}`}>
                {isConnected
                  ? `Verbunden${lastSync ? ` • ${new Date(lastSync).toLocaleDateString('de-DE')}` : ''}`
                  : platform
                  ? "Nicht synchronisiert"
                  : config.showConnect
                  ? "Nicht verbunden"
                  : "Bald verfügbar"}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
