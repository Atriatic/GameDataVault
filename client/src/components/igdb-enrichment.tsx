import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Database, Check, AlertCircle } from "lucide-react";
import type { Game } from "@shared/schema";

interface IGDBEnrichmentProps {
  games: Game[];
}

export default function IGDBEnrichment({ games }: IGDBEnrichmentProps) {
  const [progress, setProgress] = useState(0);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const enrichmentMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/games/enrich', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Enrichment failed: ${response.status}`);
      }

      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "IGDB-Anreicherung abgeschlossen",
        description: `${data.enriched} von ${data.total} Spielen wurden mit IGDB-Daten angereichert.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/games"] });
      setProgress(0);
    },
    onError: (error) => {
      toast({
        title: "Fehler bei IGDB-Anreicherung",
        description: "Die Spiele-Anreicherung konnte nicht abgeschlossen werden.",
        variant: "destructive",
      });
      console.error("Enrichment error:", error);
      setProgress(0);
    },
  });

  const unenrichedCount = games.filter(game => !game.igdbEnriched).length;
  const enrichedCount = games.length - unenrichedCount;

  return (
    <div className="mt-8">
      <Card className="gaming-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <Database className="w-5 h-5" />
            IGDB-Datenanreicherung
          </CardTitle>
          <CardDescription className="text-[var(--steam-light)]">
            Reichere deine Spiele mit detaillierten Informationen aus der Internet Game Database an
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Status Overview */}
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-[var(--deep-dark)] p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-white">{games.length}</div>
                <div className="text-sm text-[var(--steam-light)]">Gesamt Spiele</div>
              </div>
              <div className="bg-[var(--deep-dark)] p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-green-400">{enrichedCount}</div>
                <div className="text-sm text-[var(--steam-light)]">Angereichert</div>
              </div>
              <div className="bg-[var(--deep-dark)] p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-orange-400">{unenrichedCount}</div>
                <div className="text-sm text-[var(--steam-light)]">Ausstehend</div>
              </div>
            </div>

            {/* Progress Bar */}
            {enrichmentMutation.isPending && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-[var(--steam-light)]">Anreicherung läuft...</span>
                  <span className="text-white">{progress}%</span>
                </div>
                <Progress value={progress} className="h-2" />
              </div>
            )}

            {/* Action Button */}
            <div className="flex items-center justify-between">
              <div className="text-sm text-[var(--steam-light)]">
                {unenrichedCount > 0 ? (
                  <>
                    <AlertCircle className="w-4 h-4 inline mr-1" />
                    {unenrichedCount} Spiele benötigen IGDB-Daten
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4 inline mr-1" />
                    Alle Spiele sind mit IGDB-Daten angereichert
                  </>
                )}
              </div>

              <Button
                onClick={() => enrichmentMutation.mutate()}
                disabled={enrichmentMutation.isPending || unenrichedCount === 0}
                className="bg-[var(--steam-blue)] hover:bg-[var(--steam-blue)]/80"
                data-testid="button-start-enrichment"
              >
                {enrichmentMutation.isPending ? "Läuft..." : "IGDB-Anreicherung starten"}
              </Button>
            </div>

            {/* Benefits */}
            <div className="bg-[var(--deep-dark)] p-4 rounded-lg">
              <h4 className="text-white font-medium mb-2">Was wird angereichert:</h4>
              <ul className="text-sm text-[var(--steam-light)] space-y-1">
                <li>• Hochauflösende Cover-Bilder</li>
                <li>• Detaillierte Spielbeschreibungen</li>
                <li>• Genre-Klassifizierungen</li>
                <li>• Offizielle Veröffentlichungsdaten</li>
                <li>• Community-Bewertungen und Scores</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}