// Using native fetch API available in Node.js 18+

export interface BattleNetConfig {
  clientId: string;
  clientSecret: string;
  region?: string; // us, eu, kr, tw, cn
}

export interface BattleNetGame {
  title: string;
  appId: string;
  playtimeMinutes: number;
  lastPlayed: Date | null;
  achievements: number;
  coverImage: string;
}

export default class BattleNetAPI {
  private config: BattleNetConfig;
  private accessToken: string | null = null;
  private tokenExpiry: Date | null = null;

  constructor(config: BattleNetConfig) {
    this.config = {
      region: 'eu',
      ...config
    };
  }

  async testConnection(): Promise<boolean> {
    try {
      const token = await this.getAccessToken();
      // Simple connection test - if we got a token, connection works
      return token !== null;
    } catch (error) {
      console.error('Battle.net API connection test failed:', error);
      return false;
    }
  }

  private async getAccessToken(): Promise<string> {
    if (this.accessToken && this.tokenExpiry && new Date() < this.tokenExpiry) {
      return this.accessToken;
    }

    const tokenUrl = `https://${this.config.region}.battle.net/oauth/token`;
    const credentials = Buffer.from(`${this.config.clientId}:${this.config.clientSecret}`).toString('base64');

    try {
      console.log(`Getting Battle.net access token from: ${tokenUrl}`);
      console.log(`Using Client ID: ${this.config.clientId.substring(0, 10)}...`);
      
      const response = await fetch(tokenUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${credentials}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: 'grant_type=client_credentials'
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Battle.net token error:', response.status, errorText);
        throw new Error(`Battle.net OAuth error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json() as any;
      this.accessToken = data.access_token;
      this.tokenExpiry = new Date(Date.now() + (data.expires_in * 1000));
      
      console.log('Battle.net access token obtained successfully');
      return this.accessToken;
    } catch (error) {
      console.error('Error getting Battle.net access token:', error);
      throw error;
    }
  }

  private async makeAPICall(endpoint: string): Promise<any> {
    const token = await this.getAccessToken();
    const url = `https://${this.config.region}.api.blizzard.com${endpoint}`;

    try {
      console.log(`Making Battle.net API call to: ${url}`);
      
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Battle.net API error:', response.status, errorText);
        throw new Error(`Battle.net API error: ${response.status} ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`Error calling Battle.net API ${endpoint}:`, error);
      throw error;
    }
  }

  async getWoWCharacterProfile(realmSlug: string, characterName: string): Promise<any> {
    try {
      const endpoint = `/profile/wow/character/${realmSlug}/${characterName.toLowerCase()}`;
      return await this.makeAPICall(endpoint);
    } catch (error) {
      console.error(`Error fetching WoW character ${characterName}:`, error);
      throw error;
    }
  }

  async getDiabloProfile(battleTag: string): Promise<any> {
    try {
      // Diablo IV profile endpoint
      const endpoint = `/d4/profile/${encodeURIComponent(battleTag)}/`;
      return await this.makeAPICall(endpoint);
    } catch (error) {
      console.error(`Error fetching Diablo profile ${battleTag}:`, error);
      throw error;
    }
  }

  async getOverwatchProfile(battleTag: string): Promise<any> {
    try {
      // Note: Overwatch 2 API is more limited
      const endpoint = `/overwatch/profile/${encodeURIComponent(battleTag)}/summary`;
      return await this.makeAPICall(endpoint);
    } catch (error) {
      console.error(`Error fetching Overwatch profile ${battleTag}:`, error);
      throw error;
    }
  }

  async getGameCollection(battleTag: string): Promise<BattleNetGame[]> {
    const games: BattleNetGame[] = [];

    try {
      // Try to get data from different game APIs
      // Note: Battle.net doesn't have a unified game library API like Steam
      // We need to check each game separately

      // World of Warcraft - check if player has characters
      try {
        const wowProfile = await this.makeAPICall(`/profile/user/wow`);
        if (wowProfile && wowProfile.wow_accounts) {
          for (const account of wowProfile.wow_accounts) {
            for (const character of account.characters || []) {
              games.push({
                title: `World of Warcraft - ${character.name}`,
                appId: `wow-${character.id}`,
                playtimeMinutes: character.level * 60, // Rough estimate
                lastPlayed: character.last_login_timestamp ? new Date(character.last_login_timestamp) : null,
                achievements: 0,
                coverImage: 'https://blz-contentstack-images.akamaized.net/v3/assets/blt9c12f249ac15c7ec/blt0e563917f6b52a4c/637f42e9ac15c7ec76f9a9ca/WoW_Logo_Final_Lockup_Blue_RGB.png'
              });
            }
          }
        }
      } catch (error) {
        console.log('No WoW data available:', error);
      }

      // Check for other Blizzard games through game-specific APIs
      // This would require the user's BattleTag and appropriate permissions

      console.log(`Found ${games.length} Battle.net games`);
      return games;

    } catch (error) {
      console.error('Error fetching Battle.net game collection:', error);
      throw new Error('Keine Spiele gefunden oder Battle.net-Profil ist privat. Bitte stellen Sie sicher, dass Ihr Battle.net-Profil öffentlich ist und Sie die korrekten Zugangsdaten verwenden.');
    }
  }

  // Helper method to get popular Blizzard games as fallback
  async getPopularBlizzardGames(): Promise<BattleNetGame[]> {
    // Since Battle.net API doesn't provide a complete game library,
    // we can provide popular Blizzard games that users might have
    return [
      {
        title: 'World of Warcraft',
        appId: 'wow',
        playtimeMinutes: 0,
        lastPlayed: null,
        achievements: 0,
        coverImage: 'https://blz-contentstack-images.akamaized.net/v3/assets/blt9c12f249ac15c7ec/blt0e563917f6b52a4c/637f42e9ac15c7ec76f9a9ca/WoW_Logo_Final_Lockup_Blue_RGB.png'
      },
      {
        title: 'Overwatch 2',
        appId: 'overwatch2',
        playtimeMinutes: 0,
        lastPlayed: null,
        achievements: 0,
        coverImage: 'https://blz-contentstack-images.akamaized.net/v3/assets/blt9c12f249ac15c7ec/blt1a87211b2167a395/634f9db7ac15c7ec76f9b5b0/OW2_Logo_Lockup_Full-Color_Dark-Bkgd.png'
      },
      {
        title: 'Diablo IV',
        appId: 'diablo4',
        playtimeMinutes: 0,
        lastPlayed: null,
        achievements: 0,
        coverImage: 'https://blz-contentstack-images.akamaized.net/v3/assets/blt9c12f249ac15c7ec/blt4c8e353599b4cedc/637f42e9ac15c7ec76f9a9c8/D4_Logo_Final_Lockup_Red_RGB.png'
      },
      {
        title: 'Hearthstone',
        appId: 'hearthstone',
        playtimeMinutes: 0,
        lastPlayed: null,
        achievements: 0,
        coverImage: 'https://blz-contentstack-images.akamaized.net/v3/assets/blt9c12f249ac15c7ec/bltf64e5da5e1b67e70/637f42e9ac15c7ec76f9a9c6/HS_Logo_Final_Lockup_Blue_RGB.png'
      },
      {
        title: 'StarCraft II',
        appId: 'starcraft2',
        playtimeMinutes: 0,
        lastPlayed: null,
        achievements: 0,
        coverImage: 'https://blz-contentstack-images.akamaized.net/v3/assets/blt9c12f249ac15c7ec/blt8e9c9b2e9c4c8c4c/637f42e9ac15c7ec76f9a9c8/SC2_Logo_Final_Lockup_Blue_RGB.png'
      }
    ];
  }
}