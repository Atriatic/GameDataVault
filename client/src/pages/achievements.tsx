import { useQuery } from "@tanstack/react-query";
import { Clock, Trophy, Calendar, Play } from "lucide-react";
import { format, parseISO, isSameMonth, isSameYear } from "date-fns";
import { de } from "date-fns/locale";
import { Button } from "@/components/ui/button";

interface Achievement {
  id: string;
  name: string;
  description: string;
  unlockedAt: string;
  game: {
    id: string;
    title: string;
    coverImage: string;
  };
}

export default function Achievements() {
  const { data: achievements, isLoading } = useQuery<Achievement[]>({
    queryKey: ["/api/achievements"],
  });

  const { data: timeline, isLoading: timelineLoading } = useQuery<any[]>({
    queryKey: ["/api/achievements/timeline"],
  });

  const handleSyncAchievements = async () => {
    try {
      const response = await fetch("/api/achievements/sync", {
        method: "POST",
      });
      
      if (response.ok) {
        const result = await response.json();
        console.log("Achievement sync completed:", result);
        // Refresh data
        window.location.reload();
      }
    } catch (error) {
      console.error("Achievement sync failed:", error);
    }
  };

  if (isLoading || timelineLoading) {
    return (
      <div className="min-h-screen bg-[var(--steam-dark)] text-white p-6">
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-700 rounded w-1/3 mb-8"></div>
            <div className="space-y-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="gaming-card p-6">
                  <div className="h-6 bg-gray-700 rounded w-3/4 mb-2"></div>
                  <div className="h-4 bg-gray-700 rounded w-1/2"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const totalAchievements = achievements?.length || 0;
  const gamesWithAchievements = new Set(achievements?.map(a => a.game.id) || []).size;

  return (
    <div className="min-h-screen bg-[var(--steam-dark)] text-white">
      <main className="max-w-6xl mx-auto p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Achievement Timeline</h1>
            <p className="text-[var(--steam-light)]">
              {totalAchievements} Achievements aus {gamesWithAchievements} Spielen
            </p>
          </div>
          
          <Button
            onClick={handleSyncAchievements}
            className="bg-[var(--steam-blue)] hover:bg-blue-600"
            data-testid="button-sync-achievements"
          >
            <Trophy className="w-4 h-4 mr-2" />
            Achievement-Timestamps sammeln
          </Button>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="gaming-card p-6">
            <div className="flex items-center space-x-3">
              <Trophy className="w-8 h-8 text-yellow-400" />
              <div>
                <p className="text-2xl font-bold">{totalAchievements}</p>
                <p className="text-[var(--steam-light)]">Gesammelte Achievements</p>
              </div>
            </div>
          </div>
          
          <div className="gaming-card p-6">
            <div className="flex items-center space-x-3">
              <Play className="w-8 h-8 text-[var(--steam-blue)]" />
              <div>
                <p className="text-2xl font-bold">{gamesWithAchievements}</p>
                <p className="text-[var(--steam-light)]">Spiele mit Achievements</p>
              </div>
            </div>
          </div>
          
          <div className="gaming-card p-6">
            <div className="flex items-center space-x-3">
              <Calendar className="w-8 h-8 text-green-400" />
              <div>
                <p className="text-2xl font-bold">{timeline?.length || 0}</p>
                <p className="text-[var(--steam-light)]">Tage mit Achievements</p>
              </div>
            </div>
          </div>
        </div>

        {/* Achievement Timeline */}
        {timeline && timeline.length > 0 ? (
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold mb-4">🏆 Chronologische Achievement-Timeline</h2>
            
            {timeline.map((day, index) => {
              const date = parseISO(day.date);
              const isThisYear = isSameYear(date, new Date());
              const isThisMonth = isSameMonth(date, new Date());
              
              return (
                <div key={day.date} className="gaming-card p-6">
                  <div className="flex items-center space-x-3 mb-4">
                    <Clock className="w-5 h-5 text-[var(--steam-blue)]" />
                    <div>
                      <h3 className="text-lg font-semibold">
                        {format(date, "EEEE, d. MMMM yyyy", { locale: de })}
                      </h3>
                      <p className="text-[var(--steam-light)]">
                        {day.count} Achievement{day.count > 1 ? 's' : ''} freigeschaltet
                        {isThisMonth && isThisYear && (
                          <span className="text-green-400 ml-2">• Diesen Monat</span>
                        )}
                      </p>
                    </div>
                  </div>
                  
                  <div className="grid gap-4">
                    {day.achievements.map((achievement: Achievement) => (
                      <div key={achievement.id} className="flex items-center space-x-4 p-4 bg-black/20 rounded-lg border border-[var(--steam-blue)]/20">
                        <div className="w-12 h-12 bg-gray-600 rounded-lg flex items-center justify-center">
                          {achievement.game.coverImage ? (
                            <img 
                              src={achievement.game.coverImage} 
                              alt={achievement.game.title}
                              className="w-full h-full object-cover rounded-lg"
                            />
                          ) : (
                            <Trophy className="w-6 h-6 text-yellow-400" />
                          )}
                        </div>
                        
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-1">
                            <h4 className="font-semibold text-white">{achievement.name}</h4>
                            <span className="text-xs bg-[var(--steam-blue)]/20 text-[var(--steam-blue)] px-2 py-1 rounded-full">
                              {achievement.game.title}
                            </span>
                          </div>
                          <p className="text-[var(--steam-light)] text-sm">
                            {achievement.description}
                          </p>
                          <p className="text-xs text-gray-400 mt-1">
                            Freigeschaltet am {format(parseISO(achievement.unlockedAt), "d.M.yyyy 'um' HH:mm", { locale: de })}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="gaming-card p-8 text-center">
            <Trophy className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">Keine Achievement-Timestamps verfügbar</h3>
            <p className="text-[var(--steam-light)] mb-4">
              Sammle deine Achievement-Timestamps von Steam und Battle.net um eine detaillierte Timeline zu sehen.
            </p>
            <Button
              onClick={handleSyncAchievements}
              className="bg-[var(--steam-blue)] hover:bg-blue-600"
              data-testid="button-sync-achievements-empty"
            >
              <Trophy className="w-4 h-4 mr-2" />
              Jetzt Achievement-Timestamps sammeln
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}