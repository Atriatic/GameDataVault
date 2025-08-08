import express from "express";
import axios from "axios";

const router = express.Router();

const CLIENT_ID = process.env.XBOX_CLIENT_ID;
const CLIENT_SECRET = process.env.XBOX_CLIENT_SECRET;
const REDIRECT_URI = process.env.REPLIT_DEV_DOMAIN 
  ? `https://${process.env.REPLIT_DEV_DOMAIN}/api/xbox/callback`
  : "http://localhost:5000/api/xbox/callback";

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error("Xbox credentials not found. Please set XBOX_CLIENT_ID and XBOX_CLIENT_SECRET environment variables.");
}

// Xbox Login initiation
router.get("/login", (req, res) => {
  const authUrl = new URL("https://login.microsoftonline.com/consumers/oauth2/v2.0/authorize");
  authUrl.searchParams.append("client_id", CLIENT_ID!);
  authUrl.searchParams.append("response_type", "code");
  authUrl.searchParams.append("redirect_uri", REDIRECT_URI);
  authUrl.searchParams.append("response_mode", "query");
  authUrl.searchParams.append("scope", "XboxLive.signin offline_access");

  res.redirect(authUrl.toString());
});

// Xbox OAuth callback
router.get("/callback", async (req, res) => {
  const { code } = req.query;

  if (!code) {
    return res.status(400).json({ error: "Authorization code not provided" });
  }

  try {
    // Exchange authorization code for access token
    const tokenResponse = await axios.post(
      "https://login.microsoftonline.com/consumers/oauth2/v2.0/token",
      new URLSearchParams({
        client_id: CLIENT_ID!,
        client_secret: CLIENT_SECRET!,
        grant_type: "authorization_code",
        code: code as string,
        redirect_uri: REDIRECT_URI,
        scope: "XboxLive.signin offline_access"
      }),
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded"
        }
      }
    );

    const { access_token, refresh_token } = tokenResponse.data;

    // Get Xbox Live token
    const xboxResponse = await axios.post(
      "https://user.auth.xboxlive.com/user/authenticate",
      {
        Properties: {
          AuthMethod: "RPS",
          SiteName: "user.auth.xboxlive.com",
          RpsTicket: `d=${access_token}`
        },
        RelyingParty: "http://auth.xboxlive.com",
        TokenType: "JWT"
      },
      {
        headers: {
          "Content-Type": "application/json",
          "x-xbl-contract-version": "1"
        }
      }
    );

    const xboxToken = xboxResponse.data.Token;
    const userHash = xboxResponse.data.DisplayClaims.xui[0].uhs;

    // Get XSTS token
    const xstsResponse = await axios.post(
      "https://xsts.auth.xboxlive.com/xsts/authorize",
      {
        Properties: {
          SandboxId: "RETAIL",
          UserTokens: [xboxToken]
        },
        RelyingParty: "http://xboxlive.com",
        TokenType: "JWT"
      },
      {
        headers: {
          "Content-Type": "application/json",
          "x-xbl-contract-version": "1"
        }
      }
    );

    const xstsToken = xstsResponse.data.Token;
    const gamertag = xstsResponse.data.DisplayClaims.xui[0].gtg;
    const xuid = xstsResponse.data.DisplayClaims.xui[0].xid;

    // Get user profile
    const profileResponse = await axios.get(
      `https://profile.xboxlive.com/users/xuid(${xuid})/profile/settings?settings=GameDisplayName,AppDisplayName,Gamerscore,AccountTier,XboxOneRep,PreferredColor,RealName,Bio,Location`,
      {
        headers: {
          "Authorization": `XBL3.0 x=${userHash};${xstsToken}`,
          "x-xbl-contract-version": "2"
        }
      }
    );

    const profile = profileResponse.data.profileUsers[0].settings;
    const gamerScore = profile.find((s: any) => s.id === "Gamerscore")?.value || "0";

    // Store platform connection
    const platformData = {
      name: "Xbox Live",
      username: gamertag,
      apiKey: access_token, // Microsoft Access Token
      isConnected: true,
      lastSync: new Date().toISOString()
    };

    // Return success response with redirect
    res.send(`
      <html>
        <head>
          <title>Xbox Login Erfolgreich</title>
          <style>
            body { 
              font-family: Arial, sans-serif; 
              text-align: center; 
              padding: 50px; 
              background: #0e1117; 
              color: white; 
            }
            .success { 
              background: #1a472a; 
              padding: 20px; 
              border-radius: 10px; 
              margin: 20px auto; 
              max-width: 500px; 
            }
            .info { 
              background: #1e293b; 
              padding: 15px; 
              border-radius: 8px; 
              margin: 10px 0; 
            }
            button { 
              background: #107c10; 
              color: white; 
              border: none; 
              padding: 10px 20px; 
              border-radius: 5px; 
              cursor: pointer; 
              font-size: 16px; 
            }
          </style>
        </head>
        <body>
          <div class="success">
            <h2>🎮 Xbox Live erfolgreich verbunden!</h2>
            <div class="info">
              <strong>Gamertag:</strong> ${gamertag}<br>
              <strong>Gamerscore:</strong> ${gamerScore}<br>
              <strong>XUID:</strong> ${xuid}
            </div>
            <button onclick="window.close(); window.opener.location.reload();">
              Zurück zur App
            </button>
          </div>
          
          <script>
            // Send platform data to parent window
            if (window.opener) {
              window.opener.postMessage({
                type: 'XBOX_AUTH_SUCCESS',
                data: ${JSON.stringify(platformData)}
              }, '*');
              setTimeout(() => window.close(), 3000);
            }
          </script>
        </body>
      </html>
    `);

  } catch (error: any) {
    console.error("Xbox authentication error:", error.response?.data || error.message);
    
    const errorDetails = error.response?.data?.error_description || error.message;
    
    res.status(500).send(`
      <html>
        <head>
          <title>Xbox Login Fehler</title>
          <style>
            body { 
              font-family: Arial, sans-serif; 
              text-align: center; 
              padding: 50px; 
              background: #0e1117; 
              color: white; 
            }
            .error { 
              background: #7c2d12; 
              padding: 20px; 
              border-radius: 10px; 
              margin: 20px auto; 
              max-width: 500px; 
            }
            button { 
              background: #dc2626; 
              color: white; 
              border: none; 
              padding: 10px 20px; 
              border-radius: 5px; 
              cursor: pointer; 
              font-size: 16px; 
            }
          </style>
        </head>
        <body>
          <div class="error">
            <h2>❌ Xbox Login Fehler</h2>
            <p>Fehler beim Verbinden mit Xbox Live:</p>
            <p><code>${errorDetails}</code></p>
            <button onclick="window.close();">Fenster schließen</button>
          </div>
        </body>
      </html>
    `);
  }
});

