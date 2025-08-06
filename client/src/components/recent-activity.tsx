import { Button } from "@/components/ui/button";
import StarRating from "@/components/ui/star-rating";

interface TopRatedGame {
  game_ratings: {
    rating: string;
  };
  games: {
    title: string;
    totalPlaytime: number;
  };
}

interface RecentActivityProps {
  topRated?: TopRatedGame[];
}

export default function RecentActivity({ topRated }: RecentActivityProps) {
  const formatPlaytime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    return `${hours}h gespielt`;
  };

  const recentActivities = [
    {
      type: "gaming",
      description: "Hades gespielt für 2h 30m",
      time: "vor 3 Stunden • Steam",
      color: "bg-green-500"
    },
    {
      type: "achievement",
      description: "Achievement \"Master of Arms\" erhalten",
      time: "vor 5 Stunden • Xbox",
      color: "bg-yellow-500"
    },
    {
      type: "rating",
      description: "Breath of the Wild mit 5 Sternen bewertet",
      time: "vor 1 Tag • Nintendo",
      color: "bg-blue-500"
    }
  ];

  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Recent Activity */}
      <div className="gaming-card p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-white" data-testid="text-recent-activity-title">
            Letzte Aktivitäten
          </h3>
          <Button variant="ghost" size="sm" className="text-[var(--steam-blue)] hover:text-white" data-testid="button-view-all-activities">
            Alle anzeigen
          </Button>
        </div>

        <div className="space-y-4">
          {recentActivities.map((activity, index) => (
            <div key={index} className="flex items-center space-x-3 p-3 bg-[var(--deep-dark)] rounded-lg" data-testid={`item-activity-${index}`}>
              <div className={`w-3 h-3 ${activity.color} rounded-full`} data-testid={`indicator-activity-${index}`} />
              <div className="flex-1">
                <p className="text-white text-sm font-medium" data-testid={`text-activity-description-${index}`}>
                  {activity.description}
                </p>
                <p className="text-[var(--steam-light)] opacity-75 text-xs" data-testid={`text-activity-time-${index}`}>
                  {activity.time}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Top Rated Games */}
      <div className="gaming-card p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-white" data-testid="text-top-rated-title">
            Am besten bewertete Spiele
          </h3>
          <Button variant="ghost" size="sm" className="text-[var(--steam-blue)] hover:text-white" data-testid="button-view-all-ratings">
            Alle Bewertungen
          </Button>
        </div>

        <div className="space-y-4">
          {topRated && topRated.length > 0 ? (
            topRated.slice(0, 3).map((game, index) => {
              // Sichere Zugriffe auf game-Properties
              const gameTitle = game.title || game.games?.title || 'Unbekanntes Spiel';
              const totalPlaytime = game.totalPlaytime || game.games?.totalPlaytime || 0;
              const rating = game.rating?.rating || parseFloat(game.game_ratings?.rating || '0');
              
              return (
                <div key={index} className="flex items-center space-x-4" data-testid={`item-top-rated-${index}`}>
                  <div className="w-12 h-12 bg-gray-600 rounded-lg flex items-center justify-center">
                    <span className="text-2xl">🎮</span>
                  </div>
                  <div className="flex-1">
                    <h4 className="text-white font-medium text-sm" data-testid={`text-game-title-${index}`}>
                      {gameTitle}
                    </h4>
                    <div className="flex items-center space-x-2 mt-1">
                      <StarRating 
                        rating={rating} 
                        readonly 
                        size="sm"
                        data-testid={`rating-game-${index}`}
                      />
                      <span className="text-[var(--steam-light)] opacity-75 text-xs" data-testid={`text-game-playtime-${index}`}>
                        {formatPlaytime(totalPlaytime)}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-yellow-400" data-testid={`text-game-rating-${index}`}>
                      {rating.toFixed(1)}
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-4">
              <p className="text-[var(--steam-light)] opacity-75" data-testid="text-no-ratings">
                Noch keine Bewertungen vorhanden.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
