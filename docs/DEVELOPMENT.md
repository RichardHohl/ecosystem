# Development Guide

## Project Structure

This is a monorepo using Turbo for build orchestration and npm workspaces for package management.

### Apps
- `apps/web/` - Next.js 14 application

### Packages
- `packages/database/` - Database types, migrations, and seeders
- `packages/design-system/` - Shared UI components

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start development server:
   ```bash
   npm run dev
   ```

3. Build all packages:
   ```bash
   npm run build
   ```

## Development Workflow

### Adding a new package
1. Create the package directory in `packages/`
2. Add `package.json` with appropriate name (`@ecosystem/package-name`)
3. Add TypeScript configuration
4. Update root `package.json` workspaces if needed

### Adding a new app
1. Create the app directory in `apps/`
2. Add `package.json` with appropriate scripts
3. Update root `package.json` workspaces if needed

## Scripts

- `npm run dev` - Start development servers
- `npm run build` - Build all packages and apps
- `npm run lint` - Run linting across all packages
- `npm run test` - Run tests across all packages
- `npm run type-check` - Run TypeScript type checking
- `npm run clean` - Clean build artifacts

## Architecture

### Feature-based Organization
The web app follows a feature-based organization:
- `src/features/` - Feature-specific code
- `src/lib/` - Shared utilities and libraries
- `src/providers/` - React context providers
- `src/stores/` - State management
- `src/types/` - Global TypeScript types

### Route Groups
- `(public)` - Public routes (login, landing page)
- `(protected)` - Authenticated user routes
- `(admin)` - Admin-only routes 

## Design System & Theming

### Centralized Theme Tokens
- All color, spacing, and border radius values are defined in `packages/design-system/theme/index.ts`.
- Tokens include: `primary`, `secondary`, `accent`, `border`, `hover`, `muted`, `background`, `foreground`, `error`, etc., with light/dark variants.
- Spacing and radii match Tailwind's scale and design needs.

### CSS Variables
- All theme tokens are exposed as CSS variables in `apps/web/src/app/globals.css` under `:root` and `@media (prefers-color-scheme: dark)`.
- Example: `--color-primary`, `--color-border`, `--radius-lg`, `--spacing-md`.
- Use these variables in components for all color, border, and radius styling.

### Tailwind Config Sync
- `packages/design-system/tailwind.config.js` is updated to match the theme object for colors, spacing, and radii.
- Always update both the theme object and Tailwind config when adding new tokens.

### Best Practices for Styling
- **Use Tailwind utility classes** for layout, spacing, and transitions.
- **Use CSS variables** for all color, border, and radius values in className or style props.
- **Never hardcode color, border, or radius values** in components or pages.
- **Dark mode** is handled via CSS variables; do not use manual conditionals for dark/light values.
- For dynamic styles, use `style={{ background: 'var(--color-primary)' }}` or similar.

### Adding New Tokens
1. Add the new token to `theme` in `packages/design-system/theme/index.ts` (with light/dark variants if needed).
2. Add the corresponding CSS variable(s) in `apps/web/src/app/globals.css` under both `:root` and the dark mode block.
3. Add the token to `tailwind.config.js` in `packages/design-system/` if you want to use it as a Tailwind utility.
4. Use the new variable in your components/pages via Tailwind class or `style` prop.

### Example Usage
```jsx
<button
  className="bg-[var(--color-primary)] text-[var(--color-foreground)] rounded-lg border border-[var(--color-border)]"
  style={{ borderRadius: 'var(--radius-lg)' }}
>
  Themed Button
</button>
```

### Migrating Existing Components
- Replace all hardcoded color, border, and radius values with CSS variables or theme tokens.
- Remove all manual dark mode conditionals; rely on CSS variables.
- Use Tailwind for layout and spacing, not for color/border/radius unless mapped to theme. 