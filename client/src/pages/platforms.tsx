import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import Sidebar from "@/components/sidebar";
import PlatformStatus from "@/components/platform-status";
import PlatformStatusAnimator from "@/components/platform-status-animator";
import OneClickPlatformWizard from "@/components/one-click-platform-wizard";
import IGDBEnrichment from "@/components/igdb-enrichment";
import { Platform, Game } from "@shared/schema";

export default function Platforms() {
  const [location] = useLocation();
  const { toast } = useToast();
  
  const { data: platforms, isLoading: platformsLoading } = useQuery<Platform[]>({
    queryKey: ["/api/platforms"],
  });

  const { data: games, isLoading: gamesLoading } = useQuery<Game[]>({
    queryKey: ["/api/games"],
  });

  const isLoading = platformsLoading || gamesLoading;

  // Handle URL parameters for connection results
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const error = urlParams.get('error');
    const success = urlParams.get('success');

    if (error) {
      let title = "Verbindung fehlgeschlagen";
      let description = "Ein Fehler ist aufgetreten.";

      switch (error) {
        case 'ea_api_not_available':
          title = "EA/Origin API nicht verfügbar";
          description = "EA bietet derzeit keine öffentliche API für Gaming-Statistiken an. Die Integration ist für zukünftige Verfügbarkeit vorbereitet.";
          break;
        case 'ea_oauth_failed':
          title = "EA OAuth fehlgeschlagen";
          description = "Die Authentifizierung mit EA ist fehlgeschlagen.";
          break;
        case 'ea_oauth_denied':
          title = "EA Berechtigung verweigert";
          description = "Du hast die Berechtigung für EA verweigert.";
          break;
        case 'ea_connection_failed':
          title = "EA Verbindung fehlgeschlagen";
          description = "Die Verbindung zu EA konnte nicht hergestellt werden.";
          break;
        case 'xbox_api_not_available':
          title = "Xbox API nicht konfiguriert";
          description = "Xbox Live API-Zugangsdaten fehlen. Bitte konfiguriere deine Microsoft Azure Anwendung.";
          break;
        case 'xbox_oauth_failed':
          title = "Xbox OAuth fehlgeschlagen";
          description = "Die Authentifizierung mit Xbox Live ist fehlgeschlagen.";
          break;
        case 'xbox_oauth_denied':
          title = "Xbox Berechtigung verweigert";
          description = "Du hast die Berechtigung für Xbox Live verweigert.";
          break;
        case 'xbox_connection_failed':
          title = "Xbox Verbindung fehlgeschlagen";
          description = "Die Verbindung zu Xbox Live konnte nicht hergestellt werden.";
          break;
      }

      toast({
        title,
        description,
        variant: "destructive",
      });

      // Clean URL
      window.history.replaceState({}, '', '/platforms');
    }

    if (success) {
      let description = "Die Plattform wurde erfolgreich verbunden.";
      
      if (success === 'ea_connected') {
        description = "EA/Origin wurde erfolgreich verbunden und Daten werden synchronisiert.";
      } else if (success === 'xbox_connected') {
        description = "Xbox Live wurde erfolgreich verbunden und Daten werden synchronisiert.";
      }

      toast({
        title: "Verbindung erfolgreich",
        description,
      });

      // Clean URL
      window.history.replaceState({}, '', '/platforms');
    }
  }, [toast]);

  return (
    <div className="min-h-screen bg-[var(--deep-dark)] flex">
      <Sidebar />
      <main className="flex-1 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2" data-testid="text-page-title">
              Gaming-Plattformen
            </h1>
            <p className="text-[var(--steam-light)] opacity-75" data-testid="text-page-description">
              Verwalte deine Gaming-Plattform-Verbindungen und synchronisiere deine Spieldaten
            </p>
          </div>

          {/* Interactive Platform Status Animator */}
          <div className="mb-8">
            <PlatformStatusAnimator />
          </div>

          {/* One-Click Platform Wizard */}
          <div className="mb-8 text-center">
            <OneClickPlatformWizard />
          </div>

          {isLoading ? (
            <div className="gaming-card p-8 text-center">
              <div className="animate-spin w-8 h-8 border-4 border-[var(--steam-blue)] border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-[var(--steam-light)]">Lade Plattformen...</p>
            </div>
          ) : (
            <PlatformStatus platforms={platforms} />
          )}

          {platforms && platforms.length > 0 && (
            <div className="mt-8">
              <h2 className="text-xl font-semibold text-white mb-4">
                Verbundene Plattformen
              </h2>
              <div className="gaming-card p-6">
                <div className="grid gap-4">
                  {platforms.map((platform) => (
                    <div
                      key={platform.id}
                      className="flex items-center justify-between p-4 bg-[var(--deep-dark)] rounded-lg"
                    >
                      <div>
                        <h3 className="text-white font-medium">{platform.name}</h3>
                        <p className="text-[var(--steam-light)] text-sm opacity-75">
                          {platform.isConnected ? "Verbunden" : "Nicht verbunden"} • 
                          {games ? `${games.filter(g => g.platformId === platform.id).length} Spiele` : "0 Spiele"} • 
                          {platform.lastSync 
                            ? ` Letzte Sync: ${new Date(platform.lastSync).toLocaleDateString('de-DE')}`
                            : " Noch nicht synchronisiert"}
                        </p>
                      </div>
                      <div className={`w-3 h-3 rounded-full ${
                        platform.isConnected ? "bg-green-500" : "bg-red-500"
                      }`} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* IGDB Data Enrichment */}
          {games && games.length > 0 && (
            <IGDBEnrichment games={games} />
          )}

        </div>
      </main>
    </div>
  );
}