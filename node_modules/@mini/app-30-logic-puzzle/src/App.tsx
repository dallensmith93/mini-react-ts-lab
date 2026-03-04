import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  APPLY_EXAMPLES,
  buildInitialState,
  applyGuess,
  createConfig,
  evaluateGuess,
  SCORE_EXAMPLES,
  type GameState,
  VALIDATION_EXAMPLES,
  validateGuess,
  type ValidationError
} from "./lib/logic";
import "./styles.css";

const CONFIG = createConfig({ length: 4, maxAttempts: 8, allowDuplicates: false });
const STORAGE_KEY = "mini.logicPuzzle.v1";
const TEST_TOGGLE_KEY = "`";

type PersistedState = {
  secret: string;
  input: string;
  game: GameState;
};

type HistoryEntry = {
  secret: string;
  input: string;
  game: GameState;
};

function randomSecret(length: number): string {
  const digits = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
  for (let i = digits.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [digits[i], digits[j]] = [digits[j], digits[i]];
  }
  return digits.slice(0, length).join("");
}

function readPersistedState(): PersistedState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedState;
  } catch {
    return null;
  }
}

function errorMessage(error: ValidationError): string {
  if (error === "empty") return "Enter a guess before submitting.";
  if (error === "length") return `Guess must be ${CONFIG.length} digits.`;
  if (error === "digits_only") return "Only numeric digits are allowed.";
  return "Digits cannot repeat in this mode.";
}

