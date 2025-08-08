import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Copy } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Sidebar from "@/components/sidebar";
import axios from "axios";

export default function XboxTokenTest() {
  const [accessToken, setAccessToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingStoredToken, setLoadingStoredToken] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<any>(null);
  const { toast } = useToast();

  const handleGetXboxToken = async () => {
    if (!accessToken.trim()) {
      setError("Microsoft Access Token ist erforderlich");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await axios.post("/api/xbox/user-token", {
        accessToken: accessToken.trim()
      });
      
      setResult(response.data);
      toast({
        title: "Erfolg!",
        description: "Xbox User Token erfolgreich abgerufen",
      });
    } catch (err: any) {
      const errorData = err.response?.data;
      setError(errorData || "Fehler beim Abrufen des Xbox User Tokens");
      
      const displayMessage = errorData?.explanation || errorData?.details || errorData?.error || err.message;
      toast({
        title: errorData?.is_token_expired ? "Access Token abgelaufen" : "Fehler",
        description: displayMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getFreshAccessToken = async () => {
    setLoadingStoredToken(true);
    setError(null);

    try {
      // Call the fresh token endpoint that will get current token from Microsoft
      const response = await axios.get("/api/xbox/fresh-token");
      
      if (response.data.access_token) {
        setAccessToken(response.data.access_token);
        toast({
          title: "Frischer Token abgerufen!",
          description: `Aktueller Microsoft Access Token für ${response.data.gamertag} geladen`,
        });
      } else {
        toast({
          title: "Keine Xbox-Verbindung",
          description: "Erstellen Sie zuerst eine Xbox-Verbindung über die Plattformen-Seite",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.error || err.message;
      setError(errorMessage);
      toast({
        title: "Fehler beim Abrufen",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoadingStoredToken(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Kopiert!",
      description: `${label} wurde in die Zwischenablage kopiert`,
    });
  };

  return (
    <div className="min-h-screen bg-[var(--deep-dark)] flex">
      <Sidebar />
      <main className="flex-1 p-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2" data-testid="text-page-title">
              Xbox User Token Test
            </h1>
            <p className="text-[var(--steam-light)] opacity-75" data-testid="text-page-description">
              Teste die Xbox User Token API mit einem Microsoft Access Token
            </p>
          </div>

          <div className="grid gap-6">
            {/* Input Section */}
            <Card className="gaming-card">
              <CardHeader>
                <CardTitle className="text-white">Microsoft Access Token eingeben</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="access-token" className="text-[var(--steam-light)]">
                    Microsoft Access Token
                  </Label>
                  <Textarea
                    id="access-token"
                    placeholder="Füge hier deinen Microsoft Access Token ein..."
                    value={accessToken}
                    onChange={(e) => setAccessToken(e.target.value)}
                    className="mt-2 min-h-20 bg-[var(--deep-dark)] border-[var(--steam-medium)] text-white"
                    data-testid="input-access-token"
                  />
                </div>
                
                <div className="flex gap-2">
                  <Button
                    onClick={getFreshAccessToken}
                    disabled={loadingStoredToken}
                    variant="outline"
                    className="flex-1 border-green-500 text-green-500 hover:bg-green-500 hover:text-white"
                    data-testid="button-get-fresh-token"
                  >
                    {loadingStoredToken ? "Rufe frischen Token ab..." : "Aktuellen Token abrufen"}
                  </Button>
                  <Button
                    onClick={() => {
                      setAccessToken("demo_token_for_xbox_user_api_test");
                      toast({
                        title: "Demo Token geladen",
                        description: "Demo Microsoft Access Token für Xbox User Token Tests eingefügt",
                      });
                    }}
                    variant="outline"
                    className="flex-1 border-yellow-500 text-yellow-500 hover:bg-yellow-500 hover:text-black"
                  >
                    Demo Token
                  </Button>
                </div>
                <Button
                  onClick={handleGetXboxToken}
                  disabled={loading || !accessToken.trim()}
                  className="gaming-button w-full"
                  data-testid="button-get-xbox-token"
                >
                  {loading ? "Xbox User Token wird abgerufen..." : "Xbox User Token abrufen"}
                </Button>
              </CardContent>
            </Card>

            {/* Error Display */}
            {error && (
              <Alert className="border-red-500/50 bg-red-500/10">
                <AlertDescription className="text-red-300">
                  {typeof error === 'object' && error ? (error.explanation || error.error || 'Ein Fehler ist aufgetreten') : (error || 'Ein Fehler ist aufgetreten')}
                </AlertDescription>
              </Alert>
            )}

            {/* Results Display */}
            {result && (
              <div className="space-y-4">
                {/* Microsoft Access Token */}
                <Card className="gaming-card">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center justify-between">
                      Microsoft Access Token
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(result.microsoft_access_token, "Microsoft Access Token")}
                        className="text-[var(--steam-blue)] hover:text-white"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="bg-[var(--deep-dark)] p-4 rounded border font-mono text-sm text-green-300 break-all">
                      {result.microsoft_access_token}
                    </div>
                  </CardContent>
                </Card>

                {/* Xbox User Token */}
                <Card className="gaming-card">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center justify-between">
                      Xbox User Token (JWT)
                      {result.demo_mode && (
                        <span className="bg-yellow-500/20 text-yellow-400 px-2 py-1 rounded text-xs">DEMO</span>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(result.xbox_user_token, "Xbox User Token")}
                        className="text-[var(--steam-blue)] hover:text-white"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="bg-[var(--deep-dark)] p-4 rounded border font-mono text-sm text-blue-300 break-all">
                      {result.xbox_user_token}
                    </div>
                    <div className="mt-3 space-y-2 text-sm text-[var(--steam-light)]">
                      <div>User Hash: <span className="text-yellow-300">{result.user_hash}</span></div>
                      {result.gamertag && (
                        <div>Gamertag: <span className="text-[var(--steam-blue)]">{result.gamertag}</span></div>
                      )}
                      {result.xuid && (
                        <div>XUID: <span className="text-purple-300">{result.xuid}</span></div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Full Xbox Response */}
                <Card className="gaming-card">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center justify-between">
                      Vollständige Xbox API Response
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(JSON.stringify(result.full_xbox_response, null, 2), "Xbox Response")}
                        className="text-[var(--steam-blue)] hover:text-white"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="bg-[var(--deep-dark)] p-4 rounded border overflow-auto max-h-96">
                      <pre className="text-sm text-gray-300">
                        {JSON.stringify(result.full_xbox_response, null, 2)}
                      </pre>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* API Documentation */}
            <Card className="gaming-card">
              <CardHeader>
                <CardTitle className="text-white">API Dokumentation & Hinweise</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-[var(--steam-light)] text-sm">
                <div>
                  <p><strong>Endpoint:</strong> POST /api/xbox/user-token</p>
                  <p><strong>Request Body:</strong> {"{ \"accessToken\": \"your_microsoft_access_token\" }"}</p>
                  <p><strong>Xbox Live Auth Format:</strong></p>
                  <ul className="list-disc list-inside ml-4 space-y-1">
                    <li>TokenType: JWT</li>
                    <li>RelyingParty: http://auth.xboxlive.com</li>
                    <li>SiteName: user.auth.xboxlive.com</li>
                    <li>AuthMethod: RPS</li>
                    <li>RpsTicket: d={`{access_token}`}</li>
                  </ul>
                </div>
                
                <div className="bg-yellow-900/30 border border-yellow-500/50 rounded p-3">
                  <p><strong className="text-yellow-400">💡 Hinweis zu Access Tokens:</strong></p>
                  <p>Microsoft Access Tokens haben eine begrenzte Lebensdauer (normalerweise 1 Stunde). Wenn ein Token abgelaufen ist:</p>
                  <ul className="list-disc list-inside ml-4 mt-2 space-y-1">
                    <li>Verwenden Sie "Demo Token" für Tests der API-Struktur</li>
                    <li>Erstellen Sie eine neue Xbox-Verbindung für echte Tokens</li>
                    <li>In Produktion: Implementieren Sie Token-Refresh mit Refresh Tokens</li>
                  </ul>
                </div>
                
                <div className="bg-blue-900/30 border border-blue-500/50 rounded p-3">
                  <p><strong className="text-blue-400">🔗 Frischen Token erhalten:</strong></p>
                  <p>Gehen Sie zu <strong>Plattformen</strong> → <strong>Quick Connect</strong> → <strong>Xbox Live</strong> für einen neuen Access Token.</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}