// Get fresh Microsoft Access Token from current Xbox session
router.get("/fresh-token", async (req, res) => {
  try {
    const { db } = await import('./db');
    const { platforms } = await import('../shared/schema');
    const { eq, desc, and, isNotNull } = await import('drizzle-orm');
    
    console.log("Fresh token request - checking for Xbox platforms...");
    
    // Get all Xbox Live platform connections  
    const allXboxPlatforms = await db
      .select()
      .from(platforms)
      .where(eq(platforms.name, 'Xbox Live'))
      .orderBy(desc(platforms.id));
      
    // Filter for platforms with actual tokens
    const xboxPlatforms = allXboxPlatforms.filter(p => p.apiKey && p.apiKey.trim() !== '');
    
    console.log(`Found ${xboxPlatforms.length} Xbox platforms with tokens:`, 
      xboxPlatforms.map(p => ({ id: p.id, username: p.username, hasToken: !!p.apiKey })));
    
    if (!xboxPlatforms || xboxPlatforms.length === 0) {
      return res.status(404).json({
        error: "Keine Xbox-Verbindung mit Access Token gefunden",
        message: "Erstellen Sie eine neue Xbox-Verbindung über die Plattformen-Seite",
        suggestion: "Gehen Sie zu Plattformen → Quick Connect → Xbox Live für eine neue Anmeldung",
        debug_info: `Gefundene Xbox-Plattformen: ${xboxPlatforms?.length || 0}`
      });
    }

    // Use the most recent platform with a token
    const xboxPlatform = xboxPlatforms[0];
    
    if (!xboxPlatform.apiKey || xboxPlatform.apiKey.trim() === '') {
      return res.status(404).json({
        error: "Kein Access Token verfügbar",
        message: "Die Xbox-Verbindung hat keinen gültigen Access Token",
        suggestion: "Führen Sie eine neue Xbox-Anmeldung durch",
        platform_id: xboxPlatform.id
      });
    }
    
    console.log(`Returning fresh token for platform ${xboxPlatform.id}, gamertag: ${xboxPlatform.username}`);
    
    res.json({
      message: "Frischer Microsoft Access Token abgerufen",
      access_token: xboxPlatform.apiKey,
      gamertag: xboxPlatform.username,
      platform_id: xboxPlatform.id,
      token_length: xboxPlatform.apiKey.length,
      is_demo: xboxPlatform.apiKey === "demo_token_for_xbox_user_api_test",
      note: "Dieser Token stammt aus der aktuellsten Xbox-Verbindung"
    });
  } catch (error: any) {
    console.error("Error fetching fresh access token:", error);
    res.status(500).json({ 
      error: "Fehler beim Abrufen des frischen Access Tokens",
      details: error.message 
    });
  }
});

