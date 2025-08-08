import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Dashboard from "@/pages/dashboard";
import GamesAndRatings from "@/pages/games-ratings";
import Platforms from "@/pages/platforms";
import Memories from "@/pages/memories";
import Stats from "@/pages/enhanced-stats";
import Achievements from "@/pages/achievements";
import Recommendations from "@/pages/recommendations";
import MoodAnalytics from "@/pages/mood-analytics-simple";
import MemoryLane from "@/pages/memory-lane-simple";
import Milestones from "@/pages/milestones";
import XboxTokenTest from "@/pages/xbox-token-test";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/games" component={GamesAndRatings} />
      <Route path="/ratings" component={GamesAndRatings} />
      <Route path="/platforms" component={Platforms} />
      <Route path="/memories" component={Memories} />
      <Route path="/stats" component={Stats} />
      <Route path="/achievements" component={Achievements} />
      <Route path="/recommendations" component={Recommendations} />
      <Route path="/mood" component={MoodAnalytics} />
      <Route path="/memory-lane" component={MemoryLane} />
      <Route path="/milestones" component={Milestones} />
      <Route path="/xbox-test" component={XboxTokenTest} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
