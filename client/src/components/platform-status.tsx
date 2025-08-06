import { Platform } from "@shared/schema";

interface PlatformStatusProps {
  platforms?: Platform[];
}

const platformConfigs = [
  { name: "Steam", icon: "🎮", color: "var(--steam-blue)", connected: true },
  { name: "Nintendo", icon: "🎮", color: "#ff6b35", connected: true },
  { name: "Xbox", icon: "🎮", color: "#107c10", connected: true },
  { name: "PlayStation", icon: "🎮", color: "#0070d1", connected: false, status: "Synchronisiert..." },
  { name: "Battle.net", icon: "🌐", color: "#ef4444", connected: false, status: "Fehler" },
  { name: "EA Origin", icon: "➕", color: "#9333ea", connected: false, status: "Nicht verbunden" },
];

export default function PlatformStatus({ platforms }: PlatformStatusProps) {
  return (
    <section>
      <h3 className="text-lg font-semibold text-white mb-4" data-testid="text-platforms-title">
        Plattform-Verbindungen
      </h3>
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {platformConfigs.map((platform, index) => (
          <div
            key={platform.name}
            className="gaming-card p-4 hover:border-[var(--steam-blue)] transition-colors cursor-pointer"
            style={{ "--hover-color": platform.color } as any}
            data-testid={`card-platform-${platform.name.toLowerCase()}`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-2xl" style={{ color: platform.color }}>
                {platform.icon}
              </span>
              <div
                className={`w-3 h-3 rounded-full ${
                  platform.connected
                    ? "bg-green-500"
                    : platform.status === "Synchronisiert..."
                    ? "bg-yellow-500"
                    : "bg-red-500"
                }`}
                data-testid={`status-platform-${platform.name.toLowerCase()}`}
              />
            </div>
            <h4 className="font-medium text-white" data-testid={`text-platform-name-${platform.name.toLowerCase()}`}>
              {platform.name}
            </h4>
            <p className="text-sm text-[var(--steam-light)] opacity-75" data-testid={`text-platform-status-${platform.name.toLowerCase()}`}>
              {platform.status || (platform.connected ? "Verbunden" : "Nicht verbunden")}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
