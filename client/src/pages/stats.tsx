import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import StatsOverview from "@/components/stats-overview";
import ChartsSection from "@/components/charts-section";

export default function Stats() {
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/stats"],
  });

  const { data: games, isLoading: gamesLoading } = useQuery({
    queryKey: ["/api/games"],
  });

  const { data: platforms, isLoading: platformsLoading } = useQuery({
    queryKey: ["/api/platforms"],
  });

  const isLoading = statsLoading || gamesLoading || platformsLoading;

  return (
    <div className="min-h-screen bg-[var(--deep-dark)] flex">
      <Sidebar />
      <main className="flex-1 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2" data-testid="text-page-title">
              Gaming-Statistiken
            </h1>
            <p className="text-[var(--steam-light)] opacity-75" data-testid="text-page-description">
              Detaillierte Einblicke in deine Gaming-Aktivitäten
            </p>
          </div>

          {isLoading ? (
            <div className="gaming-card p-8 text-center">
              <div className="animate-spin w-8 h-8 border-4 border-[var(--steam-blue)] border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-[var(--steam-light)]">Lade Statistiken...</p>
            </div>
          ) : (
            <div className="space-y-8">
              <StatsOverview stats={stats} />
              
              {games && games.length > 0 && (
                <ChartsSection games={games} />
              )}

              {/* Plattform-spezifische Statistiken */}
              {platforms && platforms.length > 0 && (
                <section>
                  <h2 className="text-xl font-semibold text-white mb-4">
                    Plattform-Statistiken
                  </h2>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {platforms.map((platform) => (
                      <div key={platform.id} className="gaming-card p-6">
                        <h3 className="text-white font-semibold mb-4">{platform.name}</h3>
                        <div className="space-y-3">
                          <div className="flex justify-between">
                            <span className="text-[var(--steam-light)]">Status:</span>
                            <span className={`font-medium ${
                              platform.isConnected ? "text-green-400" : "text-red-400"
                            }`}>
                              {platform.isConnected ? "Verbunden" : "Getrennt"}
                            </span>
                          </div>
                          {platform.lastSync && (
                            <div className="flex justify-between">
                              <span className="text-[var(--steam-light)]">Letzte Sync:</span>
                              <span className="text-white">
                                {new Date(platform.lastSync).toLocaleDateString('de-DE')}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {(!stats || (stats.totalGames === "0" && stats.totalPlaytime === "0")) && (
                <div className="gaming-card p-8 text-center">
                  <div className="text-4xl mb-4">📊</div>
                  <h3 className="text-white font-semibold mb-2">Noch keine Statistiken verfügbar</h3>
                  <p className="text-[var(--steam-light)] opacity-75 mb-4">
                    Verbinde deine Gaming-Plattformen und synchronisiere deine Daten, um detaillierte Statistiken zu sehen.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}