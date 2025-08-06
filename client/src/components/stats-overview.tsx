import { Gamepad2, Clock, Trophy, Star } from "lucide-react";

interface StatsOverviewProps {
  stats?: {
    totalGames: number;
    totalPlaytime: number;
    totalAchievements: number;
    averageRating: number;
  };
}

export default function StatsOverview({ stats }: StatsOverviewProps) {
  const formatPlaytime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    return `${hours.toLocaleString()}h`;
  };

  const statCards = [
    {
      label: "Gesamte Spiele",
      value: stats?.totalGames?.toLocaleString() || "0",
      change: "+23",
      changeLabel: "diese Woche",
      icon: Gamepad2,
      bgColor: "bg-[var(--steam-blue)] bg-opacity-20",
      iconColor: "text-[var(--steam-blue)]",
    },
    {
      label: "Spielzeit Total",
      value: stats ? formatPlaytime(stats.totalPlaytime) : "0h",
      change: "+12h",
      changeLabel: "diese Woche",
      icon: Clock,
      bgColor: "bg-[var(--gaming-green)] bg-opacity-20",
      iconColor: "text-[var(--gaming-green)]",
    },
    {
      label: "Achievements",
      value: stats?.totalAchievements?.toLocaleString() || "0",
      change: "+47",
      changeLabel: "diese Woche",
      icon: Trophy,
      bgColor: "bg-yellow-500 bg-opacity-20",
      iconColor: "text-yellow-500",
    },
    {
      label: "Durchschnittsbewertung",
      value: stats ? `${stats.averageRating}/5` : "0/5",
      change: "+0.2",
      changeLabel: "diese Woche",
      icon: Star,
      bgColor: "bg-purple-500 bg-opacity-20",
      iconColor: "text-purple-500",
    },
  ];

  return (
    <section>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card, index) => (
          <div key={index} className="gaming-card p-6" data-testid={`card-stat-${index}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[var(--steam-light)] opacity-75 text-sm" data-testid={`text-stat-label-${index}`}>
                  {card.label}
                </p>
                <p className="text-2xl font-bold text-white" data-testid={`text-stat-value-${index}`}>
                  {card.value}
                </p>
              </div>
              <div className={`w-12 h-12 ${card.bgColor} rounded-lg flex items-center justify-center`}>
                <card.icon className={`${card.iconColor} text-xl`} />
              </div>
            </div>
            <div className="mt-3 flex items-center text-sm">
              <span className="text-green-500" data-testid={`text-stat-change-${index}`}>
                ↗ {card.change}
              </span>
              <span className="text-[var(--steam-light)] opacity-75 ml-2" data-testid={`text-stat-change-label-${index}`}>
                {card.changeLabel}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
