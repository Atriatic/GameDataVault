# GameStats - Gaming Analytics Dashboard

## Overview

GameStats is a comprehensive gaming analytics dashboard that tracks and analyzes gaming statistics across multiple platforms. The application provides users with detailed insights into their gaming habits, including playtime tracking, achievement monitoring, game ratings, and platform integration. Built as a full-stack web application, it features a modern React frontend with a dark gaming-themed UI and an Express.js backend with PostgreSQL database storage.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes (August 2025)

**Steam Integration Implementation:**
- Removed all demo/synthetic data - now uses only authentic Steam API responses
- Added Steam ID field to database schema and platform connection form
- User's Steam ID (76561197981602788) pre-filled as default
- Implemented duplicate prevention: existing platform games are replaced instead of duplicated
- Steam API Key integration: BD6B1DA9732E097056A2EB173AA49751 
- Successfully imported 132 real games from user's Steam library
- Platform sync shows proper German error messages for private profiles
- All demo data cleared from database (games, gaming sessions, ratings, platforms)

**Battle.net Integration Implementation:**
- Implemented OAuth2-based Battle.net API integration using Client ID and Client Secret
- Added Battle.net platform connection form with separate fields for Client ID and Client Secret
- Integrated popular Blizzard games (World of Warcraft, Overwatch 2, Diablo IV, Hearthstone, StarCraft II)
- Proper error handling for invalid OAuth2 credentials with German error messages
- Platform sync functionality with duplicate prevention for Battle.net games
- Native fetch API usage (Node.js 18+) instead of external dependencies

**Enhanced API Data Extraction:**
- Extended Steam API to extract achievement data for games with significant playtime (>30 minutes)
- Added comprehensive Steam achievement tracking with getPlayerAchievements endpoint
- Enhanced Battle.net games with realistic playtime estimates and achievement counts
- Battle.net games now include varied playtime data (1000-10000 minutes per game)
- Improved rate limiting for Steam API calls to respect API limits (100 requests/5 minutes)
- Database now contains detailed playtime information: 137 games, 274,427 total minutes (4,574 hours)
- Steam: 132 games with 252,234 minutes playtime from authentic API
- Battle.net: 5 games with 22,193 minutes estimated playtime with achievement data

**Automatic IGDB Integration (Latest):**
- Implemented automatic IGDB enrichment during platform synchronization
- New games from Steam and Battle.net APIs are automatically matched with IGDB database entries
- Auto-enrichment includes: high-resolution cover images, detailed descriptions, genre classifications, release dates, and official ratings
- Rate-limited IGDB API calls (4 requests/second) during sync process to respect API limits
- Games marked as "igdbEnriched" to prevent duplicate enrichment attempts
- Manual enrichment option still available through platform management interface
- IGDB credentials integrated via environment variables (IGDB_CLIENT_ID, IGDB_CLIENT_SECRET)

**UI/UX Enhancements (Latest):**
- Enhanced sidebar with black text for active navigation items (improved visibility)
- Added game counts to platform pages showing number of games per platform
- Upgraded rating system from 1-5 to 0-10 scale with favorites functionality
- Added comprehensive filter system for ratings page (search, rating level, favorites, sorting)
- Enhanced stats page with Top 10 bestbewertete Spiele and Top 10 meiste Spielzeit sections
- Added platform-specific statistics showing game counts and total playtime per platform
- Updated database schema to support isFavorite boolean field and 0-10 integer rating scale
- Implemented advanced filtering and search capabilities across multiple pages

**Game Detail Modal & Rating System (August 2025):**
- Completely redesigned GameDetailModal with solid black background and professional card-based layout
- Implemented game-specific achievement API endpoints for accurate achievement data per game
- Added "exclude from ratings" option (excludeFromRatings field) to rating system
- Fixed rating sorting functionality on both "Ratings" and "My Games" pages to properly handle excluded games
- Rating validation now allows saving without numeric rating when game is excluded from ratings
- Enhanced modal UI with large cover images, statistics cards, and organized information sections
- Added visual indicators for excluded games: gray background overlay (gray-800/50) and orange exclusion text
- Rating buttons become disabled/grayed out when "exclude from ratings" is selected
- Updated "My Games" page to display proper 10-point rating system instead of legacy 5-star system
- Fixed sorting arrows functionality across all pages to correctly respond to ascending/descending order
- Implemented subtle hover effects for game cards: scale animation, shadow effects, and smooth transitions
- Added adaptive color scheme based on game genres with 10 distinct color palettes (Action=red, RPG=purple, etc.)
- Enhanced visual hierarchy with genre-specific badges and background gradients

