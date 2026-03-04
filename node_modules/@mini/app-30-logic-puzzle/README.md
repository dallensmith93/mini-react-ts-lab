# app-30-logic-puzzle

A tiny premium UI codebreaker app: guess a 4-digit secret in limited attempts.
Pure game logic is isolated and testable in `src/lib/logic.ts`.

## Run
```bash
npm install
npm --workspace apps/app-30-logic-puzzle run dev
npm --workspace apps/app-30-logic-puzzle run build
```

## Features
- Dark modern card UI with animated ambient background
- Typed logic engine (validate, score, apply guess)
- Undo/redo, share link copy, and localStorage resume
- Built-in Dev Test Panel (Ctrl/Cmd+`)

## Logic Notes
- `logic.ts` is pure: no DOM or persistence
- Example-case arrays verify core scoring/validation/state transitions
