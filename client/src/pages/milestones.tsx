import Sidebar from "@/components/sidebar";
import GamingMilestoneStickers from "@/components/gaming-milestone-stickers";
import AnimatedGameTransitionStoryteller from "@/components/animated-game-transition-storyteller";
import SocialSharingHighlightReel from "@/components/social-sharing-highlight-reel";

export default function Milestones() {
  return (
    <div className="min-h-screen bg-[var(--deep-dark)] flex">
      <Sidebar />
      <main className="flex-1 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2" data-testid="text-page-title">
              Gaming Milestones & Geschichten
            </h1>
            <p className="text-[var(--steam-light)] opacity-75" data-testid="text-page-description">
              Erstelle cinematische Highlight Reels, erlebe personalisierte Gaming-Geschichten und sammle Milestone-Sticker
            </p>
          </div>

          <div className="space-y-8">
            {/* Social Sharing Highlight Reel */}
            <SocialSharingHighlightReel />

            {/* Animated Game Storyteller */}
            <AnimatedGameTransitionStoryteller />
            
            {/* Gaming Milestone Stickers */}
            <GamingMilestoneStickers />
          </div>
        </div>
      </main>
    </div>
  );
}