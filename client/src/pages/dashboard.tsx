import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import GameDiscoveryWidget from "@/components/GameDiscoveryWidget";
import PlatformStatus from "@/components/platform-status";
import PlatformStatusAnimator from "@/components/platform-status-animator";
import OneClickPlatformWizard from "@/components/one-click-platform-wizard";
import GamingMilestoneStickers from "@/components/gaming-milestone-stickers";
import AnimatedGameTransitionStoryteller from "@/components/animated-game-transition-storyteller";
import SocialSharingHighlightReel from "@/components/social-sharing-highlight-reel";
import QuickMoodCheckin from "@/components/quick-mood-checkin";
import InteractiveMemoryLaneHeatmap from "@/components/interactive-memory-lane-heatmap";
import StatsOverview from "@/components/stats-overview";
import GamingMemories from "@/components/gaming-memories";
import ChartsSection from "@/components/charts-section";
import RecentActivity from "@/components/recent-activity";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import type { Platform, GameRating, Game, GamingSession } from "@shared/schema";

interface Stats {
  totalGames: number;
  totalPlaytime: number;
  totalAchievements: number;
  averageRating: number;
}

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

interface TopRatedGame {
  game_ratings: {
    rating: string;
  };
  games: {
    title: string;
    totalPlaytime: number;
  };
}

export default function Dashboard() {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { toast } = useToast();

  const { data: stats, refetch: refetchStats } = useQuery<Stats>({
    queryKey: ["/api/stats"],
  });

  const { data: platforms, refetch: refetchPlatforms } = useQuery<Platform[]>({
    queryKey: ["/api/platforms"],
  });

  const { data: memories, refetch: refetchMemories } = useQuery<Memory[]>({
    queryKey: ["/api/memories"],
  });

  const { data: topRated, refetch: refetchTopRated } = useQuery<TopRatedGame[]>({
    queryKey: ["/api/games/top-rated"],
  });

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        refetchStats(),
        refetchPlatforms(),
        refetchMemories(),
        refetchTopRated(),
      ]);
      toast({
        title: "Daten aktualisiert",
        description: "Gaming-Statistiken wurden erfolgreich synchronisiert.",
      });
    } catch (error) {
      toast({
        title: "Fehler beim Aktualisieren",
        description: "Einige Daten konnten nicht synchronisiert werden.",
        variant: "destructive",
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className="flex h-screen bg-[var(--deep-dark)] text-[var(--steam-light)]">
      <Sidebar />
      
      <main className="flex-1 overflow-auto">
        {/* Header */}
        <header className="gaming-card border-b p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-white" data-testid="text-dashboard-title">
                Gaming Dashboard
              </h2>
              <p className="text-[var(--steam-light)] mt-1" data-testid="text-dashboard-subtitle">
                Übersicht deiner Gaming-Aktivitäten
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <OneClickPlatformWizard />
              <Button
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="bg-[var(--steam-blue)] hover:bg-[var(--steam-blue)]/80 text-white"
                data-testid="button-refresh"
              >
                <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                {isRefreshing ? 'Lädt...' : 'Aktualisieren'}
              </Button>
              <div className="flex items-center space-x-2 text-sm">
                <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" data-testid="status-sync-indicator"></div>
                <span className="text-[var(--steam-light)]" data-testid="text-last-sync">
                  Letzte Sync: vor 5 min
                </span>
              </div>
            </div>
          </div>
        </header>

        <div className="p-6 space-y-6">
          {/* Interactive Platform Status */}
          <PlatformStatusAnimator />
          
          <StatsOverview stats={stats} />
          
          {/* Social Sharing Highlight Reel */}
          <SocialSharingHighlightReel />

          {/* Quick Mood Check-in */}
          <QuickMoodCheckin />

          {/* Interactive Memory Lane Heat Map */}
          <InteractiveMemoryLaneHeatmap />

          {/* Gaming Storyteller */}
          <AnimatedGameTransitionStoryteller />
          
          {/* Milestone Stickers */}
          <GamingMilestoneStickers />

          {/* Game Discovery and Memories Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1">
              <GameDiscoveryWidget />
            </div>
            <div className="lg:col-span-2">
              <GamingMemories memories={memories} />
            </div>
          </div>
          
          <ChartsSection />
          <RecentActivity topRated={topRated} />
        </div>
      </main>
    </div>
  );
}
