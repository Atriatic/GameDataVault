# GameStats - Gaming Analytics Dashboard

## Overview
GameStats is a comprehensive gaming analytics dashboard designed to track and analyze user gaming statistics across multiple platforms. Its primary purpose is to provide users with detailed insights into their gaming habits, including playtime tracking, achievement monitoring, game ratings, and seamless platform integration. This full-stack web application features a modern React frontend with a dark gaming-themed UI and an Express.js backend utilizing PostgreSQL for data storage. The project aims to offer a personalized and in-depth view of a user's gaming journey, enriching their experience by making their data actionable and discoverable.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The client-side is built with React 18 and TypeScript, employing a component-based architecture. The UI leverages `shadcn/ui` components built on `Radix UI` primitives, styled with `Tailwind CSS` using a custom dark gaming-themed color palette inspired by Steam. `Wouter` handles client-side routing, and `TanStack Query` manages server state and API interactions, offering powerful caching and optimistic updates. Data visualizations are rendered using `Chart.js`.

### Backend Architecture
The server operates on Express.js, providing a RESTful API. Its architecture ensures separation of concerns through dedicated modules for database operations, routing, and business logic. A key design is the `IStorage` interface, which abstracts database operations for enhanced modularity and testability. The API structure includes endpoints for `/api/stats` (user statistics), `/api/platforms` (platform connection management), `/api/games` (game library and metadata), `/api/memories` (gaming session history), and `/api/recommendations` (personalized game recommendations).

### Data Storage & Schema Design
The application uses PostgreSQL with Drizzle ORM for type-safe database interactions. The schema is designed around user-centric gaming data, incorporating UUID primary keys for distributed system support and security. Core entities include Users, Platforms, Games, Game Ratings (supporting a 0-10 scale, favorites, and exclusion options, along with mood, play context, and emotional impact tracking), Gaming Sessions, and Achievements. The design is normalized to prevent data duplication and maintain referential integrity, allowing for flexible integration of new gaming services.

### Core Features & Design Decisions
- **Comprehensive API Integration**: Seamless integration with external gaming platforms like Steam, Battle.net, and Xbox Live for importing real game data, including playtime and achievements.
- **Xbox Live OAuth Implementation**: Complete Microsoft Azure OAuth2 integration with popup-based authentication, automatic token processing (Microsoft → Xbox Live → XSTS), and profile extraction for Xbox Gaming platform.
- **Xbox User Token API**: Dedicated API endpoint for converting Microsoft Access Tokens to Xbox User Tokens following Xbox Live Auth documentation specifications (TokenType=JWT, RelyingParty=http://auth.xboxlive.com, AuthMethod=RPS).
- **Token Management System**: Database storage and retrieval of Microsoft Access Tokens with dedicated test interface at /xbox-test for API validation and token lifecycle management.
- **Automatic IGDB Enrichment**: New games from platform APIs are automatically enriched with high-resolution cover images, descriptions, genres, release dates, and ratings from IGDB.
- **Advanced Rating System**: A 0-10 scale rating system with favorites and an "exclude from ratings" option, complemented by a lightweight mood tracker system for emotional state, play context, and emotional impact tracking.
- **Personalized Recommendations**: A sophisticated recommendation algorithm analyzes user history (genres, playtime, ratings, platforms) to provide diverse game suggestions across multiple categories.
- **Game Detail Modal**: Redesigned to provide detailed game information, achievement data, and integrated rating/mood tracking, with visual indicators for excluded games and genre-adaptive color schemes.
- **Gaming Memory Lane**: A dedicated page for historical gaming pattern analysis, featuring an interactive timeline for yearly evolution, genre trends, monthly playtime, and a gamification system with achievement tracking.
- **Interactive Game Discovery Widget**: A randomized game recommendation widget with auto-rotating showcases across various discovery categories.
- **UI/UX Enhancements**: Significant focus on a dark, gaming-themed UI with improved navigation, comprehensive filtering and search capabilities, and subtle interactive elements for enhanced user engagement.

## External Dependencies

### Database Services
- **Neon Database**: PostgreSQL hosting service used for data persistence.
- **Drizzle ORM & Kit**: Type-safe ORM for database operations and schema management.

### Gaming Platform APIs
- **Steam Web API**: Used for fetching user game libraries, playtime, and achievement data.
- **Battle.net API**: Integrated for Blizzard game data, utilizing OAuth2 for authentication.
- **IGDB API**: Utilized for enriching game metadata, including cover images, descriptions, and genres.

### UI & Visualization Libraries
- **shadcn/ui**: Component library built on Radix UI for accessible and customizable UI elements.
- **Radix UI**: Unstyled UI primitives providing foundational components.
- **Tailwind CSS**: Utility-first CSS framework for rapid styling.
- **Chart.js**: Library for creating dynamic and interactive data visualizations.
- **Lucide React**: Icon library for consistent UI elements.

### Development Tools
- **Vite**: Build tool for fast development and optimized production builds.
- **TypeScript**: Provides type safety across the entire stack.