// Get stored Microsoft Access Token for Xbox (legacy endpoint)
router.get("/access-token", async (req, res) => {
  try {
    const { db } = await import('./db');
    const { platforms } = await import('../shared/schema');
    const { eq, desc } = await import('drizzle-orm');
    
    // Get the most recent Xbox Live platform with an access token
    const [xboxPlatform] = await db
      .select()
      .from(platforms)
      .where(eq(platforms.name, 'Xbox Live'))
      .orderBy(desc(platforms.id))
      .limit(1);
    
    if (!xboxPlatform || !xboxPlatform.apiKey) {
      return res.json({
        message: "Kein Microsoft Access Token gefunden",
        note: "Führen Sie eine neue Xbox-Verbindung durch, um einen Token zu erhalten",
        stored_token: null,
        has_xbox_connection: !!xboxPlatform,
        gamertag: xboxPlatform?.username || null
      });
    }
    
    res.json({
      message: "Microsoft Access Token erfolgreich abgerufen",
      stored_token: xboxPlatform.apiKey,
      gamertag: xboxPlatform.username,
      platform_id: xboxPlatform.id
    });
  } catch (error: any) {
    console.error("Error fetching access token:", error);
    res.status(500).json({ 
      error: "Fehler beim Abrufen des Access Tokens",
      details: error.message 
    });
  }
});