export default function App() {
  const [secret, setSecret] = useState(() => randomSecret(CONFIG.length));
  const [input, setInput] = useState("");
  const [game, setGame] = useState<GameState>(() => buildInitialState(CONFIG));
  const [error, setError] = useState<string | null>(null);
  const [showTests, setShowTests] = useState(false);
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [future, setFuture] = useState<HistoryEntry[]>([]);

  useEffect(() => {
    const persisted = readPersistedState();
    if (!persisted) return;
    setSecret(persisted.secret);
    setInput(persisted.input);
    setGame(persisted.game);
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ secret, input, game }));
  }, [secret, input, game]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === TEST_TOGGLE_KEY && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        setShowTests((v) => !v);
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        handleUndo();
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "y") {
        event.preventDefault();
        handleRedo();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const statusText =
    game.status === "won"
      ? "Unlocked. You cracked the code."
      : game.status === "lost"
      ? `Out of attempts. Secret was ${secret}.`
      : `${game.attemptsLeft} attempts remaining`;

  const canSubmit = game.status === "playing";

  const testResults = useMemo(() => {
    const score = SCORE_EXAMPLES.map((example) => {
      const actual = evaluateGuess(example.secret, example.guess);
      const pass =
        actual.exact === example.expected.exact &&
        actual.partial === example.expected.partial &&
        actual.isWin === example.expected.isWin;
      return { name: `score ${example.secret}/${example.guess}`, pass };
    });

    const validation = VALIDATION_EXAMPLES.map((example) => {
      const actual = validateGuess(example.guess, example.config);
      const pass = JSON.stringify(actual) === JSON.stringify(example.expected);
      return { name: `validate ${example.guess || "<empty>"}`, pass };
    });

    const apply = APPLY_EXAMPLES.map((example) => {
      let state = buildInitialState(example.config);
      for (const guess of example.guesses) {
        const result = applyGuess(state, example.secret, guess, example.config);
        if (result.ok) state = result.state;
      }
      const pass =
        state.status === example.expectedStatus && state.attemptsUsed === example.expectedAttemptsUsed;
      return { name: `apply ${example.secret}`, pass };
    });

    return [...score, ...validation, ...apply];
  }, []);

  function snapshotCurrent() {
    setHistory((h) => [...h, { secret, input, game }]);
    setFuture([]);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const validation = validateGuess(input, CONFIG);
    if (!validation.ok) {
      setError(errorMessage(validation.error));
      return;
    }

    snapshotCurrent();
    const next = applyGuess(game, secret, validation.value, CONFIG);
    if (!next.ok) {
      setError(errorMessage(next.error));
      return;
    }

    setGame(next.state);
    setInput("");
  }

  function handleReset() {
    snapshotCurrent();
    setSecret(randomSecret(CONFIG.length));
    setInput("");
    setGame(buildInitialState(CONFIG));
    setError(null);
  }

  function handleUndo() {
    setHistory((h) => {
      if (h.length === 0) return h;
      const previous = h[h.length - 1];
      setFuture((f) => [{ secret, input, game }, ...f]);
      setSecret(previous.secret);
      setInput(previous.input);
      setGame(previous.game);
      setError(null);
      return h.slice(0, -1);
    });
  }

  function handleRedo() {
    setFuture((f) => {
      if (f.length === 0) return f;
      const [next, ...rest] = f;
      setHistory((h) => [...h, { secret, input, game }]);
      setSecret(next.secret);
      setInput(next.input);
      setGame(next.game);
      setError(null);
      return rest;
    });
  }

  function handleShare() {
    const payload = encodeURIComponent(JSON.stringify({
      h: game.history.map((x) => x.guess),
      s: game.status,
      l: game.attemptsLeft
    }));
    const url = `${location.origin}${location.pathname}#state=${payload}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    });
  }

  return (
    <div className="app-shell">
      <div className="ambient ambient-a" aria-hidden="true" />
      <div className="ambient ambient-b" aria-hidden="true" />

      <main className="container">
        <header className="hero card">
          <p className="eyebrow">Logic Puzzle / Codebreaker</p>
          <h1>Crack the 4-digit sequence</h1>
          <p className="subtitle">
            Exact = right digit, right spot. Partial = right digit, wrong spot.
          </p>
          <div className="hero-actions">
            <button className="btn ghost" onClick={handleReset}>New Puzzle</button>
            <button className="btn ghost" onClick={handleUndo} disabled={history.length === 0}>Undo</button>
            <button className="btn ghost" onClick={handleRedo} disabled={future.length === 0}>Redo</button>
            <button className="btn" onClick={handleShare}>{copied ? "Copied" : "Share"}</button>
          </div>
        </header>

        <section className="grid">
          <article className="card panel">
            <h2>Guess Input</h2>
            <p className="status">{statusText}</p>
            <form onSubmit={handleSubmit} className="guess-form">
              <label htmlFor="guess" className="sr-only">Guess</label>
              <input
                id="guess"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="off"
                maxLength={CONFIG.length}
                value={input}
                onChange={(e) => setInput(e.target.value.replace(/\D/g, ""))}
                placeholder="1234"
                disabled={!canSubmit}
              />
              <button className="btn" type="submit" disabled={!canSubmit}>Submit</button>
            </form>
            {error ? <p role="alert" className="error">{error}</p> : <p className="hint">Ctrl/Cmd+` opens Dev Test Panel.</p>}
          </article>

          <article className="card panel">
            <h2>Attempts</h2>
            {game.history.length === 0 ? (
              <div className="empty-state">
                <p>No guesses yet.</p>
                <span>Your timeline appears here.</span>
              </div>
            ) : (
              <ol className="history">
                {game.history.map((entry, i) => (
                  <li key={`${entry.guess}-${i}`} className="history-item">
                    <span className="guess">{entry.guess}</span>
                    <span className="result">
                      <strong>{entry.evaluation.exact}</strong> exact / <strong>{entry.evaluation.partial}</strong> partial
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </article>
        </section>

        {showTests ? (
          <section className="card panel test-panel" aria-live="polite">
            <h2>Dev Test Panel</h2>
            <p>{testResults.filter((t) => t.pass).length}/{testResults.length} passing</p>
            <ul className="tests">
              {testResults.map((result) => (
                <li key={result.name} className={result.pass ? "pass" : "fail"}>
                  <span>{result.pass ? "PASS" : "FAIL"}</span>
                  <code>{result.name}</code>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </main>
    </div>
  );
}

