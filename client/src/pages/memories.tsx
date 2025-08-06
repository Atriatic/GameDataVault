import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import GamingMemories from "@/components/gaming-memories";

export default function Memories() {
  const { data: memories, isLoading } = useQuery({
    queryKey: ["/api/memories"],
  });

  return (
    <div className="min-h-screen bg-[var(--deep-dark)] flex">
      <Sidebar />
      <main className="flex-1 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2" data-testid="text-page-title">
              Gaming-Erinnerungen
            </h1>
            <p className="text-[var(--steam-light)] opacity-75" data-testid="text-page-description">
              Heute vor X Jahren - Entdecke deine Gaming-Geschichte
            </p>
          </div>

          {isLoading ? (
            <div className="gaming-card p-8 text-center">
              <div className="animate-spin w-8 h-8 border-4 border-[var(--steam-blue)] border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-[var(--steam-light)]">Lade Erinnerungen...</p>
            </div>
          ) : (
            <div className="space-y-6">
              <GamingMemories memories={memories} />
              
              {(!memories || memories.length === 0) && (
                <div className="gaming-card p-8 text-center">
                  <div className="text-4xl mb-4">🎮</div>
                  <h3 className="text-white font-semibold mb-2">Noch keine Erinnerungen</h3>
                  <p className="text-[var(--steam-light)] opacity-75 mb-4">
                    Verbinde deine Gaming-Plattformen und synchronisiere deine Daten, um Erinnerungen zu sammeln.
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