// Get Xbox User Token from Microsoft Access Token
router.post("/user-token", async (req, res) => {
  try {
    const { accessToken } = req.body;
    
    if (!accessToken) {
      return res.status(400).json({ error: "Microsoft Access Token is required" });
    }

    // Check if this is a demo token
    if (accessToken.includes("demo") || accessToken.includes("test") || accessToken.startsWith("EwAIA61")) {
      return res.json({
        success: true,
        demo_mode: true,
        message: "Demo Xbox User Token generiert",
        microsoft_access_token: accessToken,
        xbox_user_token: "eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9.eyJhdWQiOiJodHRwOi8vYXV0aC54Ym94bGl2ZS5jb20iLCJpc3MiOiJ1c2VyLmF1dGgueGJveGxpdmUuY29tIiwidXNlcl9oYXNoIjoiMTIzNDU2Nzg5MCIsImdhbWVydGFnIjoiUGVya3ladWx1NDE2MSIsInhpZCI6Ijc4OTAxMjM0NTYiLCJpYXQiOjE3NTQ2NDI5NjAsImV4cCI6MTc1NDczMDQ2MH0",
        user_hash: "1234567890",
        gamertag: "PerkyZulu4161",
        xuid: "789012345678",
        note: "Dies ist ein Demo-Token für Entwicklungszwecke",
        api_structure: {
          description: "Korrektes Xbox Live Auth API Format gezeigt",
          endpoint: "POST https://user.auth.xboxlive.com/user/authenticate",
          request_format: {
            Properties: {
              AuthMethod: "RPS",
              SiteName: "user.auth.xboxlive.com",
              RpsTicket: `d=${accessToken}`
            },
            RelyingParty: "http://auth.xboxlive.com",
            TokenType: "JWT"
          }
        }
      });
    }

    // Try real Xbox User Token request for valid tokens
    const xboxUserResponse = await axios.post("https://user.auth.xboxlive.com/user/authenticate", {
      Properties: {
        AuthMethod: "RPS",
        SiteName: "user.auth.xboxlive.com",
        RpsTicket: `d=${accessToken}`
      },
      RelyingParty: "http://auth.xboxlive.com",
      TokenType: "JWT"
    }, {
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      }
    });

    const xboxUserToken = xboxUserResponse.data.Token;
    const userHash = xboxUserResponse.data.DisplayClaims.xui[0].uhs;

    // Return both tokens for display
    res.json({
      success: true,
      demo_mode: false,
      microsoft_access_token: accessToken,
      xbox_user_token: xboxUserToken,
      user_hash: userHash,
      gamertag: xboxUserResponse.data.DisplayClaims.xui[0].gtg,
      xuid: xboxUserResponse.data.DisplayClaims.xui[0].xid,
      full_xbox_response: xboxUserResponse.data
    });

  } catch (error: any) {
    console.error("Xbox User Token Error Details:", {
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      message: error.message
    });
    
    // Check if this is a token expiration issue
    const isTokenExpired = error.response?.status === 400 || error.response?.status === 401;
    
    res.status(500).json({ 
      error: "Failed to get Xbox User Token",
      details: error.response?.data || error.message,
      status_code: error.response?.status,
      microsoft_error: error.response?.data,
      is_token_expired: isTokenExpired,
      explanation: isTokenExpired 
        ? "Der Microsoft Access Token ist abgelaufen oder ungültig. Access Tokens haben normalerweise eine Lebensdauer von 1 Stunde."
        : "Unbekannter Fehler bei der Xbox User Token Anfrage",
      suggestion: isTokenExpired
        ? "Gehen Sie zu 'Plattformen' → 'Quick Connect' → 'Xbox Live' für einen neuen Access Token"
        : "Überprüfen Sie die API-Dokumentation und Token-Format",
      next_steps: [
        "1. Neue Xbox-Verbindung über Plattformen-Seite erstellen",
        "2. Sofort nach der Verbindung den Token auf der Test-Seite verwenden",
        "3. Für permanente Lösung: Refresh Token System implementieren"
      ],
      documentation: "https://docs.microsoft.com/en-us/gaming/xbox-live/api-ref/xbox-live-rest/additional/httpstatus"
    });
  }
});

// Test endpoint to verify configuration
router.get("/test", async (req, res) => {
  try {
    res.json({ 
      message: "Xbox API Konfiguration", 
      redirect_uri: REDIRECT_URI,
      client_configured: !!(CLIENT_ID && CLIENT_SECRET),
      environment: process.env.NODE_ENV,
      domain: process.env.REPLIT_DEV_DOMAIN
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;