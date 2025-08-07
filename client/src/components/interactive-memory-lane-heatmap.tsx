import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { 
  Calendar, 
  TrendingUp, 
  Filter, 
  Clock, 
  Gamepad2, 
  Trophy, 
  Star,
  ChevronLeft,
  ChevronRight,
  BarChart3,
  Activity,
  Flame,
  Snowflake,
  Sun,
  Moon
} from "lucide-react";
import type { Game, GamingSession } from "@shared/schema";

interface HeatmapData {
  date: string;
  intensity: number; // 0-4 intensity levels
  playtime: number; // minutes
  gamesPlayed: number;
  achievements: number;
  sessions: GamingSession[];
  topGame?: Game;
}

interface WeekData {
  weekStart: Date;
  days: (HeatmapData | null)[];
}

export default function InteractiveMemoryLaneHeatmap() {
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'year' | 'month'>('year');
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth());
  const [filterType, setFilterType] = useState<'all' | 'playtime' | 'sessions' | 'achievements'>('all');

  const { data: sessions } = useQuery<GamingSession[]>({
    queryKey: ["/api/sessions"],
  });

  const { data: games } = useQuery<Game[]>({
    queryKey: ["/api/games"],
  });

  // Generate heatmap data from sessions
  const heatmapData = useMemo(() => {
    if (!sessions || !games) return [];

    const dataMap = new Map<string, HeatmapData>();
    
    // Initialize data for the selected year
    const startDate = new Date(selectedYear, 0, 1);
    const endDate = new Date(selectedYear, 11, 31);
    
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0];
      dataMap.set(dateStr, {
        date: dateStr,
        intensity: 0,
        playtime: 0,
        gamesPlayed: 0,
        achievements: 0,
        sessions: []
      });
    }

    // Process sessions
    sessions.forEach(session => {
      const sessionDate = new Date(session.startTime);
      if (sessionDate.getFullYear() !== selectedYear) return;
      
      const dateStr = sessionDate.toISOString().split('T')[0];
      const data = dataMap.get(dateStr);
      
      if (data) {
        data.sessions.push(session);
        data.playtime += session.duration;
        data.achievements += session.achievementsEarned || 0;
        
        // Count unique games played that day
        const gamesPlayedSet = new Set(data.sessions.map(s => s.gameId));
        data.gamesPlayed = gamesPlayedSet.size;
        
        // Calculate intensity based on playtime and activity
        const playHours = data.playtime / 60;
        if (playHours >= 6) data.intensity = 4; // Very high intensity
        else if (playHours >= 4) data.intensity = 3; // High intensity
        else if (playHours >= 2) data.intensity = 2; // Medium intensity
        else if (playHours >= 0.5) data.intensity = 1; // Low intensity
        else data.intensity = 0; // No activity
        
        // Find the most played game that day
        const gamePlaytime = new Map<string, number>();
        data.sessions.forEach(s => {
          const current = gamePlaytime.get(s.gameId) || 0;
          gamePlaytime.set(s.gameId, current + s.duration);
        });
        
        if (gamePlaytime.size > 0) {
          const topGameId = [...gamePlaytime.entries()]
            .sort((a, b) => b[1] - a[1])[0][0];
          data.topGame = games.find(g => g.id === topGameId);
        }
      }
    });

    return Array.from(dataMap.values());
  }, [sessions, games, selectedYear]);

  // Filter data based on selected filter type
  const filteredData = useMemo(() => {
    if (filterType === 'all') return heatmapData;
    
    return heatmapData.map(data => {
      let intensity = 0;
      
      switch (filterType) {
        case 'playtime':
          const hours = data.playtime / 60;
          if (hours >= 4) intensity = 4;
          else if (hours >= 2) intensity = 3;
          else if (hours >= 1) intensity = 2;
          else if (hours > 0) intensity = 1;
          break;
        case 'sessions':
          if (data.sessions.length >= 5) intensity = 4;
          else if (data.sessions.length >= 3) intensity = 3;
          else if (data.sessions.length >= 2) intensity = 2;
          else if (data.sessions.length > 0) intensity = 1;
          break;
        case 'achievements':
          if (data.achievements >= 10) intensity = 4;
          else if (data.achievements >= 5) intensity = 3;
          else if (data.achievements >= 2) intensity = 2;
          else if (data.achievements > 0) intensity = 1;
          break;
      }
      
      return { ...data, intensity };
    });
  }, [heatmapData, filterType]);

  // Organize data by months and weeks
  const organizedData = useMemo(() => {
    if (viewMode === 'month') {
      const monthData = filteredData.filter(data => {
        const date = new Date(data.date);
        return date.getMonth() === selectedMonth;
      });
      
      const weeks: WeekData[] = [];
      const firstDay = new Date(selectedYear, selectedMonth, 1);
      const lastDay = new Date(selectedYear, selectedMonth + 1, 0);
      
      // Find the first Monday before or on the first day of the month
      const startOfWeek = new Date(firstDay);
      startOfWeek.setDate(firstDay.getDate() - ((firstDay.getDay() + 6) % 7));
      
      for (let weekStart = new Date(startOfWeek); weekStart <= lastDay; weekStart.setDate(weekStart.getDate() + 7)) {
        const week: WeekData = {
          weekStart: new Date(weekStart),
          days: []
        };
        
        for (let i = 0; i < 7; i++) {
          const day = new Date(weekStart);
          day.setDate(weekStart.getDate() + i);
          
          if (day.getMonth() === selectedMonth) {
            const dateStr = day.toISOString().split('T')[0];
            const dayData = monthData.find(d => d.date === dateStr);
            week.days.push(dayData || null);
          } else {
            week.days.push(null);
          }
        }
        
        weeks.push(week);
      }
      
      return weeks;
    } else {
      // Year view - organize by months
      const months = [];
      for (let month = 0; month < 12; month++) {
        const monthData = filteredData.filter(data => {
          const date = new Date(data.date);
          return date.getMonth() === month;
        });
        months.push(monthData);
      }
      return months;
    }
  }, [filteredData, viewMode, selectedMonth, selectedYear]);

  const getIntensityColor = (intensity: number) => {
    switch (intensity) {
      case 0: return 'bg-[var(--deep-dark)]';
      case 1: return 'bg-green-900/40';
      case 2: return 'bg-green-700/60';
      case 3: return 'bg-green-500/80';
      case 4: return 'bg-green-400';
      default: return 'bg-[var(--deep-dark)]';
    }
  };

  const getIntensityLabel = (intensity: number) => {
    switch (intensity) {
      case 0: return 'Keine Aktivität';
      case 1: return 'Niedrige Intensität';
      case 2: return 'Mittlere Intensität';
      case 3: return 'Hohe Intensität';
      case 4: return 'Sehr hohe Intensität';
      default: return 'Keine Daten';
    }
  };

  const getFilterIcon = (type: string) => {
    switch (type) {
      case 'playtime': return <Clock className="w-4 h-4" />;
      case 'sessions': return <Activity className="w-4 h-4" />;
      case 'achievements': return <Trophy className="w-4 h-4" />;
      default: return <BarChart3 className="w-4 h-4" />;
    }
  };

  const selectedDateData = selectedDate ? filteredData.find(d => d.date === selectedDate) : null;

  const yearStats = useMemo(() => {
    const totalPlaytime = filteredData.reduce((sum, data) => sum + data.playtime, 0);
    const totalSessions = filteredData.reduce((sum, data) => sum + data.sessions.length, 0);
    const totalAchievements = filteredData.reduce((sum, data) => sum + data.achievements, 0);
    const activeDays = filteredData.filter(data => data.intensity > 0).length;
    
    return { totalPlaytime, totalSessions, totalAchievements, activeDays };
  }, [filteredData]);

  const monthNames = [
    'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
    'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'
  ];

  const dayNames = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

  return (
    <TooltipProvider>
      <Card className="gaming-card border-[var(--steam-medium)]">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <motion.div
                animate={{ rotate: [0, 360] }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              >
                <Calendar className="w-6 h-6 text-[var(--steam-blue)]" />
              </motion.div>
              <div>
                <CardTitle className="text-white">Interactive Memory Lane Heat Map</CardTitle>
                <p className="text-[var(--steam-light)] text-sm">
                  Visualisiere deine Gaming-Intensität über das Jahr
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Badge variant="secondary" className="bg-[var(--steam-blue)]/20 text-[var(--steam-blue)]">
                {yearStats.activeDays} aktive Tage
              </Badge>
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center gap-4 pt-4">
            {/* Year Navigation */}
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedYear(prev => prev - 1)}
                className="border-[var(--steam-medium)] text-[var(--steam-light)] hover:text-white"
                data-testid="button-previous-year"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="text-white font-medium px-3">{selectedYear}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedYear(prev => prev + 1)}
                disabled={selectedYear >= new Date().getFullYear()}
                className="border-[var(--steam-medium)] text-[var(--steam-light)] hover:text-white"
                data-testid="button-next-year"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center space-x-1 bg-[var(--steam-medium)] rounded-lg p-1">
              <Button
                variant={viewMode === 'year' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('year')}
                className={viewMode === 'year' ? 'bg-[var(--steam-blue)] text-white' : 'text-[var(--steam-light)]'}
                data-testid="button-view-year"
              >
                Jahr
              </Button>
              <Button
                variant={viewMode === 'month' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('month')}
                className={viewMode === 'month' ? 'bg-[var(--steam-blue)] text-white' : 'text-[var(--steam-light)]'}
                data-testid="button-view-month"
              >
                Monat
              </Button>
            </div>

            {/* Month Selection (only in month view) */}
            {viewMode === 'month' && (
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                className="bg-[var(--steam-medium)] text-white border border-[var(--steam-medium)] rounded px-3 py-1 text-sm"
                data-testid="select-month"
              >
                {monthNames.map((month, index) => (
                  <option key={index} value={index}>{month}</option>
                ))}
              </select>
            )}

            {/* Filter Type */}
            <div className="flex items-center space-x-1 bg-[var(--steam-medium)] rounded-lg p-1">
              {(['all', 'playtime', 'sessions', 'achievements'] as const).map((type) => (
                <Button
                  key={type}
                  variant={filterType === type ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setFilterType(type)}
                  className={`${
                    filterType === type 
                      ? 'bg-[var(--steam-blue)] text-white' 
                      : 'text-[var(--steam-light)] hover:text-white'
                  } px-2`}
                  data-testid={`filter-${type}`}
                >
                  {getFilterIcon(type)}
                  <span className="ml-1 hidden sm:inline">
                    {type === 'all' ? 'Alle' : 
                     type === 'playtime' ? 'Zeit' : 
                     type === 'sessions' ? 'Sessions' : 'Erfolge'}
                  </span>
                </Button>
              ))}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {/* Year Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-white">
                {Math.floor(yearStats.totalPlaytime / 60)}h
              </div>
              <div className="text-xs text-[var(--steam-light)]">Gesamte Spielzeit</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-white">
                {yearStats.totalSessions}
              </div>
              <div className="text-xs text-[var(--steam-light)]">Gaming Sessions</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-white">
                {yearStats.totalAchievements}
              </div>
              <div className="text-xs text-[var(--steam-light)]">Erfolge freigeschaltet</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-white">
                {yearStats.activeDays}
              </div>
              <div className="text-xs text-[var(--steam-light)]">Aktive Tage</div>
            </div>
          </div>

          {/* Heatmap */}
          <div className="space-y-4">
            {viewMode === 'year' ? (
              /* Year View - Monthly Grid */
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {monthNames.map((monthName, monthIndex) => {
                  const monthData = (organizedData as HeatmapData[][])[monthIndex] || [];
                  const monthTotal = monthData.reduce((sum, data) => sum + data.playtime, 0);
                  
                  return (
                    <motion.div
                      key={monthIndex}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: monthIndex * 0.05 }}
                      className="bg-[var(--steam-medium)]/30 rounded-lg p-3"
                    >
                      <div className="text-white text-sm font-medium mb-2 text-center">
                        {monthName}
                      </div>
                      <div className="grid grid-cols-7 gap-1 mb-2">
                        {monthData.map((data, dayIndex) => (
                          <Tooltip key={dayIndex}>
                            <TooltipTrigger asChild>
                              <motion.button
                                className={`w-4 h-4 rounded-sm border border-[var(--steam-medium)] ${getIntensityColor(data.intensity)}`}
                                whileHover={{ scale: 1.2 }}
                                onClick={() => setSelectedDate(data.date)}
                                data-testid={`heatmap-day-${data.date}`}
                              />
                            </TooltipTrigger>
                            <TooltipContent>
                              <div className="text-xs">
                                <div>{new Date(data.date).toLocaleDateString()}</div>
                                <div>{getIntensityLabel(data.intensity)}</div>
                                {data.playtime > 0 && (
                                  <div>{Math.floor(data.playtime / 60)}h {data.playtime % 60}m gespielt</div>
                                )}
                              </div>
                            </TooltipContent>
                          </Tooltip>
                        ))}
                      </div>
                      <div className="text-xs text-[var(--steam-light)] text-center">
                        {Math.floor(monthTotal / 60)}h gespielt
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              /* Month View - Weekly Grid */
              <div className="space-y-2">
                {/* Day Headers */}
                <div className="grid grid-cols-8 gap-2 text-xs text-[var(--steam-light)] text-center">
                  <div></div>
                  {dayNames.map(day => (
                    <div key={day}>{day}</div>
                  ))}
                </div>
                
                {/* Weekly Rows */}
                {(organizedData as WeekData[]).map((week, weekIndex) => (
                  <motion.div
                    key={weekIndex}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: weekIndex * 0.1 }}
                    className="grid grid-cols-8 gap-2 items-center"
                  >
                    <div className="text-xs text-[var(--steam-light)] text-center">
                      W{Math.ceil((week.weekStart.getDate() + 7) / 7)}
                    </div>
                    {week.days.map((data, dayIndex) => (
                      <div key={dayIndex} className="flex justify-center">
                        {data ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <motion.button
                                className={`w-8 h-8 rounded border-2 ${
                                  selectedDate === data.date 
                                    ? 'border-[var(--steam-blue)]' 
                                    : 'border-[var(--steam-medium)]'
                                } ${getIntensityColor(data.intensity)} relative`}
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => setSelectedDate(data.date)}
                                data-testid={`heatmap-day-${data.date}`}
                              >
                                <span className="text-xs text-white font-medium">
                                  {new Date(data.date).getDate()}
                                </span>
                                {data.achievements > 0 && (
                                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-400 rounded-full flex items-center justify-center">
                                    <Trophy className="w-2 h-2 text-black" />
                                  </div>
                                )}
                              </motion.button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <div className="text-xs space-y-1">
                                <div className="font-medium">{new Date(data.date).toLocaleDateString()}</div>
                                <div>{getIntensityLabel(data.intensity)}</div>
                                {data.playtime > 0 && (
                                  <div>🎮 {Math.floor(data.playtime / 60)}h {data.playtime % 60}m</div>
                                )}
                                {data.sessions.length > 0 && (
                                  <div>📊 {data.sessions.length} Sessions</div>
                                )}
                                {data.achievements > 0 && (
                                  <div>🏆 {data.achievements} Erfolge</div>
                                )}
                                {data.topGame && (
                                  <div>🎯 Top: {data.topGame.title}</div>
                                )}
                              </div>
                            </TooltipContent>
                          </Tooltip>
                        ) : (
                          <div className="w-8 h-8"></div>
                        )}
                      </div>
                    ))}
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          {/* Legend */}
          <div className="flex items-center justify-between mt-6 pt-4 border-t border-[var(--steam-medium)]">
            <div className="flex items-center space-x-2 text-xs text-[var(--steam-light)]">
              <span>Weniger</span>
              {[0, 1, 2, 3, 4].map(intensity => (
                <div
                  key={intensity}
                  className={`w-3 h-3 rounded-sm border border-[var(--steam-medium)] ${getIntensityColor(intensity)}`}
                />
              ))}
              <span>Mehr</span>
            </div>
            
            <div className="text-xs text-[var(--steam-light)]">
              Filter: {filterType === 'all' ? 'Alle Aktivitäten' : 
                      filterType === 'playtime' ? 'Spielzeit' : 
                      filterType === 'sessions' ? 'Gaming Sessions' : 'Erfolge'}
            </div>
          </div>

          {/* Selected Date Details */}
          <AnimatePresence>
            {selectedDateData && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="mt-6 p-4 bg-[var(--steam-medium)]/30 rounded-lg border border-[var(--steam-medium)]"
              >
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-white font-medium">
                    {new Date(selectedDateData.date).toLocaleDateString('de-DE', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </h4>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedDate(null)}
                    className="text-[var(--steam-light)] hover:text-white"
                    data-testid="button-close-details"
                  >
                    ✕
                  </Button>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <div className="text-center">
                    <div className="text-lg font-bold text-white">
                      {Math.floor(selectedDateData.playtime / 60)}h {selectedDateData.playtime % 60}m
                    </div>
                    <div className="text-xs text-[var(--steam-light)]">Spielzeit</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-white">
                      {selectedDateData.sessions.length}
                    </div>
                    <div className="text-xs text-[var(--steam-light)]">Sessions</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-white">
                      {selectedDateData.gamesPlayed}
                    </div>
                    <div className="text-xs text-[var(--steam-light)]">Spiele</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-white">
                      {selectedDateData.achievements}
                    </div>
                    <div className="text-xs text-[var(--steam-light)]">Erfolge</div>
                  </div>
                </div>

                {selectedDateData.topGame && (
                  <div className="flex items-center space-x-3 p-3 bg-[var(--steam-medium)]/50 rounded-lg">
                    <div className="w-12 h-12 rounded bg-[var(--deep-dark)] flex items-center justify-center">
                      {selectedDateData.topGame.coverImage ? (
                        <img 
                          src={selectedDateData.topGame.coverImage} 
                          alt={selectedDateData.topGame.title}
                          className="w-full h-full object-cover rounded"
                        />
                      ) : (
                        <Gamepad2 className="w-6 h-6 text-[var(--steam-light)]" />
                      )}
                    </div>
                    <div>
                      <div className="text-white font-medium">{selectedDateData.topGame.title}</div>
                      <div className="text-xs text-[var(--steam-light)]">Meist gespieltes Spiel</div>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>
    </TooltipProvider>
  );
}