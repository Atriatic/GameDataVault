import Sidebar from "@/components/sidebar";
import QuickMoodCheckin from "@/components/quick-mood-checkin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function MoodAnalytics() {
  return (
    <div className="min-h-screen bg-[var(--deep-dark)] flex">
      <Sidebar />
      <main className="flex-1 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2" data-testid="text-page-title">
              Mood Analytics
            </h1>
            <p className="text-[var(--steam-light)] opacity-75" data-testid="text-page-description">
              Verstehe deine Gaming-Stimmungen und deren Einfluss auf dein Spielerlebnis
            </p>
          </div>

          <div className="space-y-8">
            {/* Quick Mood Check-in */}
            <QuickMoodCheckin />
            
            {/* Placeholder for future mood analytics features */}
            <Card className="gaming-card border-[var(--steam-medium)]">
              <CardHeader>
                <CardTitle className="text-white">Erweiterte Mood Analytics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <div className="text-6xl mb-4">🧠</div>
                  <h3 className="text-xl font-semibold text-white mb-2">
                    Erweiterte Mood-Tracking Features kommen bald
                  </h3>
                  <p className="text-[var(--steam-light)] max-w-md mx-auto">
                    Wir arbeiten an erweiterten Mood-Tracking Features, Korrelationsanalysen mit Gaming-Mustern 
                    und personalisierten Insights, um deine Gaming-Psychologie besser zu verstehen.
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