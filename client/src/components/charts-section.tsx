import { useEffect, useRef } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function ChartsSection() {
  const playtimeChartRef = useRef<HTMLCanvasElement>(null);
  const platformChartRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const loadCharts = async () => {
      // Dynamically import Chart.js to avoid SSR issues
      const { Chart, registerables } = await import('chart.js');
      Chart.register(...registerables);

      // Playtime Chart
      if (playtimeChartRef.current) {
        const ctx = playtimeChartRef.current.getContext('2d');
        if (ctx) {
          new Chart(ctx, {
            type: 'line',
            data: {
              labels: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'],
              datasets: [{
                label: 'Spielzeit (Stunden)',
                data: [3.2, 2.8, 4.1, 1.9, 5.2, 7.8, 6.3],
                borderColor: 'hsl(200, 89%, 69%)',
                backgroundColor: 'hsla(200, 89%, 69%, 0.1)',
                tension: 0.4,
                fill: true
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: {
                  display: false
                }
              },
              scales: {
                y: {
                  beginAtZero: true,
                  grid: {
                    color: 'hsl(210, 28%, 29%)'
                  },
                  ticks: {
                    color: 'hsl(210, 18%, 77%)'
                  }
                },
                x: {
                  grid: {
                    display: false
                  },
                  ticks: {
                    color: 'hsl(210, 18%, 77%)'
                  }
                }
              }
            }
          });
        }
      }

      // Platform Distribution Chart
      if (platformChartRef.current) {
        const ctx = platformChartRef.current.getContext('2d');
        if (ctx) {
          new Chart(ctx, {
            type: 'doughnut',
            data: {
              labels: ['Steam', 'Nintendo', 'Xbox', 'PlayStation'],
              datasets: [{
                data: [45, 28, 18, 9],
                backgroundColor: [
                  'hsl(200, 89%, 69%)',
                  '#FF6B35',
                  '#107C10',
                  '#0070D1'
                ],
                borderWidth: 0
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: {
                  position: 'bottom',
                  labels: {
                    color: 'hsl(210, 18%, 77%)',
                    padding: 20,
                    usePointStyle: true
                  }
                }
              }
            }
          });
        }
      }
    };

    loadCharts().catch(console.error);
  }, []);

  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Playtime Chart */}
      <div className="gaming-card p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-white" data-testid="text-playtime-chart-title">
            Spielzeit-Verlauf
          </h3>
          <Select defaultValue="7days" data-testid="select-playtime-period">
            <SelectTrigger className="w-40 bg-[var(--deep-dark)] border-[var(--steam-medium)]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7days">Letzte 7 Tage</SelectItem>
              <SelectItem value="30days">Letzte 30 Tage</SelectItem>
              <SelectItem value="3months">Letzte 3 Monate</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="h-64">
          <canvas ref={playtimeChartRef} className="w-full h-full" data-testid="chart-playtime" />
        </div>
      </div>

      {/* Platform Distribution */}
      <div className="gaming-card p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-white" data-testid="text-platform-chart-title">
            Plattform-Verteilung
          </h3>
          <div className="flex items-center space-x-2">
            <span className="text-sm text-[var(--steam-light)] opacity-75" data-testid="text-platform-chart-metric">
              Spielzeit
            </span>
          </div>
        </div>
        <div className="h-64">
          <canvas ref={platformChartRef} className="w-full h-full" data-testid="chart-platform" />
        </div>
      </div>
    </section>
  );
}