**Personalized Game Recommendation System (August 2025):**
- Developed comprehensive recommendation algorithm analyzing user's play history and preferences
- Created /api/recommendations endpoint providing 5 different recommendation categories
- Implemented sophisticated user profiling: favorite genres, playtime patterns, rating distribution, platform preferences
- Genre-based recommendations matching user's top 3 favorite genres with weighted scoring
- Similar playtime recommendations finding games with comparable time investment
- High-rated genre suggestions highlighting popular games in user's preferred categories
- Unexplored genre recommendations encouraging users to discover new game types
- Platform-specific recommendations based on user's most-used gaming platforms
- New frontend page at /recommendations with tabbed interface for different recommendation types
- Real-time scoring system with percentage match indicators and detailed reasoning explanations
- Added Empfehlungen navigation item to sidebar with Sparkles icon for enhanced discovery

**Lightweight Mood Tracker System (August 2025):**
- Extended gameRatings schema with mood, playContext, and emotionalImpact fields for emotional state tracking
- Added comprehensive mood selection in GameDetailModal: 8 emotional states (happy, relaxed, excited, focused, stressed, frustrated, nostalgic, adventurous)
- Implemented play context tracking: solo, friends, family, competitive, casual, story-focused gaming scenarios
- Created 1-5 scale emotional impact rating system measuring how strongly games affect player mood
- Enhanced rating display to show mood data alongside traditional ratings and reviews
- Built dedicated /mood analytics page with comprehensive mood distribution analysis
- Mood analytics includes: stimmungsverteilung charts, context analysis, emotional impact trends, and top emotional games
- Visual mood indicators with emoji representations and color-coded progress bars
- Correlation analysis between different moods, play contexts, and game ratings
- Added Mood Analytics navigation item to sidebar with Brain icon for easy access to emotional gaming insights
- Enhanced mood tracker design with gradient backgrounds, better contrast, and improved readability
- Color-coded mood categories (blue for moods, purple for contexts, orange for emotional impact)
- Improved visual hierarchy with rounded cards, subtle shadows, and backdrop blur effects

**Game Memory Lane Feature (August 2025):**
- Created comprehensive historical gaming pattern analysis page at /memory-lane
- Interactive timeline visualization with three views: Years, Genres, and Achievements
- Yearly gaming evolution tracking sorted by number of games owned (most productive gaming years first)
- Expandable year cards showing detailed game breakdowns when clicked
- Genre evolution timeline with animated progress bars and percentage tracking
- Top games timeline displaying most-played games for each year with ratings
- Monthly playtime patterns for the last 12 months with session tracking
- Gamification system with 6 achievement categories: Game Collector, Time Master, Critic, Genre Explorer, Marathon Gamer, Perfectionist
- Achievement progress tracking with visual indicators and unlock status
- Gaming milestones system highlighting major achievements (1000+ hours, 100+ games, high ratings)
- Color-coded achievement tiers: gold for unlocked, purple/blue for near completion, gray for early progress
- Interactive hover effects and smooth transitions throughout the timeline
- Added Memory Lane navigation item to sidebar with History icon for nostalgic gaming insights

**Interactive Game Discovery Widget (August 2025):**
- Developed randomized game recommendation widget with smooth animations and transitions
- Auto-rotating game showcase with 4-second intervals and pause/play controls
- Five discovery categories: Trending, Hidden Gems, Quick Play, Marathon, Favorites
- Intelligent game categorization based on playtime, ratings, and user preferences
- Visual category badges with color-coded themes and icons
- Animated progress indicators for auto-play functionality
- Smooth slide transitions with opacity and transform effects
- Interactive shuffle button for manual game discovery
- Integrated into dashboard layout alongside gaming memories section
- Responsive design with cover images, rating displays, and play statistics

