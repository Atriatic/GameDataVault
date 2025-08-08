import { Gamepad2, BarChart3, Clock, Star, TrendingUp, User, Sparkles, Brain, History, Award } from "lucide-react";
import { Link, useLocation } from "wouter";

export default function Sidebar() {
  const [location] = useLocation();
  
  const navItems = [
    { icon: BarChart3, label: "Dashboard", path: "/", active: location === "/" },
    { icon: Gamepad2, label: "Spiele & Bewertungen", path: "/games", active: location === "/games" || location === "/ratings" },
    { icon: Gamepad2, label: "Plattformen", path: "/platforms", active: location === "/platforms" },
    { icon: Gamepad2, label: "Xbox Token Test", path: "/xbox-test", active: location === "/xbox-test" },
    { icon: Clock, label: "Erinnerungen", path: "/memories", active: location === "/memories" },
    { icon: TrendingUp, label: "Statistiken", path: "/stats", active: location === "/stats" },
    { icon: Sparkles, label: "Empfehlungen", path: "/recommendations", active: location === "/recommendations" },
    { icon: Brain, label: "Mood Analytics", path: "/mood", active: location === "/mood" },
    { icon: History, label: "Memory Lane", path: "/memory-lane", active: location === "/memory-lane" },
    { icon: Award, label: "Milestones", path: "/milestones", active: location === "/milestones" },
  ];

  return (
    <aside className="w-64 bg-[var(--steam-dark)] border-r border-[var(--steam-medium)] flex flex-col">
      <div className="p-6">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 steam-gradient rounded-lg flex items-center justify-center">
            <Gamepad2 className="text-[var(--deep-dark)] text-xl" data-testid="icon-logo" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white" data-testid="text-app-name">
              GameStats
            </h1>
            <p className="text-sm text-[var(--steam-light)] opacity-75" data-testid="text-app-subtitle">
              Gaming Analytics
            </p>
          </div>
        </div>
      </div>
      
      <nav className="flex-1 px-4">
        <ul className="space-y-2">
          {navItems.map((item, index) => (
            <li key={index}>
              <Link
                href={item.path}
                className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                  item.active
                    ? "bg-[var(--steam-blue)] bg-opacity-30 text-black font-semibold border-l-4 border-[var(--steam-blue)]"
                    : "text-[var(--steam-light)] hover:bg-[var(--steam-medium)] hover:text-white"
                }`}
                data-testid={`link-nav-${item.label.toLowerCase()}`}
              >
                <item.icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      
      <div className="p-4 border-t border-[var(--steam-medium)]">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gray-400 rounded-full flex items-center justify-center">
            <User className="w-6 h-6 text-gray-600" data-testid="icon-user-avatar" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-white" data-testid="text-username">
              Demo User
            </p>
            <p className="text-xs text-[var(--steam-light)] opacity-75" data-testid="text-user-level">
              Level 42 Gamer
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
