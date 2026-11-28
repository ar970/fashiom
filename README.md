# Fashiom

Hackathon project: fixing a bottleneck in the fashion industry.

**Before you build anything, read [`AGENTS.md`](./AGENTS.md).** It says who owns which folder.

## Run it locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Folder map

```
src/
  app/                 pages (Next.js App Router)
    page.tsx           landing page          (shared)
    archit/            Archit's pages
    teammate/          teammate's pages
  features/
    archit/            Archit's components   (Archit only)
    teammate/          teammate's components (teammate only)
  shared/
    types.ts           data shapes           (shared, agree before changing)
    designs.ts         sample data           (shared)
```

## Git workflow

```bash
git pull origin main                 # get the latest before you start
git checkout -b <your-branch>        # work on your own branch
git add . && git commit -m "..."     # commit small and often
git push -u origin <your-branch>     # push, then open a PR into main on GitHub
```

Merge into `main` every 30–40 minutes. Only merge code that passes `npm run build`.