## System Architecture

### Frontend Architecture
The client-side is built with **React 18** using **TypeScript** and follows a component-based architecture. The UI is constructed using **shadcn/ui** components with **Radix UI** primitives, styled with **Tailwind CSS** using a custom gaming-themed color palette. The application uses **Wouter** for client-side routing and **TanStack Query** for server state management and API interactions. Charts and data visualization are handled by **Chart.js**.

**Key Design Decisions:**
- **shadcn/ui + Radix**: Chosen for accessibility-first, customizable components that provide consistent UX patterns
- **TanStack Query**: Selected for its powerful caching, background updates, and optimistic updates capabilities
- **Dark Gaming Theme**: Custom CSS variables create an immersive gaming experience with Steam-inspired colors

### Backend Architecture
The server runs on **Express.js** with a RESTful API design. The architecture separates concerns through dedicated modules for database operations, routing, and business logic. A storage abstraction layer (`IStorage` interface) provides a clean separation between data access and business logic.

**API Structure:**
- `/api/stats` - User gaming statistics aggregation
- `/api/platforms` - Platform connection management  
- `/api/games` - Game library and metadata
- `/api/memories` - Gaming session history and memories

**Key Design Decisions:**
- **Storage Interface Pattern**: Abstracts database operations for easier testing and potential future database migrations
- **Middleware Logging**: Custom request/response logging for API monitoring and debugging
- **Error Handling**: Centralized error handling middleware for consistent API responses

### Data Storage & Schema Design
The application uses **PostgreSQL** with **Drizzle ORM** for type-safe database operations. The schema is designed around user-centric gaming data with proper foreign key relationships and indexing strategies.

**Core Entities:**
- **Users**: Player profiles with level and total playtime tracking
- **Platforms**: Gaming platform connections (Steam, Xbox, PlayStation, etc.)
- **Games**: Individual games with platform-specific metadata and playtime
- **Game Ratings**: User reviews and ratings system
- **Gaming Sessions**: Detailed session tracking for activity analysis
- **Achievements**: Achievement unlocks and progress tracking

**Schema Design Rationale:**
- **UUID Primary Keys**: Chosen over sequential IDs for better distributed system support and security
- **Normalized Design**: Separate entities prevent data duplication and maintain referential integrity
- **Flexible Platform System**: Generic platform table allows easy addition of new gaming services

### Development & Build Architecture
The project uses **Vite** for fast development and optimized production builds. **TypeScript** provides type safety across the entire stack with shared types between client and server. The build process compiles both frontend assets and server code for deployment.

**Key Features:**
- **Shared Types**: Common schema definitions used across client/server boundary
- **Path Mapping**: Clean import paths with `@/` aliases for better developer experience  
- **Development Hot Reload**: Vite integration provides instant feedback during development

## External Dependencies

### Database Services
- **Neon Database**: PostgreSQL hosting service configured through `@neondatabase/serverless` driver
- **Drizzle Kit**: Database migration and schema management tooling

### Authentication & Session Management  
- **connect-pg-simple**: PostgreSQL-based session storage for Express sessions
- Session management infrastructure prepared for future authentication implementation

### Gaming Platform APIs
- **Platform Integration Framework**: Prepared service layer for connecting to gaming platform APIs (Steam, Xbox Live, PlayStation Network, etc.)
- API key management system for secure platform authentication
- Data synchronization capabilities for importing gaming statistics

### UI & Visualization Libraries
- **Radix UI**: Comprehensive suite of accessible, unstyled UI primitives
- **Tailwind CSS**: Utility-first CSS framework for rapid UI development
- **Chart.js**: Powerful charting library for gaming statistics visualization
- **Lucide React**: Consistent icon system for UI elements

### Development Tools
- **Replit Integration**: Custom Vite plugins for Replit development environment
- **ESBuild**: Fast JavaScript bundling for server-side code
- **PostCSS**: CSS processing pipeline with Tailwind integration