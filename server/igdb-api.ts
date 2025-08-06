import { Game } from '@shared/schema';

interface IGDBGame {
  id: number;
  name: string;
  summary?: string;
  storyline?: string;
  cover?: {
    id: number;
    url: string;
  };
  screenshots?: Array<{
    id: number;
    url: string;
  }>;
  genres?: Array<{
    id: number;
    name: string;
  }>;
  platforms?: Array<{
    id: number;
    name: string;
  }>;
  release_dates?: Array<{
    date: number;
    platform: number;
  }>;
  rating?: number;
  rating_count?: number;
  aggregated_rating?: number;
  aggregated_rating_count?: number;
  first_release_date?: number;
}

export class IGDBApi {
  private clientId: string;
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

  constructor() {
    this.clientId = process.env.IGDB_CLIENT_ID || '';
    if (!this.clientId) {
      console.warn('IGDB_CLIENT_ID not found in environment variables');
    }
  }

  private async getAccessToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return this.accessToken;
    }

    const clientSecret = process.env.IGDB_CLIENT_SECRET;
    if (!clientSecret || !this.clientId) {
      throw new Error('IGDB credentials not configured');
    }

    try {
      const response = await fetch(`https://id.twitch.tv/oauth2/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: this.clientId,
          client_secret: clientSecret,
          grant_type: 'client_credentials'
        }),
      });

      if (!response.ok) {
        throw new Error(`Token request failed: ${response.status}`);
      }

      const data = await response.json();
      this.accessToken = data.access_token;
      this.tokenExpiry = Date.now() + (data.expires_in * 1000) - 60000; // 1 minute buffer

      console.log('✓ IGDB access token obtained');
      return this.accessToken;
    } catch (error) {
      console.error('Failed to get IGDB access token:', error);
      throw error;
    }
  }

  private async makeRequest(endpoint: string, query: string): Promise<any> {
    const token = await this.getAccessToken();
    
    const response = await fetch(`https://api.igdb.com/v4/${endpoint}`, {
      method: 'POST',
      headers: {
        'Client-ID': this.clientId,
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: query,
    });

    if (!response.ok) {
      throw new Error(`IGDB API error: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  async searchGameByTitle(title: string): Promise<IGDBGame | null> {
    try {
      const cleanTitle = title.replace(/[®™©]/g, '').trim();
      
      const query = `
        search "${cleanTitle}";
        fields id, name, summary, storyline, cover.url, screenshots.url, genres.name, 
               platforms.name, release_dates.date, rating, rating_count, 
               aggregated_rating, aggregated_rating_count, first_release_date;
        limit 1;
      `;

      const results = await this.makeRequest('games', query);
      
      if (results && results.length > 0) {
        console.log(`✓ Found IGDB data for: ${title}`);
        return results[0];
      }

      return null;
    } catch (error) {
      console.error(`Error searching IGDB for "${title}":`, error);
      return null;
    }
  }

  async enrichGameData(game: Game): Promise<Partial<Game>> {
    if (!this.clientId) {
      return {};
    }

    try {
      const igdbData = await this.searchGameByTitle(game.title);
      
      if (!igdbData) {
        return {};
      }

      const enrichedData: Partial<Game> = {};

      // Add description if not present
      if (!game.description && igdbData.summary) {
        enrichedData.description = igdbData.summary;
      }

      // Add cover image if not present
      if (!game.coverImage && igdbData.cover?.url) {
        enrichedData.coverImage = igdbData.cover.url.replace('t_thumb', 't_cover_big');
      }

      // Add genre information
      if (igdbData.genres && igdbData.genres.length > 0) {
        enrichedData.genre = igdbData.genres[0].name;
      }

      // Add release date if available
      if (!game.releaseDate && igdbData.first_release_date) {
        enrichedData.releaseDate = new Date(igdbData.first_release_date * 1000);
      }

      return enrichedData;
    } catch (error) {
      console.error(`Error enriching game data for "${game.title}":`, error);
      return {};
    }
  }

  async batchEnrichGames(games: Game[]): Promise<Map<string, Partial<Game>>> {
    const enrichedData = new Map<string, Partial<Game>>();
    
    console.log(`Starting IGDB enrichment for ${games.length} games...`);
    
    for (let i = 0; i < games.length; i++) {
      const game = games[i];
      
      try {
        const enrichment = await this.enrichGameData(game);
        if (Object.keys(enrichment).length > 0) {
          enrichedData.set(game.id, enrichment);
        }

        // Rate limiting: 4 requests per second
        if (i < games.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 250));
        }
        
        if ((i + 1) % 10 === 0) {
          console.log(`Enriched ${i + 1}/${games.length} games...`);
        }
      } catch (error) {
        console.error(`Failed to enrich game ${game.title}:`, error);
      }
    }
    
    console.log(`✓ IGDB enrichment completed: ${enrichedData.size} games enhanced`);
    return enrichedData;
  }
}

export const igdbApi = new IGDBApi();