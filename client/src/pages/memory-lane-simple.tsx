import Sidebar from "@/components/sidebar";
import InteractiveMemoryLaneHeatmap from "@/components/interactive-memory-lane-heatmap";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function MemoryLane() {
  return (
    <div className="min-h-screen bg-[var(--deep-dark)] flex">
      <Sidebar />
      <main className="flex-1 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2" data-testid="text-page-title">
              Memory Lane
            </h1>
            <p className="text-[var(--steam-light)] opacity-75" data-testid="text-page-description">
              Reise durch deine Gaming-Geschichte und entdecke Muster in deiner Gaming-Reise
            </p>
          </div>

          <div className="space-y-8">
            {/* Interactive Memory Lane Heat Map */}
            <InteractiveMemoryLaneHeatmap />
            
            {/* Placeholder for additional memory lane features */}
            <Card className="gaming-card border-[var(--steam-medium)]">
              <CardHeader>
                <CardTitle className="text-white">Weitere Memory Lane Features</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <div className="text-6xl mb-4">📅</div>
                  <h3 className="text-xl font-semibold text-white mb-2">
                    Weitere zeitbasierte Analysen kommen bald
                  </h3>
                  <p className="text-[var(--steam-light)] max-w-md mx-auto">
                    Weitere zeitbasierte Analysen und Gaming-Erinnerungen kommen bald...
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}