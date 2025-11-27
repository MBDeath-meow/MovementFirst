# Движение Первых - Youth Achievement Platform

## Overview

This is a full-stack web application built for "Движение Первых" (Movement of the First), a Russian youth organization platform. The application serves as a gamified achievement system where users can complete tasks, earn reputation points, level up, and compete on leaderboards. It features user authentication, task management, achievement tracking, and social elements like leaderboards.

The platform is designed to engage youth by providing structured activities and recognition through a points-based system with visual progress indicators and competitive elements.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript for type safety and modern development
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query (React Query) for server state management and caching
- **UI Framework**: Radix UI components with custom styling for accessibility and consistency
- **Styling**: Tailwind CSS with CSS custom properties for theming support
- **Form Handling**: React Hook Form with Zod validation for type-safe form management
- **Build Tool**: Vite for fast development and optimized production builds

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Authentication**: Passport.js with local strategy using scrypt for password hashing
- **Session Management**: Express sessions with PostgreSQL session store
- **API Design**: RESTful endpoints following conventional HTTP methods
- **TypeScript**: Full-stack TypeScript for type consistency across client and server

### Data Storage Solutions
- **Database**: PostgreSQL as the primary database
- **Database Client**: Neon serverless PostgreSQL client for cloud deployment
- **ORM**: Drizzle ORM for type-safe database queries and schema management
- **Schema Validation**: Drizzle-Zod integration for runtime type validation
- **Migrations**: Drizzle Kit for database schema migrations

### Database Schema Design
- **Users Table**: Stores user credentials, reputation points, level, and avatar
- **Tasks Table**: Defines available tasks with categories, descriptions, difficulty, and reputation rewards
- **Achievements Table**: Tracks completed tasks by users with timestamps
- **Relationships**: Foreign key relationships between users and achievements, achievements and tasks

### Authentication and Authorization
- **Strategy**: Session-based authentication using Passport.js local strategy
- **Password Security**: Scrypt hashing with salt for secure password storage
- **Session Storage**: PostgreSQL-backed session store for scalability
- **Route Protection**: Middleware-based authentication checks for protected routes
- **Frontend Guards**: React components for protecting routes and handling auth state

### Task and Achievement System
- **Task Categories**: Organized task system with difficulty levels and reputation rewards
- **Gamification**: Points-based progression with user levels and visual progress bars
- **Achievement Tracking**: Persistent record of completed tasks with timestamps
- **Leaderboard**: Ranking system based on total reputation points earned

### External Dependencies

- **Database Hosting**: Neon serverless PostgreSQL for cloud database hosting
- **UI Components**: Radix UI primitives for accessible, unstyled components
- **Icons**: Lucide React for consistent iconography
- **Date Handling**: date-fns for date formatting and manipulation
- **Development Tools**: ESBuild for server bundling, TSX for TypeScript execution
- **Session Store**: connect-pg-simple for PostgreSQL session persistence

The application uses a monorepo structure with shared TypeScript types and schemas between client and server, ensuring type safety across the entire stack. The build process creates optimized bundles for both the React frontend and Node.js backend.

### Recent Enhancements (September 2025)

#### Bug Reporting System
- **User Feature**: "Сообщить об ошибке" button next to task execution buttons
- **Admin Panel**: New "Багрепорты" section for managing user reports
- **Database**: bug_reports table with status tracking (pending → reviewed → resolved)
- **Security**: Fixed password hash exposure in admin API endpoints

#### AI Chat Assistant
- **Integration**: OpenAI API with GPT-4o model  
- **UI**: Floating chat widget in bottom-right corner for authenticated users
- **Functionality**: Context-aware assistant for service questions and idea generation
- **Features**: Real-time messaging, typing indicators, error handling, mobile-responsive design
- **Authorization**: Available only to logged-in users for personalized experience