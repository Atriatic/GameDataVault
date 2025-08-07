import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Dashboard from "@/pages/dashboard";
import Games from "@/pages/games";
import Platforms from "@/pages/platforms";
import Memories from "@/pages/memories";
import Ratings from "@/pages/ratings";
import Stats from "@/pages/enhanced-stats";
import Achievements from "@/pages/achievements";
import Recommendations from "@/pages/recommendations";
import MoodAnalytics from "@/pages/mood-analytics-simple";
import MemoryLane from "@/pages/memory-lane-simple";
import Milestones from "@/pages/milestones";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/games" component={Games} />
      <Route path="/platforms" component={Platforms} />
      <Route path="/memories" component={Memories} />
      <Route path="/ratings" component={Ratings} />
      <Route path="/stats" component={Stats} />
      <Route path="/achievements" component={Achievements} />
      <Route path="/recommendations" component={Recommendations} />
      <Route path="/mood" component={MoodAnalytics} />
      <Route path="/memory-lane" component={MemoryLane} />
      <Route path="/milestones" component={Milestones} />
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
