# Light Up Norwin - Admin Dashboard

## Overview

This is an admin dashboard application for managing the "Light Up Norwin" community event. The application provides tools for managing event participants, vendors, and check-ins. It features a React frontend with a sidebar navigation system and an Express backend that proxies requests to a Google Apps Script API for data operations.

The dashboard includes five main views:
- **Overview**: Event statistics and quick action buttons for sending emails and generating reports
- **Participants**: List and manage event participants with filtering and search
- **Vendors**: Manage vendor applications including approval/rejection workflows
- **Payments**: Year-based Square payment data (Sponsors/Participants/Vendors)
- **Check-In Monitor**: Real-time view of participant and vendor check-ins

### Authentication
- Uses Replit Auth (OpenID Connect) for login
- Only `lightupnorwin@gmail.com` is authorized as admin
- All API routes are protected with `isAuthenticated` + `isAdmin` middleware
- Auth files in `server/replit_integrations/auth/`, schema in `shared/models/auth.ts`
- Client-side auth gating in `App.tsx` via `useAuth` hook
- Unauthenticated users see a login page; non-admin users see an access denied page

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state and caching
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming (light/dark mode support)
- **Build Tool**: Vite for development and production builds

The frontend follows a component-based architecture with:
- Pages located in `client/src/pages/`
- Reusable UI components in `client/src/components/ui/`
- Custom application components in `client/src/components/`
- Hooks in `client/src/hooks/`
- Utility functions and API client in `client/src/lib/`

### Backend Architecture
- **Framework**: Express 5 running on Node.js
- **API Pattern**: REST API that proxies to an external Google Apps Script backend
- **Development**: Vite middleware for HMR during development
- **Production**: Static file serving from built assets

The server acts primarily as a proxy layer, forwarding API requests to `APPS_SCRIPT_API_BASE_URL`. Mock data is provided as fallback when the external API is unavailable.

### Data Layer
- **ORM**: Drizzle ORM configured for PostgreSQL
- **Schema**: Defined in `shared/schema.ts` using Zod for validation
- **Database**: PostgreSQL (requires `DATABASE_URL` environment variable)
- **Storage Interface**: Abstracted through `IStorage` interface in `server/storage.ts`

Current schema includes types for:
- Overview statistics
- Participants (with status: registered, confirmed, checked-in, no-show)
- Vendors (with status: pending, approved, rejected)
- Check-ins

### Key Design Patterns
- **Shared Types**: TypeScript types shared between frontend and backend via `shared/` directory
- **Path Aliases**: `@/` for client source, `@shared/` for shared code
- **Theme System**: CSS variables with light/dark mode toggle stored in localStorage
- **API Client**: Centralized fetch wrapper with error handling in `queryClient.ts`

## External Dependencies

### Required Environment Variables
- `APPS_SCRIPT_API_BASE_URL`: Base URL for the Google Apps Script Web App API (optional, falls back to demo mode with mock data)
- `APPS_SCRIPT_API_KEY`: API key sent with requests to authenticate with the Apps Script backend (optional, required when APPS_SCRIPT_API_BASE_URL is set)

Note: When either environment variable is not set, the dashboard runs in demo mode showing sample data. A banner is displayed to indicate demo mode.

### API Request Format
- **GET requests**: `${BASE_URL}?path=<endpoint>&key=${KEY}` where endpoint is: overview, participants, vendors, checkins-latest
- **POST requests**: JSON body with `{ key, action, ...payload }` where action is: vendor_approve, vendor_reject, send_participant_checkin_links, send_vendor_checkin_links, run_placards, reconcile_payments

### Third-Party Services
- **Google Apps Script**: External API for participant/vendor data and actions (sending emails, generating placards, processing payments)
- **PostgreSQL**: Database for persistent storage

### Key NPM Packages
- **UI**: Radix UI primitives, Lucide icons, Tailwind CSS, class-variance-authority
- **Data**: TanStack React Query, Drizzle ORM, Zod validation
- **Backend**: Express 5, connect-pg-simple for sessions
- **Build**: Vite, esbuild, TypeScript