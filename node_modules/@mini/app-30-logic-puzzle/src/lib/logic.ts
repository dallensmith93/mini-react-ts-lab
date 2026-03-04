export type GameStatus = "playing" | "won" | "lost";

export interface GameConfig {
  length: number;
  maxAttempts: number;
  allowDuplicates: boolean;
}

export interface GuessEvaluation {
  exact: number;
  partial: number;
  isWin: boolean;
}

export interface GuessRecord {
  guess: string;
  evaluation: GuessEvaluation;
}

export interface GameState {
  status: GameStatus;
  attemptsUsed: number;
  attemptsLeft: number;
  history: GuessRecord[];
}

export type ValidationError =
  | "empty"
  | "length"
  | "digits_only"
  | "duplicates_not_allowed";

export interface ValidationResultOk {
  ok: true;
  value: string;
}

export interface ValidationResultErr {
  ok: false;
  error: ValidationError;
}

export type ValidationResult = ValidationResultOk | ValidationResultErr;

export interface ScoreExample {
  secret: string;
  guess: string;
  expected: GuessEvaluation;
}

export interface ValidationExample {
  guess: string;
  config: GameConfig;
  expected: ValidationResult;
}

export interface ApplyExample {
  secret: string;
  guesses: string[];
  config: GameConfig;
  expectedStatus: GameStatus;
  expectedAttemptsUsed: number;
}

export const DEFAULT_CONFIG: GameConfig = {
  length: 4,
  maxAttempts: 8,
  allowDuplicates: false
};

export function createConfig(overrides: Partial<GameConfig> = {}): GameConfig {
  return {
    ...DEFAULT_CONFIG,
    ...overrides
  };
}

export function validateGuess(guess: string, config: GameConfig = DEFAULT_CONFIG): ValidationResult {
  const value = guess.trim();

  if (!value) return { ok: false, error: "empty" };
  if (value.length !== config.length) return { ok: false, error: "length" };
  if (!/^\d+$/.test(value)) return { ok: false, error: "digits_only" };

  if (!config.allowDuplicates) {
    const set = new Set(value.split(""));
    if (set.size !== value.length) return { ok: false, error: "duplicates_not_allowed" };
  }

  return { ok: true, value };
}

export function evaluateGuess(secret: string, guess: string): GuessEvaluation {
  const exactMatches = countExact(secret, guess);
  const commonDigits = countCommonDigits(secret, guess);
  const partialMatches = commonDigits - exactMatches;

  return {
    exact: exactMatches,
    partial: partialMatches,
    isWin: exactMatches === secret.length
  };
}

export function buildInitialState(config: GameConfig = DEFAULT_CONFIG): GameState {
  return {
    status: "playing",
    attemptsUsed: 0,
    attemptsLeft: config.maxAttempts,
    history: []
  };
}

export function applyGuess(
  state: GameState,
  secret: string,
  guess: string,
  config: GameConfig = DEFAULT_CONFIG
): { ok: true; state: GameState } | { ok: false; error: ValidationError; state: GameState } {
  if (state.status !== "playing") {
    return { ok: true, state };
  }

  const validated = validateGuess(guess, config);
  if (!validated.ok) {
    return { ok: false, error: validated.error, state };
  }

  const evaluation = evaluateGuess(secret, validated.value);
  const history = [...state.history, { guess: validated.value, evaluation }];
  const attemptsUsed = history.length;
  const attemptsLeft = Math.max(0, config.maxAttempts - attemptsUsed);

  let status: GameStatus = "playing";
  if (evaluation.isWin) status = "won";
  else if (attemptsLeft === 0) status = "lost";

  return {
    ok: true,
    state: {
      status,
      attemptsUsed,
      attemptsLeft,
      history
    }
  };
}

function countExact(secret: string, guess: string): number {
  let exact = 0;
  for (let i = 0; i < secret.length; i += 1) {
    if (secret[i] === guess[i]) exact += 1;
  }
  return exact;
}

function countCommonDigits(secret: string, guess: string): number {
  const secretCounts = buildDigitMap(secret);
  const guessCounts = buildDigitMap(guess);
  let common = 0;

  for (const [digit, guessCount] of guessCounts.entries()) {
    const secretCount = secretCounts.get(digit) ?? 0;
    common += Math.min(secretCount, guessCount);
  }

  return common;
}

function buildDigitMap(value: string): Map<string, number> {
  const map = new Map<string, number>();
  for (const char of value) {
    map.set(char, (map.get(char) ?? 0) + 1);
  }
  return map;
}

export const SCORE_EXAMPLES: readonly ScoreExample[] = [
  { secret: "1234", guess: "1234", expected: { exact: 4, partial: 0, isWin: true } },
  { secret: "1234", guess: "1243", expected: { exact: 2, partial: 2, isWin: false } },
  { secret: "1234", guess: "5678", expected: { exact: 0, partial: 0, isWin: false } },
  { secret: "1234", guess: "4321", expected: { exact: 0, partial: 4, isWin: false } },
  { secret: "9876", guess: "9078", expected: { exact: 2, partial: 1, isWin: false } },
  { secret: "5678", guess: "5078", expected: { exact: 3, partial: 0, isWin: false } },
  { secret: "0123", guess: "3210", expected: { exact: 0, partial: 4, isWin: false } },
  { secret: "2468", guess: "2864", expected: { exact: 2, partial: 2, isWin: false } }
] as const;

export const VALIDATION_EXAMPLES: readonly ValidationExample[] = [
  {
    guess: "",
    config: createConfig(),
    expected: { ok: false, error: "empty" }
  },
  {
    guess: "12",
    config: createConfig(),
    expected: { ok: false, error: "length" }
  },
  {
    guess: "12a4",
    config: createConfig(),
    expected: { ok: false, error: "digits_only" }
  },
  {
    guess: "1123",
    config: createConfig({ allowDuplicates: false }),
    expected: { ok: false, error: "duplicates_not_allowed" }
  }
] as const;

export const APPLY_EXAMPLES: readonly ApplyExample[] = [
  {
    secret: "1234",
    guesses: ["5678", "1243", "1234"],
    config: createConfig({ maxAttempts: 8 }),
    expectedStatus: "won",
    expectedAttemptsUsed: 3
  },
  {
    secret: "1234",
    guesses: ["5678", "9012", "3456"],
    config: createConfig({ maxAttempts: 3 }),
    expectedStatus: "lost",
    expectedAttemptsUsed: 3
  }
] as const;
