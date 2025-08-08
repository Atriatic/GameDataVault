import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import GamertagValidator from "@/components/gamertag-validator";
import { 
  Zap, 
  Gamepad2, 
  CheckCircle, 
  ArrowRight, 
  Wifi, 
  Shield, 
  Clock,
  Star,
  Globe,
  PlayCircle,
  Settings
} from "lucide-react";
import { Platform } from "@shared/schema";

interface OneClickPlatformWizardProps {
  children?: React.ReactNode;
}

interface PlatformOption {
  id: string;
  name: string;
  icon: string;
  description: string;
  difficulty: 'easy' | 'medium' | 'hard';
  method: 'oauth' | 'manual' | 'api';
  estimatedTime: string;
  features: string[];
  available: boolean;
  comingSoon?: boolean;
}

export default function OneClickPlatformWizard({ children }: OneClickPlatformWizardProps) {
  const [open, setOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformOption | null>(null);
  const [gamertag, setGamertag] = useState("");
  const [connectionProgress, setConnectionProgress] = useState(0);
  const [isConnecting, setIsConnecting] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: platforms } = useQuery<Platform[]>({
    queryKey: ["/api/platforms"],
  });

  const platformOptions: PlatformOption[] = [
    {
      id: 'xbox',
      name: 'Xbox Live',
      icon: '🎮',
      description: 'Microsoft Xbox Gaming-Plattform',
      difficulty: 'easy',
      method: 'oauth',
      estimatedTime: '1-2 Minuten',
      features: ['OAuth Login', 'Achievements', 'Gamertag', 'Game Library'],
      available: true
    },
    {
      id: 'steam',
      name: 'Steam',
      icon: '🎮',
      description: 'Valve Steam Gaming-Plattform',
      difficulty: 'easy',
      method: 'manual',
      estimatedTime: '30 Sekunden',
      features: ['Achievements', 'Playtime', 'Game Library'],
      available: true
    },
    {
      id: 'battlenet',
      name: 'Battle.net',
      icon: '🌐',
      description: 'Blizzard Entertainment Gaming-Plattform',
      difficulty: 'medium',
      method: 'oauth',
      estimatedTime: '1-2 Minuten',
      features: ['OAuth Login', 'Game Stats', 'Achievements'],
      available: true
    },
    {
      id: 'playstation',
      name: 'PlayStation Network',
      icon: '🎮',
      description: 'Sony PlayStation Gaming-Plattform',
      difficulty: 'easy',
      method: 'manual',
      estimatedTime: '30 Sekunden',
      features: ['PSN ID', 'Trophies', 'Game Library'],
      available: true
    },
    {
      id: 'nintendo',
      name: 'Nintendo Switch',
      icon: '🎮',
      description: 'Nintendo Gaming-Plattform',
      difficulty: 'easy',
      method: 'manual',
      estimatedTime: '30 Sekunden',
      features: ['Friend Code', 'Game Library'],
      available: true
    },
    {
      id: 'ea',
      name: 'EA/Origin',
      icon: '🔥',
      description: 'Electronic Arts Gaming-Plattform',
      difficulty: 'hard',
      method: 'api',
      estimatedTime: 'In Entwicklung',
      features: ['Game Library', 'Achievements'],
      available: false,
      comingSoon: true
    }
  ];

  const connectMutation = useMutation({
    mutationFn: async (data: { name: string; steamId?: string; username?: string }) => {
      return await apiRequest("POST", "/api/platforms", {
        name: data.name,
        isConnected: true,
        steamId: data.steamId,
        username: data.username,
      });
    },
    onSuccess: () => {
      setConnectionProgress(100);
      toast({
        title: "Plattform verbunden!",
        description: `${selectedPlatform?.name} wurde erfolgreich hinzugefügt.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/platforms"] });
      setTimeout(() => {
        setOpen(false);
        resetWizard();
      }, 1500);
    },
    onError: (error: any) => {
      toast({
        title: "Verbindung fehlgeschlagen",
        description: error.message || "Die Plattform konnte nicht verbunden werden.",
        variant: "destructive",
      });
      setIsConnecting(false);
      setConnectionProgress(0);
    },
  });

  const resetWizard = () => {
    setCurrentStep(0);
    setSelectedPlatform(null);
    setGamertag("");
    setConnectionProgress(0);
    setIsConnecting(false);
  };

  const handlePlatformSelect = (platform: PlatformOption) => {
    if (!platform.available) return;
    setSelectedPlatform(platform);
    setCurrentStep(1);
  };

  const handleConnect = async () => {
    if (!selectedPlatform) return;

    if (selectedPlatform.method === 'manual' && !gamertag.trim()) {
      toast({
        title: "Gamertag erforderlich",
        description: "Bitte gib deinen Gamertag/Username ein.",
        variant: "destructive",
      });
      return;
    }

    setIsConnecting(true);
    setCurrentStep(2);

    // Simulate connection progress
    const progressInterval = setInterval(() => {
      setConnectionProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return prev;
        }
        return prev + 10;
      });
    }, 200);

    if (selectedPlatform.method === 'oauth') {
      // OAuth flow
      let authUrl = '';
      if (selectedPlatform.id === 'battlenet') {
        authUrl = '/auth/battlenet';
      } else if (selectedPlatform.id === 'xbox') {
        authUrl = '/api/xbox/login';
      } else {
        authUrl = `/auth/${selectedPlatform.id}`;
      }
      clearInterval(progressInterval);
      
      // For Xbox, open in popup window
      if (selectedPlatform.id === 'xbox') {
        const popup = window.open(authUrl, 'xbox-auth', 'width=600,height=700,scrollbars=yes,resizable=yes');
        
        // Listen for message from popup
        const messageHandler = (event: MessageEvent) => {
          if (event.data.type === 'XBOX_AUTH_SUCCESS') {
            connectMutation.mutate({
              name: event.data.data.name,
              username: event.data.data.username,
            });
            window.removeEventListener('message', messageHandler);
            popup?.close();
          }
        };
        window.addEventListener('message', messageHandler);
        
        // Handle popup closed manually
        const checkClosed = setInterval(() => {
          if (popup?.closed) {
            clearInterval(checkClosed);
            window.removeEventListener('message', messageHandler);
            setIsConnecting(false);
            setConnectionProgress(0);
            toast({
              title: "Verbindung abgebrochen",
              description: "Die Xbox-Authentifizierung wurde abgebrochen.",
              variant: "destructive",
            });
          }
        }, 1000);
      } else {
        window.location.href = authUrl;
      }
      return;
    }

    // Manual connection
    setTimeout(() => {
      clearInterval(progressInterval);
      connectMutation.mutate({
        name: selectedPlatform.name,
        steamId: selectedPlatform.id === 'steam' ? gamertag : undefined,
        username: selectedPlatform.id !== 'steam' ? gamertag : undefined,
      });
    }, 2000);
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'text-green-400 bg-green-500/20 border-green-500/30';
      case 'medium': return 'text-orange-400 bg-orange-500/20 border-orange-500/30';
      case 'hard': return 'text-red-400 bg-red-500/20 border-red-500/30';
      default: return 'text-gray-400 bg-gray-500/20 border-gray-500/30';
    }
  };

  const getDifficultyIcon = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return <Star className="w-3 h-3" />;
      case 'medium': return <Clock className="w-3 h-3" />;
      case 'hard': return <Settings className="w-3 h-3" />;
      default: return <Globe className="w-3 h-3" />;
    }
  };

  const isAlreadyConnected = (platformId: string) => {
    return platforms?.some(p => p.name.toLowerCase().includes(platformId));
  };

  const steps = [
    "Plattform auswählen",
    "Verbindung einrichten", 
    "Verbindung herstellen"
  ];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children || (
          <Button 
            className="bg-gradient-to-r from-[var(--steam-blue)] to-blue-500 hover:from-[var(--steam-blue)]/80 hover:to-blue-500/80 text-white shadow-lg"
            data-testid="button-one-click-wizard"
          >
            <Zap className="w-4 h-4 mr-2" />
            Quick Connect
          </Button>
        )}
      </DialogTrigger>
      
      <DialogContent className="sm:max-w-2xl bg-[var(--card-bg)] border-[var(--steam-medium)]">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center space-x-2">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            >
              <Zap className="w-5 h-5 text-[var(--steam-blue)]" />
            </motion.div>
            <span>One-Click Platform Wizard</span>
          </DialogTitle>
        </DialogHeader>

        {/* Progress Steps */}
        <div className="flex items-center justify-between mb-6">
          {steps.map((step, index) => (
            <div key={index} className="flex items-center">
              <motion.div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium border-2 ${
                  index <= currentStep 
                    ? 'bg-[var(--steam-blue)] border-[var(--steam-blue)] text-white' 
                    : 'bg-gray-800 border-gray-600 text-gray-400'
                }`}
                animate={index === currentStep ? { scale: [1, 1.1, 1] } : {}}
                transition={{ duration: 0.5 }}
              >
                {index < currentStep ? (
                  <CheckCircle className="w-4 h-4" />
                ) : (
                  index + 1
                )}
              </motion.div>
              {index < steps.length - 1 && (
                <div className={`w-16 h-1 mx-2 ${
                  index < currentStep ? 'bg-[var(--steam-blue)]' : 'bg-gray-700'
                }`} />
              )}
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {/* Step 0: Platform Selection */}
          {currentStep === 0 && (
            <motion.div
              key="step0"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <div className="text-center mb-6">
                <h3 className="text-lg font-semibold text-white mb-2">
                  Wähle deine Gaming-Plattform
                </h3>
                <p className="text-[var(--steam-light)] text-sm">
                  Verbinde dich in wenigen Sekunden mit deinen liebsten Gaming-Plattformen
                </p>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {platformOptions.map((platform) => (
                  <motion.div
                    key={platform.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <Card 
                      className={`cursor-pointer transition-all duration-300 border-2 ${
                        platform.available 
                          ? 'hover:border-[var(--steam-blue)]/50 bg-[var(--deep-dark)] border-[var(--steam-medium)]' 
                          : 'opacity-50 cursor-not-allowed bg-gray-800/50 border-gray-600'
                      } ${isAlreadyConnected(platform.id) ? 'ring-2 ring-green-500/30' : ''}`}
                      onClick={() => handlePlatformSelect(platform)}
                      data-testid={`platform-option-${platform.id}`}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start space-x-3">
                          <div className="text-2xl">{platform.icon}</div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <h4 className="font-medium text-white">{platform.name}</h4>
                              {isAlreadyConnected(platform.id) && (
                                <Badge variant="secondary" className="bg-green-500/20 text-green-300 border-green-500/30">
                                  <CheckCircle className="w-3 h-3 mr-1" />
                                  Verbunden
                                </Badge>
                              )}
                              {platform.comingSoon && (
                                <Badge variant="secondary" className="bg-blue-500/20 text-blue-300 border-blue-500/30">
                                  Bald verfügbar
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-[var(--steam-light)] mb-2">
                              {platform.description}
                            </p>
                            
                            <div className="flex items-center justify-between">
                              <Badge 
                                variant="outline" 
                                className={`text-xs ${getDifficultyColor(platform.difficulty)}`}
                              >
                                {getDifficultyIcon(platform.difficulty)}
                                <span className="ml-1">{platform.estimatedTime}</span>
                              </Badge>
                              
                              {platform.available && (
                                <motion.div
                                  animate={{ x: [0, 4, 0] }}
                                  transition={{ duration: 1, repeat: Infinity }}
                                >
                                  <ArrowRight className="w-4 h-4 text-[var(--steam-blue)]" />
                                </motion.div>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Step 1: Setup */}
          {currentStep === 1 && selectedPlatform && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="text-center">
                <div className="text-3xl mb-2">{selectedPlatform.icon}</div>
                <h3 className="text-lg font-semibold text-white mb-2">
                  {selectedPlatform.name} einrichten
                </h3>
                <p className="text-[var(--steam-light)] text-sm">
                  {selectedPlatform.method === 'oauth' 
                    ? 'Du wirst zur sicheren Anmeldung weitergeleitet' 
                    : 'Gib deine Anmeldedaten ein, um deine Bibliothek zu synchronisieren'
                  }
                </p>
              </div>

              <div className="bg-[var(--deep-dark)] rounded-lg p-4">
                <h4 className="text-white font-medium mb-3 flex items-center">
                  <Shield className="w-4 h-4 mr-2 text-green-400" />
                  Features
                </h4>
                <div className="flex flex-wrap gap-2">
                  {selectedPlatform.features.map((feature) => (
                    <Badge 
                      key={feature} 
                      variant="secondary" 
                      className="bg-[var(--steam-blue)]/20 text-[var(--steam-blue)] border-[var(--steam-blue)]/30"
                    >
                      {feature}
                    </Badge>
                  ))}
                </div>
              </div>

              {selectedPlatform.method === 'manual' && (
                <div className="space-y-4">
                  <GamertagValidator
                    value={gamertag}
                    onChange={setGamertag}
                    platform={selectedPlatform.name}
                    label={`${selectedPlatform.name} ${selectedPlatform.id === 'steam' ? 'ID' : 'Gamertag'}`}
                    placeholder={selectedPlatform.id === 'steam' ? 'Steam ID oder Username' : 'Dein Gamertag'}
                    required={true}
                  />
                </div>
              )}

              <div className="flex space-x-3">
                <Button 
                  variant="outline" 
                  onClick={() => setCurrentStep(0)}
                  className="flex-1"
                  data-testid="button-wizard-back"
                >
                  Zurück
                </Button>
                <Button 
                  onClick={handleConnect}
                  disabled={selectedPlatform.method === 'manual' && !gamertag.trim()}
                  className="flex-1 bg-[var(--steam-blue)] hover:bg-[var(--steam-blue)]/80"
                  data-testid="button-wizard-connect"
                >
                  {selectedPlatform.method === 'oauth' ? (
                    <>
                      <Wifi className="w-4 h-4 mr-2" />
                      Jetzt verbinden
                    </>
                  ) : (
                    <>
                      <PlayCircle className="w-4 h-4 mr-2" />
                      Verbindung starten
                    </>
                  )}
                </Button>
              </div>
            </motion.div>
          )}

          {/* Step 2: Connecting */}
          {currentStep === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="text-center space-y-6"
            >
              <div>
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  className="w-16 h-16 mx-auto mb-4 bg-gradient-to-r from-[var(--steam-blue)] to-blue-500 rounded-full flex items-center justify-center"
                >
                  <Wifi className="w-8 h-8 text-white" />
                </motion.div>
                <h3 className="text-lg font-semibold text-white mb-2">
                  Verbindung wird hergestellt...
                </h3>
                <p className="text-[var(--steam-light)] text-sm">
                  {selectedPlatform?.name} wird mit deinem Profil verknüpft
                </p>
              </div>

              <div className="space-y-2">
                <Progress value={connectionProgress} className="w-full" />
                <div className="text-xs text-[var(--steam-light)]">
                  {connectionProgress}% abgeschlossen
                </div>
              </div>

              {connectionProgress === 100 && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="text-green-400"
                >
                  <CheckCircle className="w-12 h-12 mx-auto mb-2" />
                  <p className="font-medium">Erfolgreich verbunden!</p>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}