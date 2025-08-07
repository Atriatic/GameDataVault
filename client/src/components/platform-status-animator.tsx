import { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { 
  Wifi, 
  WifiOff, 
  Loader2, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Gamepad2,
  Zap,
  Shield,
  Globe,
  Settings
} from "lucide-react";
import { Platform } from "@shared/schema";

interface PlatformStatusAnimatorProps {
  className?: string;
}

export default function PlatformStatusAnimator({ className = "" }: PlatformStatusAnimatorProps) {
  const [hoveredPlatform, setHoveredPlatform] = useState<string | null>(null);
  const [animationPhase, setAnimationPhase] = useState(0);

  const { data: platforms, isLoading } = useQuery<Platform[]>({
    queryKey: ["/api/platforms"],
    refetchInterval: 5000, // Refresh every 5 seconds for live status
  });

  // Animation cycle for disconnected platforms
  useEffect(() => {
    const interval = setInterval(() => {
      setAnimationPhase(prev => (prev + 1) % 4);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const getPlatformIcon = (platformName: string) => {
    const icons = {
      'Steam': '🎮',
      'Battle.net': '🌐',
      'Xbox': '🎮',
      'PlayStation': '🎮',
      'Nintendo': '🎮',
      'EA/Origin': '🔥',
      'GOG': '🎯',
      'Epic Games': '🛡️',
    };
    return icons[platformName as keyof typeof icons] || '🎮';
  };

  const getPlatformColor = (platform: Platform) => {
    if (platform.isConnected) {
      const colors = {
        'Steam': 'from-blue-500/20 to-blue-600/20 border-blue-500/30',
        'Battle.net': 'from-blue-400/20 to-indigo-500/20 border-blue-400/30',
        'Xbox': 'from-green-500/20 to-green-600/20 border-green-500/30',
        'PlayStation': 'from-blue-600/20 to-blue-800/20 border-blue-600/30',
        'Nintendo': 'from-red-500/20 to-red-600/20 border-red-500/30',
        'EA/Origin': 'from-orange-500/20 to-orange-600/20 border-orange-500/30',
      };
      return colors[platform.name as keyof typeof colors] || 'from-gray-500/20 to-gray-600/20 border-gray-500/30';
    }
    return 'from-gray-800/20 to-gray-900/20 border-gray-600/30';
  };

  const getStatusIcon = (platform: Platform) => {
    if (platform.isConnected) {
      return <CheckCircle className="w-4 h-4 text-green-400" />;
    }
    
    // Animated disconnected state
    const disconnectedStates = [
      <XCircle key="x" className="w-4 h-4 text-red-400" />,
      <WifiOff key="wifi" className="w-4 h-4 text-orange-400" />,
      <Clock key="clock" className="w-4 h-4 text-yellow-400" />,
      <Settings key="settings" className="w-4 h-4 text-blue-400" />,
    ];
    
    return disconnectedStates[animationPhase];
  };

  const getLastSyncStatus = (platform: Platform) => {
    if (!platform.lastSync) return "Nie synchronisiert";
    
    const lastSync = new Date(platform.lastSync);
    const now = new Date();
    const diffMinutes = Math.floor((now.getTime() - lastSync.getTime()) / (1000 * 60));
    
    if (diffMinutes < 1) return "Gerade eben";
    if (diffMinutes < 60) return `vor ${diffMinutes}m`;
    if (diffMinutes < 1440) return `vor ${Math.floor(diffMinutes / 60)}h`;
    return `vor ${Math.floor(diffMinutes / 1440)} Tagen`;
  };

  const connectedPlatforms = useMemo(() => 
    platforms?.filter(p => p.isConnected) || [], [platforms]
  );

  const disconnectedPlatforms = useMemo(() => 
    platforms?.filter(p => !p.isConnected) || [], [platforms]
  );

  if (isLoading) {
    return (
      <div className={`flex items-center justify-center p-4 ${className}`}>
        <Loader2 className="w-6 h-6 animate-spin text-[var(--steam-blue)]" />
        <span className="ml-2 text-[var(--steam-light)]">Lade Plattform-Status...</span>
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div className={`space-y-6 ${className}`} data-testid="platform-status-animator">
        {/* Connection Overview */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
              className="w-8 h-8 rounded-full bg-gradient-to-r from-[var(--steam-blue)] to-blue-400 flex items-center justify-center"
            >
              <Wifi className="w-4 h-4 text-white" />
            </motion.div>
            <div>
              <h3 className="text-lg font-semibold text-white">
                Plattform-Verbindungen
              </h3>
              <p className="text-sm text-[var(--steam-light)]">
                {connectedPlatforms.length} von {platforms?.length || 0} verbunden
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <Badge 
              variant="secondary" 
              className="bg-green-500/20 text-green-300 border-green-500/30"
            >
              <Zap className="w-3 h-3 mr-1" />
              {connectedPlatforms.length} Aktiv
            </Badge>
            {disconnectedPlatforms.length > 0 && (
              <Badge 
                variant="secondary" 
                className="bg-orange-500/20 text-orange-300 border-orange-500/30"
              >
                <Clock className="w-3 h-3 mr-1" />
                {disconnectedPlatforms.length} Wartend
              </Badge>
            )}
          </div>
        </div>

        {/* Connected Platforms */}
        {connectedPlatforms.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-[var(--steam-light)] flex items-center">
              <Shield className="w-4 h-4 mr-2 text-green-400" />
              Verbundene Plattformen
            </h4>
            
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence>
                {connectedPlatforms.map((platform, index) => (
                  <motion.div
                    key={platform.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ delay: index * 0.1 }}
                    whileHover={{ scale: 1.02 }}
                    className={`gaming-card p-4 bg-gradient-to-r ${getPlatformColor(platform)} cursor-pointer`}
                    onMouseEnter={() => setHoveredPlatform(platform.id)}
                    onMouseLeave={() => setHoveredPlatform(null)}
                    data-testid={`platform-connected-${platform.name.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <span className="text-2xl">{getPlatformIcon(platform.name)}</span>
                        <div>
                          <h5 className="font-medium text-white">{platform.name}</h5>
                          <p className="text-xs text-[var(--steam-light)]">
                            {getLastSyncStatus(platform)}
                          </p>
                        </div>
                      </div>
                      
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div className="flex items-center space-x-2">
                            {getStatusIcon(platform)}
                            <motion.div
                              animate={{ 
                                scale: hoveredPlatform === platform.id ? [1, 1.2, 1] : 1,
                                opacity: [0.5, 1, 0.5]
                              }}
                              transition={{ 
                                duration: 2, 
                                repeat: Infinity,
                                ease: "easeInOut"
                              }}
                              className="w-2 h-2 bg-green-400 rounded-full"
                            />
                          </div>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Verbunden und synchronisiert</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                    
                    {hoveredPlatform === platform.id && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        className="mt-3 pt-3 border-t border-white/10"
                      >
                        <div className="flex justify-between text-xs">
                          <span className="text-[var(--steam-light)]">
                            {platform.username || platform.steamId || "Verbunden"}
                          </span>
                          <motion.span
                            animate={{ opacity: [0.5, 1, 0.5] }}
                            transition={{ duration: 1.5, repeat: Infinity }}
                            className="text-green-400"
                          >
                            ● Live
                          </motion.span>
                        </div>
                      </motion.div>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        )}

        {/* Disconnected Platforms */}
        {disconnectedPlatforms.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-[var(--steam-light)] flex items-center">
              <Globe className="w-4 h-4 mr-2 text-orange-400" />
              Verfügbare Plattformen
            </h4>
            
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
              <AnimatePresence>
                {disconnectedPlatforms.map((platform, index) => (
                  <motion.div
                    key={platform.id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ delay: index * 0.05 }}
                    whileHover={{ scale: 1.05 }}
                    className={`gaming-card p-3 bg-gradient-to-r ${getPlatformColor(platform)} opacity-60 hover:opacity-100 transition-all duration-300 cursor-pointer`}
                    data-testid={`platform-disconnected-${platform.name.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="text-lg opacity-60">{getPlatformIcon(platform.name)}</span>
                        <div>
                          <h6 className="text-sm font-medium text-white opacity-80">
                            {platform.name}
                          </h6>
                        </div>
                      </div>
                      
                      <motion.div
                        animate={{ 
                          rotate: [0, 90, 180, 270, 360],
                          scale: [1, 1.1, 1]
                        }}
                        transition={{ 
                          duration: 3, 
                          repeat: Infinity,
                          ease: "easeInOut"
                        }}
                      >
                        {getStatusIcon(platform)}
                      </motion.div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        )}

        {/* Real-time Activity Indicator */}
        <motion.div
          animate={{ opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          className="flex items-center justify-center space-x-2 text-xs text-[var(--steam-light)]"
        >
          <motion.div
            animate={{ scale: [1, 1.5, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
            className="w-1 h-1 bg-[var(--steam-blue)] rounded-full"
          />
          <span>Live-Status wird überwacht</span>
          <motion.div
            animate={{ scale: [1, 1.5, 1] }}
            transition={{ duration: 1, repeat: Infinity, delay: 0.5 }}
            className="w-1 h-1 bg-[var(--steam-blue)] rounded-full"
          />
        </motion.div>
      </div>
    </TooltipProvider>
  );
}