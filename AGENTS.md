# Repository Guidelines

This guide helps maintainers and AI agents contribute to Planning Pal with confidence.

## Project Structure & Module Organization
- `src/app` uses the Next.js App Router. `page.tsx` defines the landing experience, while `login/page.tsx` renders auth UI. Shared view logic lives under `src/app/components` (Carousel, Header, Navbar, etc.) and should remain presentational.
- Global styles and Tailwind theme tokens sit in `src/app/globals.css`. Keep new utility classes in component layer selectors instead of scattering inline CSS.
- Assets live under `public/` (`public/assets/logo.svg`, hero illustrations, icons). Configuration files (`next.config.ts`, `eslint.config.mjs`, `postcss.config.mjs`) sit at the repository root.

## Build, Test, and Development Commands
- `npm install` – resolves dependencies.
- `npm run dev` – launches the Next.js dev server with Turbopack at `http://localhost:3000`.
- `npm run build` – produces an optimized production build.
- `npm run start` – runs the compiled build locally.
- `npm run lint` – checks TypeScript and JSX against the Next.js ESLint preset.

## Coding Style & Naming Conventions
- TypeScript, React 19, and Next.js 15 are the default. Components go in PascalCase files (`GraphSlide.tsx`), hooks/utilities in camelCase modules.
- Use two-space indentation, double quotes, and keep JSX props ordered logically. Prefer function components with explicit return types when the signature is non-trivial.
- Tailwind CSS 4 powers styling. Reuse tokens defined under `@theme` in `globals.css` and favor `@apply` for repeated patterns.

## Testing Guidelines
- Automated testing is not wired up yet. When adding features, include at least smoke coverage using Vitest + Testing Library (preferred) or propose an alternative in the PR.
- Co-locate tests under `src/app/<feature>/__tests__` and name files `ComponentName.test.tsx`.
- Document manual QA steps and run `npm run lint` before submitting until CI testing is in place.

## Commit & Pull Request Guidelines
- Keep commit subjects under 50 characters, sentence-style as seen in `git log`. Use additional body lines for context and reference issues with `#123` when applicable.
- Every PR should describe the change, link to tracking issues, list manual verification (`npm run lint`, screenshots for UI), and flag any follow-up tasks. Request review once checks are green.
