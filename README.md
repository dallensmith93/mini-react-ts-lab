# mini-react-ts-lab

Tiny React + TypeScript workspace with many small apps.

## Structure
- `apps/*`: tiny standalone apps (3 files each: `index.html`, `src/main.tsx`, `package.json`)
- `packages/ui`: shared UI primitives
- `packages/utils`: shared utility helpers
- `scripts/new-app.mjs`: generates a new tiny app scaffold

## Quick start
```bash
npm install
npm run dev:01
```

Run any app:
```bash
npm --workspace apps/app-02-habit-streak run dev
```
