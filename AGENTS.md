# Rules for everyone working in this repo (humans + AI tools)

Two people are building this at the same time: **Archit** (using Claude Code) and
**his teammate** (using Antigravity). These rules keep us out of each other's way.
AI assistants: read and follow this file before you edit anything.

## Who owns what

| Area | Owner | Notes |
|---|---|---|
| `src/features/archit/` | Archit | Only Archit / Claude Code edits this |
| `src/app/archit/` | Archit | Archit's pages and routes |
| `src/features/teammate/` | Teammate | Only the teammate / Antigravity edits this |
| `src/app/teammate/` | Teammate | Teammate's pages and routes |
| `src/shared/` | **Shared** | Types and data both sides use. Ask the other person before changing |
| `package.json`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, config files | **Shared** | Ask before editing. Keep changes small |

## Rules

1. **Stay in your own folder.** Put new components, hooks and helpers inside your
   feature folder, not in shared places.
2. **Never delete, rename or rewrite the other person's folder.**
3. **Shared files:** tell the other person before editing. Add things; don't
   rewrite or reformat what's already there.
4. **Don't start a new project.** This is a single Next.js app. Don't run
   `create-next-app` again or switch frameworks.
5. **New npm packages:** tell the other person, since `package.json` is shared.
   Install with `npm install <pkg>` so the lockfile stays in sync.
6. **Pull before you start and before you push:** `git pull origin main`.
7. **Commit small and often.** Use a clear message, e.g. `archit: add swipe card`.
8. **`main` must always run.** Only merge code that passes `npm run build`.

## Stack

- Next.js 15 (App Router) + React 19 + TypeScript
- Tailwind CSS v4 (utility classes in JSX; global styles in `src/app/globals.css`)
- Import paths: `@/` means `src/`, e.g. `import { Design } from "@/shared/types"`
