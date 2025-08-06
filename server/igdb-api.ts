import type { Game } from "@shared/schema";

interface IGDBGame {
  id: number;
  name: string;
  summary?: string;
  genres?: Array<{ name: string }>;
  first_release_date?: number;
  cover?: { url: string };
  rating?: number;
}

interface IGDBAccessToken {
  access_token: string;
  expires_in: number;
  token_type: string;
}

export class IGDBApi {
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

  constructor(
    private clientId: string = process.env.IGDB_CLIENT_ID || '',
    private clientSecret: string = process.env.IGDB_CLIENT_SECRET || ''
  ) {}

  private async getAccessToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return this.accessToken;
    }

    const response = await fetch('https://id.twitch.tv/oauth2/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: this.clientId,
        client_secret: this.clientSecret,
        grant_type: 'client_credentials',
      }),
    });

    if (!response.ok) {
      throw new Error(`Failed to get IGDB access token: ${response.status}`);
    }

    const data: IGDBAccessToken = await response.json();
    this.accessToken = data.access_token;
    this.tokenExpiry = Date.now() + (data.expires_in - 300) * 1000; // Refresh 5 minutes early

    return this.accessToken;
  }

  private async makeRequest(endpoint: string, query: string): Promise<any[]> {
    const accessToken = await this.getAccessToken();

    const response = await fetch(`https://api.igdb.com/v4/${endpoint}`, {
      method: 'POST',
      headers: {
        'Client-ID': this.clientId,
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: query,
    });

    if (!response.ok) {
      throw new Error(`IGDB API request failed: ${response.status}`);
    }

    return response.json();
  }

  async searchGame(title: string): Promise<IGDBGame | null> {
    try {
      // Clean title for better matching
      const cleanTitle = title
        .replace(/[™®©]/g, '') // Remove trademark symbols
        .replace(/\s+/g, ' ') // Normalize spaces
        .trim();

      const query = `
        search "${cleanTitle}";
        fields id, name, summary, genres.name, first_release_date, cover.url, rating;
        limit 1;
      `;

      const results = await this.makeRequest('games', query);
      return results.length > 0 ? results[0] : null;
    } catch (error) {
      console.error(`Failed to search for game "${title}":`, error);
      return null;
    }
  }

  async batchEnrichGames(games: Game[]): Promise<Map<string, Partial<Game>>> {
    const enrichmentData = new Map<string, Partial<Game>>();
    const rateLimitDelay = 250; // 4 requests per second limit

    console.log(`Starting IGDB enrichment for ${games.length} games...`);

    for (let i = 0; i < games.length; i++) {
      const game = games[i];
      
      try {
        console.log(`Enriching ${i + 1}/${games.length}: ${game.title}`);
        
        const igdbGame = await this.searchGame(game.title);
        
        if (igdbGame) {
          const enrichment: Partial<Game> = {
            description: igdbGame.summary,
            genre: igdbGame.genres?.[0]?.name,
            igdbId: igdbGame.id,
            igdbRating: igdbGame.rating ? Math.round(igdbGame.rating) : null,
          };

          // Handle cover image URL formatting
          if (igdbGame.cover?.url) {
            enrichment.coverImage = `https:${igdbGame.cover.url.replace('t_thumb', 't_cover_big')}`;
          }

          // Handle release date
          if (igdbGame.first_release_date) {
            enrichment.releaseDate = new Date(igdbGame.first_release_date * 1000);
          }

          enrichmentData.set(game.id, enrichment);
          console.log(`✓ Enriched: ${game.title} (Genre: ${enrichment.genre})`);
        } else {
          console.log(`? No match found for: ${game.title}`);
        }

        // Rate limiting
        if (i < games.length - 1) {
          await new Promise(resolve => setTimeout(resolve, rateLimitDelay));
        }

      } catch (error) {
        console.error(`Error enriching game "${game.title}":`, error);
      }
    }

    console.log(`IGDB enrichment completed: ${enrichmentData.size}/${games.length} games enriched`);
    return enrichmentData;
  }
}

export const igdbApi = new IGDBApi();