import { Calendar, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface Memory {
  gaming_sessions: {
    duration: number;
    achievementsEarned: number;
  };
  games: {
    title: string;
  };
  yearsAgo: number;
  date: string;
}

interface GamingMemoriesProps {
  memories?: Memory[];
}

export default function GamingMemories({ memories }: GamingMemoriesProps) {
  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('de-DE', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const getPlatformInfo = (title: string) => {
    // Simple platform detection based on common game titles
    if (title.includes('Zelda') || title.includes('Mario') || title.includes('Nintendo')) {
      return { name: 'Nintendo', color: 'bg-orange-500 bg-opacity-20 text-orange-400' };
    }
    return { name: 'Steam', color: 'bg-[var(--steam-blue)] bg-opacity-20 text-[var(--steam-blue)]' };
  };

  return (
    <section>
      <div className="gaming-card p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
              <Calendar className="text-white" data-testid="icon-calendar" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white" data-testid="text-memories-title">
                Heute vor...
              </h3>
              <p className="text-[var(--steam-light)] opacity-75" data-testid="text-memories-subtitle">
                Deine Gaming-Erinnerungen
              </p>
            </div>
          </div>
          <button className="text-[var(--steam-blue)] hover:text-white transition-colors" data-testid="button-memories-expand">
            <ExternalLink className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          {memories && memories.length > 0 ? (
            memories.slice(0, 3).map((memory, index) => {
              const platformInfo = getPlatformInfo(memory.games.title);
              
              return (
                <div
                  key={index}
                  className="flex items-center space-x-4 p-4 bg-[var(--deep-dark)] rounded-lg border border-[var(--steam-medium)]"
                  data-testid={`card-memory-${index}`}
                >
                  <div className="w-16 h-16 bg-gray-600 rounded-lg flex items-center justify-center">
                    <span className="text-2xl">🎮</span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <h4 className="font-medium text-white" data-testid={`text-memory-game-${index}`}>
                        {memory.games.title}
                      </h4>
                      <Badge className={`text-xs ${platformInfo.color} px-2 py-1 rounded-full`} data-testid={`badge-memory-platform-${index}`}>
                        {platformInfo.name}
                      </Badge>
                    </div>
                    <p className="text-sm text-[var(--steam-light)] opacity-75 mt-1" data-testid={`text-memory-description-${index}`}>
                      Vor {memory.yearsAgo} Jahr{memory.yearsAgo > 1 ? 'en' : ''} hast du {formatDuration(memory.gaming_sessions.duration)} gespielt
                    </p>
                    <div className="flex items-center space-x-4 mt-2 text-xs text-[var(--steam-light)] opacity-75">
                      <span data-testid={`text-memory-playtime-${index}`}>
                        🎮 {formatDuration(memory.gaming_sessions.duration)} gespielt
                      </span>
                      <span data-testid={`text-memory-achievements-${index}`}>
                        🏆 {memory.gaming_sessions.achievementsEarned} Achievements
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-white" data-testid={`text-memory-years-${index}`}>
                      {memory.yearsAgo} Jahr{memory.yearsAgo > 1 ? 'e' : ''}
                    </p>
                    <p className="text-xs text-[var(--steam-light)] opacity-75" data-testid={`text-memory-date-${index}`}>
                      {formatDate(memory.date)}
                    </p>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-8">
              <p className="text-[var(--steam-light)] opacity-75" data-testid="text-no-memories">
                Keine Gaming-Erinnerungen für heute gefunden.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
