# Ecosystem

A modern monorepo for the Ecosystem platform built with Next.js 14, TypeScript, and Turbo.

## 🚀 Features

- **Multi-tenant Architecture**: Support for multiple clients with isolated data
- **Role-Based Access Control**: Fine-grained permissions for different user roles
- **Modular Design**: Feature-based architecture for better code organization
- **Type Safety**: Full TypeScript support throughout the codebase
- **Modern UI**: Built with TailwindCSS and custom design system
- **Supabase Backend**: Authentication and real-time database
- **Monorepo**: Shared code across multiple applications

## 🏗️ Project Structure

```
ecosystem/
├── apps/
│   └── web/                          # Next.js 14 application
│       ├── public/                   # Static assets
│       │   ├── assets/               # Global assets
│       │   │   ├── icons/            # SVG icons
│       │   │   └── images/           # Global images
│       │   └── favicons/             # Favicon assets
│       ├── src/
│       │   ├── app/                  # Next.js 13+ App Router
│       │   │   ├── (public)/         # Public routes
│       │   │   ├── (protected)/      # Authenticated routes
│       │   │   ├── (admin)/          # Admin-only routes
│       │   │   └── api/              # API routes
│       │   ├── features/             # Feature modules
│       │   │   ├── auth/             # Authentication
│       │   │   ├── clients/          # Client management
│       │   │   ├── sellers/          # Seller portal
│       │   │   └── admin/            # Admin dashboard
│       │   ├── components/           # Shared components
│       │   │   ├── ui/               # Base UI components
│       │   │   └── shared/           # Shared feature components
│       │   ├── lib/                  # Utilities and helpers
│       │   │   ├── api/              # API clients
│       │   │   ├── auth/             # Auth utilities
│       │   │   └── supabase/         # Supabase client
│       │   ├── providers/            # Context providers
│       │   ├── stores/               # State management
│       │   └── types/                # Global TypeScript types
│       ├── tests/                    # Test files
│       └── stories/                  # Component stories
│
├── packages/                         # Shared code
│   ├── database/                     # Database types and migrations
│   │   ├── migrations/              # Database migrations
│   │   ├── seeders/                 # Seed data
│   │   └── types/                   # Database types
│   └── design-system/               # Shared UI components
│       ├── components/              # Reusable components
│       ├── styles/                  # Global styles
│       └── theme/                   # Theme configuration
│
├── infrastructure/                  # Deployment configurations
│   ├── docker/                      # Docker files
│   └── terraform/                   # Infrastructure as Code
│
├── docs/                            # Documentation
│   ├── ADR/                         # Architecture Decision Records
│   ├── API/                         # API documentation
│   └── DEVELOPMENT.md               # Development guide
│
├── .github/                         # GitHub configurations
│   ├── workflows/                   # GitHub Actions
│   └── ISSUE_TEMPLATE/              # Issue templates
│
├── .husky/                          # Git hooks
├── .vscode/                         # VS Code settings
├── public/                          # Global static assets
└── package.json                     # Monorepo configuration
```

## 🛠️ Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript 5
- **Styling**: TailwindCSS 4
- **UI Components**: Custom design system
- **State Management**: Zustand/React Query
- **Backend**: Supabase (Auth, Database, Storage)
- **Testing**: Jest, React Testing Library
- **Linting**: ESLint + Prettier
- **CI/CD**: GitHub Actions
- **Containerization**: Docker
- **Infrastructure**: Vercel (Frontend), Supabase (Backend)

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- pnpm 8+
- Docker (for local development)
- Supabase CLI (for database migrations)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/your-org/ecosystem.git
   cd ecosystem
   ```

2. Install dependencies:
   ```bash
   pnpm install
   ```

3. Set up environment variables:
   ```bash
   cp apps/web/.env.example apps/web/.env.local
   # Update the environment variables as needed
   ```

4. Start the development server:
   ```bash
   pnpm dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## 🧪 Testing

Run the test suite:

```bash
pnpm test
```

Run tests in watch mode:

```bash
pnpm test:watch
```

## 🧹 Linting & Formatting

Check for linting errors:

```bash
pnpm lint
```

Format code:

```bash
pnpm format
```

## 🛠️ Development

### Database Migrations

1. Create a new migration:
   ```bash
   cd packages/database
   pnpm migrate:create migration_name
   ```

2. Run migrations:
   ```bash
   pnpm migrate:up
   ```

### Component Development

Components are developed using Storybook. To start Storybook:

```bash
cd packages/design-system
pnpm storybook
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Next.js](https://nextjs.org/)
- [Supabase](https://supabase.com/)
- [TailwindCSS](https://tailwindcss.com/)
- [Turbo](https://turbo.build/)
- [TypeScript](https://www.typescriptlang.org/)
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ 
- npm 9+

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd ecosystem
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

## 📦 Available Scripts

- `npm run dev` - Start development servers
- `npm run build` - Build all packages and apps
- `npm run lint` - Run linting across all packages
- `npm run test` - Run tests across all packages
- `npm run type-check` - Run TypeScript type checking
- `npm run clean` - Clean build artifacts

## 🏛️ Project Structure

### Apps

- **`apps/web/`** - Main Next.js 14 application with feature-based organization

### Packages

- **`packages/database/`** - Database types, migrations, and seeders
- **`packages/design-system/`** - Shared UI components and design tokens

### Features

The web app is organized by features:

- **`auth/`** - Authentication and authorization
- **`clients/`** - Client management functionality
- **`sellers/`** - Seller management functionality  
- **`admin/`** - Admin-only functionality

### Route Groups

- **`(public)/`** - Public routes (login, landing page)
- **`(protected)/`** - Authenticated user routes
- **`(admin)/`** - Admin-only routes

## 🛠️ Development

See [DEVELOPMENT.md](./docs/DEVELOPMENT.md) for detailed development guidelines.

## 📚 Documentation

- [Development Guide](./docs/DEVELOPMENT.md)
- [API Documentation](./docs/API/)
- [Architecture Decisions](./docs/ADR/)

## 🤝 Contributing

1. Create a feature branch
2. Make your changes
3. Run tests and linting
4. Submit a pull request

## 📄 License

This project is licensed under the MIT License. 